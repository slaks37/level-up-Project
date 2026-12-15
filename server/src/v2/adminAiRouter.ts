import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  sha256Hex,
  type AdminAiScopeRole,
  type PlatformBackendStore,
  type StoredAiToken,
} from './platformStore.js';
import { verifyHmacSha256 } from './walletRouter.js';

interface AdminAiRouterDeps {
  requireAdmin: (req: Request, res: Response, next: NextFunction) => void;
  store: PlatformBackendStore;
  rttWebhookSecret?: () => string;
  getAiConfig?: () => Promise<{ baseUrl: string; model: string; apiKey: string; enabled: boolean }>;
}

interface ToolDef {
  name: string;
  description: string;
  roles: AdminAiScopeRole[];
  inputSchema: Record<string, unknown>;
}

const ADMIN_AI_TOOLS: readonly ToolDef[] = [
  {
    name: 'get_platform_stats',
    description: 'Get aggregate Level Up platform statistics (organizations, facilitators, articles, documentation, Thrive at Work & Ride to Thrive registrations).',
    roles: ['admin', 'operator', 'content_editor', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_articles',
    description: 'List reading articles managed in Level Up CMS.',
    roles: ['admin', 'operator', 'content_editor', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_article',
    description: 'Create or update a companion reading article in Level Up CMS. Respects token draftOnly safety mode.',
    roles: ['admin', 'content_editor'],
    inputSchema: {
      type: 'object',
      required: ['id', 'titleId', 'summaryId', 'bodyId'],
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        titleId: { type: 'string' },
        titleEn: { type: 'string' },
        category: { type: 'string' },
        dimension: { type: 'string' },
        readMinutes: { type: 'number' },
        author: { type: 'string' },
        summaryId: { type: 'string' },
        summaryEn: { type: 'string' },
        bodyId: { type: 'string' },
        bodyEn: { type: 'string' },
        reflectionTakeawayId: { type: 'string' },
        reflectionTakeawayEn: { type: 'string' },
        status: { type: 'string', enum: ['draft', 'published'] },
      },
    },
  },
  {
    name: 'list_documentation',
    description: 'List platform documentation guides (Thrive at Work, Ride to Thrive, Wearable, AI Ops).',
    roles: ['admin', 'operator', 'content_editor', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_documentation',
    description: 'Create or update platform documentation entry.',
    roles: ['admin', 'content_editor'],
    inputSchema: {
      type: 'object',
      required: ['id', 'title', 'content'],
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        title: { type: 'string' },
        category: { type: 'string' },
        audience: { type: 'string', enum: ['public', 'facilitator', 'admin'] },
        summary: { type: 'string' },
        content: { type: 'string' },
        status: { type: 'string', enum: ['draft', 'published'] },
      },
    },
  },
  {
    name: 'list_organizations',
    description: 'List partner organizations registered for Thrive at Work or Ride to Thrive.',
    roles: ['admin', 'operator', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_organization',
    description: 'Create or update a partner organization.',
    roles: ['admin', 'operator'],
    inputSchema: {
      type: 'object',
      required: ['id', 'name'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        sector: { type: 'string' },
        program: { type: 'string', enum: ['thrive_at_work', 'ride_to_thrive'] },
        seatQuota: { type: 'number' },
        contactEmail: { type: 'string' },
        status: { type: 'string', enum: ['active', 'onboarding', 'paused'] },
      },
    },
  },
  {
    name: 'list_facilitators',
    description: 'List certified facilitators.',
    roles: ['admin', 'operator', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_facilitator',
    description: 'Create or update a facilitator record.',
    roles: ['admin', 'operator'],
    inputSchema: {
      type: 'object',
      required: ['id', 'name', 'email'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        email: { type: 'string' },
        organizationName: { type: 'string' },
        status: { type: 'string', enum: ['active', 'training', 'inactive'] },
        bio: { type: 'string' },
      },
    },
  },
  {
    name: 'list_registrations',
    description: 'List Thrive at Work and Ride to Thrive program registrations.',
    roles: ['admin', 'operator', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_registration_status',
    description: 'Approve, waitlist, or complete a program registration.',
    roles: ['admin', 'operator'],
    inputSchema: {
      type: 'object',
      required: ['id', 'status'],
      properties: {
        id: { type: 'string' },
        status: { type: 'string', enum: ['pending', 'approved', 'waitlisted', 'completed'] },
      },
    },
  },
  {
    name: 'get_rtt_status',
    description: 'Get Ride to Thrive (RTT) integration configuration and readiness status.',
    roles: ['admin', 'operator', 'content_editor', 'facilitator', 'auditor'],
    inputSchema: { type: 'object', properties: {} },
  },
];

export function isToolAllowedForRole(toolName: string, role: AdminAiScopeRole): boolean {
  const def = ADMIN_AI_TOOLS.find((t) => t.name === toolName);
  return Boolean(def && def.roles.includes(role));
}

export function createAdminAiRouter({
  requireAdmin,
  store,
  rttWebhookSecret,
  getAiConfig,
}: AdminAiRouterDeps): Router {
  const router = Router();

  async function resolveScopedAiToken(req: Request): Promise<StoredAiToken | null> {
    const authHeader = String(req.headers.authorization || '');
    const raw = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!raw.startsWith('lu_ai_')) return null;
    const token = await store.findAiTokenByHash(sha256Hex(raw));
    if (token) {
      await store.touchAiToken(token.id);
    }
    return token;
  }

  async function executeTool(
    token: StoredAiToken,
    toolName: string,
    args: Record<string, unknown>
  ): Promise<{ ok: true; result: unknown } | { ok: false; status: number; error: string }> {
    if (!isToolAllowedForRole(toolName, token.role)) {
      await store.recordAiAdminAudit({
        id: `aiaud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tokenId: token.id,
        provider: token.provider,
        role: token.role,
        toolName,
        ok: false,
        summary: `Forbidden for role ${token.role}`,
        createdAt: Date.now(),
      });
      return { ok: false, status: 403, error: `Tool "${toolName}" is not permitted for role "${token.role}".` };
    }

    let result: unknown;
    switch (toolName) {
      case 'get_platform_stats': {
        const [orgs, facs, articles, docs, regs, totalUsers] = await Promise.all([
          store.listCollection('organizations'),
          store.listCollection('facilitators'),
          store.listCollection('articles'),
          store.listCollection('documentation'),
          store.listCollection('programRegistrations'),
          store.getUserCount(),
        ]);
        result = {
          totalUsers,
          organizations: orgs.length,
          facilitators: facs.length,
          articles: articles.length,
          documentation: docs.length,
          registrations: {
            total: regs.length,
            pending: regs.filter((r) => r.status === 'pending').length,
            thrive_at_work: regs.filter((r) => r.program === 'thrive_at_work').length,
            ride_to_thrive: regs.filter((r) => r.program === 'ride_to_thrive').length,
          },
          deepReflectionsReady: '7/7',
        };
        break;
      }
      case 'list_articles':
        result = await store.listCollection('articles');
        break;
      case 'upsert_article': {
        const id = String(args.id || `art-ai-${Date.now()}`).trim().slice(0, 80);
        const requestedStatus = args.status === 'published' ? 'published' : 'draft';
        const effectiveStatus = token.draftOnly ? 'draft' : requestedStatus;
        result = await store.upsertDoc('articles', id, {
          slug: String(args.slug || id).slice(0, 100),
          titleId: String(args.titleId || '').slice(0, 180),
          titleEn: String(args.titleEn || args.titleId || '').slice(0, 180),
          category: String(args.category || '7_dimensions').slice(0, 40),
          dimension: String(args.dimension || 'PURPOSE').slice(0, 32),
          readMinutes: Math.max(1, Math.min(30, Number(args.readMinutes || 4))),
          author: String(args.author || `${token.provider.toUpperCase()} (${token.label})`).slice(0, 80),
          summaryId: String(args.summaryId || '').slice(0, 500),
          summaryEn: String(args.summaryEn || args.summaryId || '').slice(0, 500),
          bodyId: String(args.bodyId || '').slice(0, 8000),
          bodyEn: String(args.bodyEn || args.bodyId || '').slice(0, 8000),
          reflectionTakeawayId: String(args.reflectionTakeawayId || '').slice(0, 300),
          reflectionTakeawayEn: String(args.reflectionTakeawayEn || args.reflectionTakeawayId || '').slice(0, 300),
          status: effectiveStatus,
          source: 'cloud',
          updatedBy: `ai-token:${token.label}`,
        });
        break;
      }
      case 'list_documentation':
        result = await store.listCollection('documentation');
        break;
      case 'upsert_documentation': {
        const id = String(args.id || `doc-ai-${Date.now()}`).trim().slice(0, 80);
        const requestedStatus = args.status === 'published' ? 'published' : 'draft';
        const effectiveStatus = token.draftOnly ? 'draft' : requestedStatus;
        result = await store.upsertDoc('documentation', id, {
          slug: String(args.slug || id).slice(0, 100),
          title: String(args.title || '').slice(0, 180),
          category: String(args.category || 'onboarding').slice(0, 40),
          audience: args.audience === 'admin' || args.audience === 'facilitator' ? args.audience : 'public',
          summary: String(args.summary || '').slice(0, 500),
          content: String(args.content || '').slice(0, 10000),
          status: effectiveStatus,
          updatedBy: `ai-token:${token.label}`,
        });
        break;
      }
      case 'list_organizations':
        result = await store.listCollection('organizations');
        break;
      case 'upsert_organization': {
        const id = String(args.id || `org-${Date.now()}`).trim().slice(0, 80);
        result = await store.upsertDoc('organizations', id, {
          name: String(args.name || '').slice(0, 140),
          sector: String(args.sector || 'General').slice(0, 80),
          program: args.program === 'ride_to_thrive' ? 'ride_to_thrive' : 'thrive_at_work',
          seatQuota: Math.max(1, Number(args.seatQuota || 25)),
          activeMembers: Math.max(0, Number(args.activeMembers || 0)),
          contactEmail: String(args.contactEmail || '').slice(0, 140),
          status: args.status === 'paused' || args.status === 'onboarding' ? args.status : 'active',
        });
        break;
      }
      case 'list_facilitators':
        result = await store.listCollection('facilitators');
        break;
      case 'upsert_facilitator': {
        const id = String(args.id || `fac-${Date.now()}`).trim().slice(0, 80);
        result = await store.upsertDoc('facilitators', id, {
          name: String(args.name || '').slice(0, 140),
          email: String(args.email || '').slice(0, 140),
          organizationId: String(args.organizationId || '').slice(0, 80),
          organizationName: String(args.organizationName || 'Level Up').slice(0, 140),
          specialties: Array.isArray(args.specialties) ? args.specialties.slice(0, 7) : ['PURPOSE', 'HEALTH'],
          status: args.status === 'training' || args.status === 'inactive' ? args.status : 'active',
          bio: String(args.bio || '').slice(0, 600),
        });
        break;
      }
      case 'list_registrations':
        result = await store.listCollection('programRegistrations');
        break;
      case 'update_registration_status': {
        const id = String(args.id || '').trim();
        if (!id) return { ok: false, status: 400, error: 'Registration id is required' };
        const status =
          args.status === 'approved' || args.status === 'waitlisted' || args.status === 'completed'
            ? args.status
            : 'pending';
        result = await store.upsertDoc('programRegistrations', id, {
          status: token.draftOnly ? 'pending' : status,
          reviewedBy: `ai-token:${token.label}`,
        });
        break;
      }
      case 'get_rtt_status':
        result = await store.getRttConfig();
        break;
      default:
        return { ok: false, status: 404, error: `Unknown tool: ${toolName}` };
    }

    await store.recordAiAdminAudit({
      id: `aiaud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tokenId: token.id,
      provider: token.provider,
      role: token.role,
      toolName,
      ok: true,
      summary: `${toolName} executed${token.draftOnly ? ' (draft-only)' : ''}`,
      createdAt: Date.now(),
    });
    return { ok: true, result };
  }

  // =========================================================================
  // ADMIN TOKEN MANAGEMENT (FIREBASE ADMIN AUTH)
  // =========================================================================
  router.get('/tokens', requireAdmin, async (req, res) => {
    const tokens = (await store.listAiTokens()).map(({ tokenHash: _hidden, ...rest }) => rest);
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:8787';
    const base = `${proto}://${host}`;
    res.json({
      tokens,
      mcpEndpoint: `${base}/v1/admin-ai/mcp`,
      openApiUrl: `${base}/v1/admin-ai/openapi.json`,
    });
  });

  router.post('/tokens', requireAdmin, async (req, res) => {
    const adminUser = (req as Request & { user?: { email?: string; uid?: string } }).user;
    const label = String(req.body?.label || 'Team AI Assistant').trim().slice(0, 80);
    const provider =
      req.body?.provider === 'claude' || req.body?.provider === 'custom_mcp'
        ? req.body.provider
        : 'chatgpt';
    const validRoles: AdminAiScopeRole[] = ['admin', 'operator', 'content_editor', 'facilitator', 'auditor'];
    const role: AdminAiScopeRole = validRoles.includes(req.body?.role) ? req.body.role : 'content_editor';
    const draftOnly = req.body?.draftOnly !== false;

    const rawToken = `lu_ai_${crypto.randomBytes(24).toString('hex')}`;
    const record: StoredAiToken = {
      id: `tok_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      label,
      provider,
      role,
      tokenHash: sha256Hex(rawToken),
      tokenPrefix: `${rawToken.slice(0, 12)}••••${rawToken.slice(-4)}`,
      draftOnly,
      revoked: false,
      createdBy: adminUser?.email || adminUser?.uid || 'admin',
      createdAt: Date.now(),
      lastUsedAt: null,
    };
    await store.createAiToken(record);
    const { tokenHash: _hidden, ...safeRecord } = record;
    res.status(201).json({ token: rawToken, record: safeRecord });
  });

  router.post('/tokens/:tokenId/revoke', requireAdmin, async (req, res) => {
    const ok = await store.revokeAiToken(String(req.params.tokenId || ''));
    res.json({ ok });
  });

  router.get('/audit', requireAdmin, async (_req, res) => {
    const audits = await store.listAiAdminAudits(50);
    res.json({ audits });
  });

  // =========================================================================
  // IN-APP ADMIN AI DRAFT ASSISTANT
  // =========================================================================
  router.post('/draft', requireAdmin, async (req, res) => {
    const kind = String(req.body?.kind || 'article');
    const topic = String(req.body?.topic || 'Refleksi 7 Dimensi').trim().slice(0, 160);
    const dimension = String(req.body?.dimension || 'PURPOSE').trim().slice(0, 32);
    const lang = req.body?.language === 'en' ? 'en' : 'id';

    if (getAiConfig) {
      try {
        const cfg = await getAiConfig();
        if (cfg.enabled && cfg.apiKey) {
          const endpoint = cfg.baseUrl.replace(/\/+$/, '').endsWith('/chat/completions')
            ? cfg.baseUrl.replace(/\/+$/, '')
            : `${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`;
          const upstream = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
            body: JSON.stringify({
              model: cfg.model,
              temperature: 0.4,
              max_tokens: 900,
              messages: [
                {
                  role: 'system',
                  content:
                    'You are a careful editorial assistant for Level Up platform admins. Draft warm, practical, non-clinical personal growth content. Return JSON only: {"title":"","summary":"","body":"","takeaway":""}.',
                },
                {
                  role: 'user',
                  content: JSON.stringify({ kind, topic, dimension, language: lang }),
                },
              ],
            }),
          });
          if (upstream.ok) {
            const data = (await upstream.json()) as { choices?: Array<{ message?: { content?: string } }> };
            const raw = data.choices?.[0]?.message?.content || '';
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]) as Record<string, string>;
              if (parsed.title && parsed.body) {
                res.json({
                  title: parsed.title,
                  summary: parsed.summary || '',
                  body: parsed.body,
                  takeaway: parsed.takeaway || '',
                  mode: 'ai',
                });
                return;
              }
            }
          }
        }
      } catch {
        // fallback cleanly to structured editorial template
      }
    }

    const isId = lang === 'id';
    res.json({
      title: isId ? `Panduan Praktis: ${topic}` : `Practical Guide: ${topic}`,
      summary: isId
        ? `Draf ${kind} untuk dimensi ${dimension} mengenai ${topic}, siap ditinjau dan diterbitkan oleh tim admin.`
        : `${kind} draft for ${dimension} covering ${topic}, ready for admin review and publishing.`,
      body: isId
        ? `## Mengapa ${topic} Penting\nTopik ${topic} berperan besar dalam memperkuat dimensi ${dimension} secara berkelanjutan.\n\n## 3 Langkah Praktik Minggu Ini\n1. Luangkan 10 menit jeda untuk mengamati pola saat ini tanpa menghakimi.\n2. Pilih satu kebiasaan kecil yang paling realistis dijalankan 3–5 kali minggu ini.\n3. Bagikan progresmu bersama grup komitmen atau fasilitator pendamping.\n\n## Pertanyaan Refleksi\nApa satu perubahan sederhana yang bisa kamu mulai hari ini?`
        : `## Why ${topic} Matters\n${topic} strengthens the ${dimension} dimension sustainably.\n\n## 3 Practical Steps This Week\n1. Take 10 quiet minutes to notice current patterns without self-judgment.\n2. Pick one realistic micro-habit to repeat 3–5 times this week.\n3. Share your commitment with a community circle or facilitator.\n\n## Reflection Question\nWhat is one simple adjustment you can begin today?`,
      takeaway: isId
        ? `Jadwalkan 15 menit minggu ini untuk mempraktikkan langkah pertama dari ${topic}.`
        : `Schedule 15 minutes this week to practice step one of ${topic}.`,
      mode: 'template',
    });
  });

  // =========================================================================
  // OPENAPI 3.1 SPEC FOR CHATGPT CUSTOM GPT ACTIONS
  // =========================================================================
  router.get('/openapi.json', (req, res) => {
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:8787';
    res.json({
      openapi: '3.1.0',
      info: {
        title: 'Level Up Platform Admin AI Operations API',
        version: '1.0.0',
        description:
          'Role-scoped API allowing ChatGPT Custom GPT Actions and Claude MCP clients to read stats, draft/update articles and documentation, and manage Thrive at Work & Ride to Thrive records.',
      },
      servers: [{ url: `${proto}://${host}/v1/admin-ai` }],
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', description: 'Scoped Admin AI token (lu_ai_...)' },
        },
      },
      security: [{ bearerAuth: [] }],
      paths: {
        '/tools/stats': {
          get: { operationId: 'getPlatformStats', summary: 'Get aggregate platform statistics', responses: { '200': { description: 'OK' } } },
        },
        '/tools/articles': {
          get: { operationId: 'listArticles', summary: 'List CMS articles', responses: { '200': { description: 'OK' } } },
          post: { operationId: 'upsertArticle', summary: 'Create or update an article (respects draftOnly mode)', responses: { '200': { description: 'OK' } } },
        },
        '/tools/docs': {
          get: { operationId: 'listDocumentation', summary: 'List platform documentation', responses: { '200': { description: 'OK' } } },
          post: { operationId: 'upsertDocumentation', summary: 'Create or update documentation', responses: { '200': { description: 'OK' } } },
        },
        '/tools/organizations': {
          get: { operationId: 'listOrganizations', summary: 'List partner organizations', responses: { '200': { description: 'OK' } } },
          post: { operationId: 'upsertOrganization', summary: 'Create or update an organization', responses: { '200': { description: 'OK' } } },
        },
        '/tools/facilitators': {
          get: { operationId: 'listFacilitators', summary: 'List facilitators', responses: { '200': { description: 'OK' } } },
          post: { operationId: 'upsertFacilitator', summary: 'Create or update a facilitator', responses: { '200': { description: 'OK' } } },
        },
        '/tools/registrations': {
          get: { operationId: 'listRegistrations', summary: 'List Thrive at Work & Ride to Thrive registrations', responses: { '200': { description: 'OK' } } },
        },
        '/tools/registrations/{id}/status': {
          post: {
            operationId: 'updateRegistrationStatus',
            summary: 'Update registration status',
            parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    });
  });

  // =========================================================================
  // MCP JSON-RPC 2.0 ENDPOINT FOR CLAUDE & MCP CLIENTS
  // =========================================================================
  router.post('/mcp', async (req, res) => {
    const token = await resolveScopedAiToken(req);
    if (!token) {
      res.status(401).json({ jsonrpc: '2.0', id: req.body?.id ?? null, error: { code: -32001, message: 'Unauthorized AI token' } });
      return;
    }
    const { id = null, method, params = {} } = req.body || {};

    if (method === 'initialize') {
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          serverInfo: { name: 'level-up-admin-mcp', version: '1.0.0' },
          capabilities: { tools: {} },
          role: token.role,
          draftOnly: token.draftOnly,
        },
      });
      return;
    }

    if (method === 'tools/list') {
      const allowedTools = ADMIN_AI_TOOLS.filter((t) => t.roles.includes(token.role)).map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
      }));
      res.json({ jsonrpc: '2.0', id, result: { tools: allowedTools } });
      return;
    }

    if (method === 'tools/call') {
      const toolName = String(params?.name || '');
      const toolArgs = (params?.arguments && typeof params.arguments === 'object' ? params.arguments : {}) as Record<string, unknown>;
      const outcome = await executeTool(token, toolName, toolArgs);
      if (!outcome.ok) {
        res.status(outcome.status).json({
          jsonrpc: '2.0',
          id,
          error: { code: -32003, message: outcome.error },
        });
        return;
      }
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(outcome.result, null, 2) }],
          structuredContent: outcome.result,
        },
      });
      return;
    }

    res.status(400).json({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unsupported MCP method: ${String(method)}` } });
  });

  // =========================================================================
  // REST TOOL ENDPOINTS FOR CHATGPT CUSTOM GPT ACTIONS
  // =========================================================================
  const bindRestTool = (
    method: 'get' | 'post',
    path: string,
    toolName: string,
    argBuilder?: (req: Request) => Record<string, unknown>
  ) => {
    router[method](path, async (req, res) => {
      const token = await resolveScopedAiToken(req);
      if (!token) {
        res.status(401).json({ error: 'Valid scoped Admin AI Bearer token required (lu_ai_...)' });
        return;
      }
      const args = argBuilder ? argBuilder(req) : ((req.body || {}) as Record<string, unknown>);
      const outcome = await executeTool(token, toolName, args);
      if (!outcome.ok) {
        res.status(outcome.status).json({ error: outcome.error });
        return;
      }
      res.json({ ok: true, role: token.role, draftOnly: token.draftOnly, data: outcome.result });
    });
  };

  bindRestTool('get', '/tools/stats', 'get_platform_stats', () => ({}));
  bindRestTool('get', '/tools/articles', 'list_articles', () => ({}));
  bindRestTool('post', '/tools/articles', 'upsert_article');
  bindRestTool('get', '/tools/docs', 'list_documentation', () => ({}));
  bindRestTool('post', '/tools/docs', 'upsert_documentation');
  bindRestTool('get', '/tools/organizations', 'list_organizations', () => ({}));
  bindRestTool('post', '/tools/organizations', 'upsert_organization');
  bindRestTool('get', '/tools/facilitators', 'list_facilitators', () => ({}));
  bindRestTool('post', '/tools/facilitators', 'upsert_facilitator');
  bindRestTool('get', '/tools/registrations', 'list_registrations', () => ({}));
  bindRestTool('post', '/tools/registrations/:id/status', 'update_registration_status', (req) => ({
    id: req.params.id,
    status: req.body?.status,
  }));

  // =========================================================================
  // RIDE TO THRIVE (RTT) LAUNCH INTEGRATION & WEBHOOK
  // =========================================================================
  router.get('/rtt/status', async (_req, res) => {
    const cfg = await store.getRttConfig();
    res.json({ ok: true, rtt: cfg });
  });

  router.post('/rtt/webhook', async (req, res) => {
    const secret = rttWebhookSecret?.() || '';
    if (secret) {
      const sig = String(req.headers['x-rtt-signature'] || '');
      const ts = Number(req.headers['x-rtt-timestamp'] || 0);
      const rawBody = JSON.stringify(req.body || {});
      const check = verifyHmacSha256(secret, ts, rawBody, sig);
      if (!check.ok) {
        res.status(401).json({ error: `Invalid RTT webhook signature (${check.reason || 'REJECTED'})` });
        return;
      }
    }
    const eventType = String(req.body?.eventType || 'participant_sync');
    const participantEmail = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || 'RTT Participant').trim();
    if (participantEmail) {
      const regId = `rtt-ext-${sha256Hex(participantEmail).slice(0, 12)}`;
      await store.upsertDoc('programRegistrations', regId, {
        program: 'ride_to_thrive',
        applicantName: name,
        applicantEmail: participantEmail,
        organizationName: String(req.body?.club || 'Ride to Thrive'),
        roleTitle: 'RTT Participant',
        rttTargetKm: Number(req.body?.targetKm || 100),
        notes: `Synced via RTT webhook (${eventType})`,
        status: 'approved',
        createdAt: Date.now(),
      });
    }
    res.json({ ok: true, received: eventType });
  });

  return router;
}
