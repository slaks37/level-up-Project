import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createPlatformBackendStore } from './platformStore.js';
import { createWearableRouter } from './wearableRouter.js';
import { createAdminAiRouter } from './adminAiRouter.js';

function startTestApp(rttSecret = 'rtt-test-secret') {
  const app = express();
  app.use(express.json());
  const store = createPlatformBackendStore(null);

  const mockRequireAuth = (req: Request, _res: Response, next: NextFunction) => {
    (req as Request & { user?: { uid: string; email: string; isAdmin: boolean } }).user = {
      uid: 'user-123',
      email: 'user@example.com',
      isAdmin: true,
    };
    next();
  };

  app.use('/v1/wearables', createWearableRouter({ requireAuth: mockRequireAuth, store }));
  app.use(
    '/v1/admin-ai',
    createAdminAiRouter({
      requireAdmin: mockRequireAuth,
      store,
      rttWebhookSecret: () => rttSecret,
    })
  );

  return new Promise<{ baseUrl: string; close: () => Promise<void> }>((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

test('Amazfit wearable bridge issues pair token, syncs reminders, serves feed, and accepts ack', async () => {
  const srv = await startTestApp();
  try {
    // 1. Issue Amazfit pairing token
    const pairRes = await fetch(`${srv.baseUrl}/v1/wearables/amazfit/pair-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceModel: 'Amazfit Balance' }),
    });
    assert.equal(pairRes.status, 200);
    const pairData = (await pairRes.json()) as { token: string; deviceModel: string };
    assert.ok(pairData.token.startsWith('lu_zepp_'));

    // 2. Sync commitment reminders
    const syncRes = await fetch(`${srv.baseUrl}/v1/wearables/reminders/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commitments: [
          {
            id: 'cmt-amz-1',
            title: 'Latihan 20 menit',
            note: 'RTT prep',
            dimension: 'HEALTH',
            cadence: 'daily',
            reminderTime: '06:30',
            reminderEnabled: true,
            sendToSmartwatch: true,
            completedDates: [],
          },
        ],
        wearable: { quietHoursStart: '22:00', quietHoursEnd: '06:00' },
      }),
    });
    assert.equal(syncRes.status, 200);
    assert.equal(((await syncRes.json()) as { syncedCount: number }).syncedCount, 1);

    // 3. Reject missing/invalid watch token
    const badFeed = await fetch(`${srv.baseUrl}/v1/wearables/reminders/feed`, {
      headers: { Authorization: 'Bearer lu_zepp_invalid' },
    });
    assert.equal(badFeed.status, 401);

    // 4. Fetch valid reminder feed for Amazfit watch
    const feedRes = await fetch(`${srv.baseUrl}/v1/wearables/reminders/feed`, {
      headers: { Authorization: `Bearer ${pairData.token}` },
    });
    assert.equal(feedRes.status, 200);
    const feed = (await feedRes.json()) as { brand: string; reminders: Array<{ id: string; completedToday: boolean }> };
    assert.equal(feed.brand, 'amazfit');
    assert.equal(feed.reminders.length, 1);
    assert.equal(feed.reminders[0].completedToday, false);

    // 5. Acknowledge completion from watch
    const todayKey = new Date().toISOString().slice(0, 10);
    const ackRes = await fetch(`${srv.baseUrl}/v1/wearables/amazfit/ack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pairData.token}` },
      body: JSON.stringify({ commitmentId: 'cmt-amz-1', dateKey: todayKey }),
    });
    assert.equal(ackRes.status, 200);
    assert.equal(((await ackRes.json()) as { ok: boolean }).ok, true);

    const feedAfter = (await (await fetch(`${srv.baseUrl}/v1/wearables/reminders/feed`, {
      headers: { Authorization: `Bearer ${pairData.token}` },
    })).json()) as { reminders: Array<{ completedToday: boolean }> };
    assert.equal(feedAfter.reminders[0].completedToday, true);
  } finally {
    await srv.close();
  }
});

test('ChatGPT OpenAPI + Claude MCP enforce role RBAC, draftOnly guard, token revocation, and RTT HMAC webhook', async () => {
  const secret = 'rtt-hmac-secret-2027';
  const srv = await startTestApp(secret);
  try {
    // OpenAPI schema available for ChatGPT Custom GPT Actions
    const specRes = await fetch(`${srv.baseUrl}/v1/admin-ai/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = (await specRes.json()) as { openapi: string; paths: Record<string, unknown> };
    assert.equal(spec.openapi, '3.1.0');
    assert.ok(spec.paths['/tools/articles']);

    // Issue content_editor token with draftOnly=true
    const editorTokRes = await fetch(`${srv.baseUrl}/v1/admin-ai/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Claude Content Bot', provider: 'claude', role: 'content_editor', draftOnly: true }),
    });
    assert.equal(editorTokRes.status, 201);
    const editorTok = (await editorTokRes.json()) as { token: string; record: { id: string } };

    // Issue read-only auditor token
    const auditorTokRes = await fetch(`${srv.baseUrl}/v1/admin-ai/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'ChatGPT Auditor', provider: 'chatgpt', role: 'auditor', draftOnly: true }),
    });
    const auditorTok = (await auditorTokRes.json()) as { token: string };

    // MCP tools/list for auditor must NOT expose write tools
    const mcpListRes = await fetch(`${srv.baseUrl}/v1/admin-ai/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auditorTok.token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    const mcpList = (await mcpListRes.json()) as { result: { tools: Array<{ name: string }> } };
    assert.equal(mcpList.result.tools.some((t) => t.name === 'upsert_article'), false);
    assert.equal(mcpList.result.tools.some((t) => t.name === 'get_platform_stats'), true);

    // Auditor attempting upsert_article must receive 403
    const forbiddenWrite = await fetch(`${srv.baseUrl}/v1/admin-ai/tools/articles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auditorTok.token}` },
      body: JSON.stringify({ id: 'a1', titleId: 'Test', summaryId: 'S', bodyId: 'B', status: 'published' }),
    });
    assert.equal(forbiddenWrite.status, 403);

    // content_editor calling MCP tools/call upsert_article with status=published MUST be coerced to draft by draftOnly=true
    const mcpCallRes = await fetch(`${srv.baseUrl}/v1/admin-ai/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorTok.token}` },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'upsert_article',
          arguments: {
            id: 'art-claude-1',
            titleId: 'Mengelola Burnout Bersama Tim',
            summaryId: 'Ringkasan praktis',
            bodyId: 'Isi lengkap artikel refleksi burnout.',
            status: 'published',
          },
        },
      }),
    });
    assert.equal(mcpCallRes.status, 200);
    const mcpCall = (await mcpCallRes.json()) as { result: { structuredContent: { status: string; id: string } } };
    assert.equal(mcpCall.result.structuredContent.id, 'art-claude-1');
    assert.equal(mcpCall.result.structuredContent.status, 'draft');

    // Revoking editor token immediately blocks subsequent MCP calls
    await fetch(`${srv.baseUrl}/v1/admin-ai/tokens/${editorTok.record.id}/revoke`, { method: 'POST' });
    const revokedCall = await fetch(`${srv.baseUrl}/v1/admin-ai/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorTok.token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/list' }),
    });
    assert.equal(revokedCall.status, 401);

    // Ride to Thrive HMAC webhook verification (timestamp + v1=<hmac> replay-safe signature)
    const rttPayload = JSON.stringify({
      eventType: 'participant_sync',
      email: 'rider@rtt.org',
      name: 'Andi Rider',
      club: 'RTT Jakarta',
      targetKm: 150,
    });
    const ts = Math.floor(Date.now() / 1000);
    const badWebhook = await fetch(`${srv.baseUrl}/v1/admin-ai/rtt/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rtt-timestamp': String(ts),
        'x-rtt-signature': 'v1=deadbeef',
      },
      body: rttPayload,
    });
    assert.equal(badWebhook.status, 401);

    const validSig = `v1=${crypto.createHmac('sha256', secret).update(`${ts}.${rttPayload}`).digest('hex')}`;
    const goodWebhook = await fetch(`${srv.baseUrl}/v1/admin-ai/rtt/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rtt-timestamp': String(ts),
        'x-rtt-signature': validSig,
      },
      body: rttPayload,
    });
    assert.equal(goodWebhook.status, 200);

    // Verify stats reflect both the drafted article and the RTT synced registration
    const statsRes = await fetch(`${srv.baseUrl}/v1/admin-ai/tools/stats`, {
      headers: { Authorization: `Bearer ${auditorTok.token}` },
    });
    assert.equal(statsRes.status, 200);
    const statsBody = (await statsRes.json()) as { data: { articles: number; registrations: { ride_to_thrive: number } } };
    assert.equal(statsBody.data.articles, 1);
    assert.equal(statsBody.data.registrations.ride_to_thrive, 1);
  } finally {
    await srv.close();
  }
});
