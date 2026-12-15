import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { sha256Hex, type PlatformBackendStore } from './platformStore.js';

interface WearableRouterDeps {
  requireAuth: (req: Request, res: Response, next: NextFunction) => void;
  store: PlatformBackendStore;
}

export function createWearableRouter({ requireAuth, store }: WearableRouterDeps): Router {
  const router = Router();

  router.get('/brands', (_req, res) => {
    res.json({
      primary: 'amazfit',
      brands: [
        {
          id: 'amazfit',
          name: 'Amazfit (Zepp OS)',
          status: 'active',
          customAppSupport: true,
          notes: 'Supported first via Zepp OS companion app and PWA push mirroring.',
        },
        {
          id: 'garmin',
          name: 'Garmin (Connect IQ)',
          status: 'research',
          customAppSupport: false,
          notes: 'Phone notification mirroring active; Connect IQ integration under study.',
        },
        {
          id: 'apple_watch',
          name: 'Apple Watch (watchOS)',
          status: 'research',
          customAppSupport: false,
          notes: 'iOS notification mirroring active; native watchOS/HealthKit app under study.',
        },
      ],
    });
  });

  router.post('/amazfit/pair-token', requireAuth, async (req, res) => {
    const user = (req as Request & { user?: { uid: string } }).user;
    if (!user?.uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const deviceModel = String(req.body?.deviceModel || 'Amazfit (Zepp OS)').trim().slice(0, 100);
    const rawToken = `lu_zepp_${crypto.randomBytes(20).toString('hex')}`;
    const tokenHash = sha256Hex(rawToken);
    const tokenMasked = `${rawToken.slice(0, 12)}••••${rawToken.slice(-4)}`;

    await store.saveWearablePairToken({
      uid: user.uid,
      tokenHash,
      tokenMasked,
      deviceModel,
    });

    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:8787';
    const base = `${proto}://${host}`;

    res.json({
      token: rawToken,
      tokenMasked,
      deviceModel,
      feedUrl: `${base}/v1/wearables/reminders/feed`,
      ackUrl: `${base}/v1/wearables/amazfit/ack`,
    });
  });

  router.post('/reminders/sync', requireAuth, async (req, res) => {
    const user = (req as Request & { user?: { uid: string } }).user;
    if (!user?.uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const rawCommitments = Array.isArray(req.body?.commitments) ? req.body.commitments : [];
    const commitments = rawCommitments.slice(0, 80).map((item: Record<string, unknown>) => ({
      id: String(item.id || '').slice(0, 80),
      title: String(item.title || '').slice(0, 140),
      note: String(item.note || '').slice(0, 260),
      dimension: String(item.dimension || 'HEALTH').slice(0, 32),
      cadence: String(item.cadence || 'daily').slice(0, 20),
      reminderTime: String(item.reminderTime || '08:00').slice(0, 5),
      reminderEnabled: Boolean(item.reminderEnabled),
      sendToSmartwatch: item.sendToSmartwatch !== false,
      completedDates: Array.isArray(item.completedDates)
        ? item.completedDates.filter((d): d is string => typeof d === 'string').slice(0, 60)
        : [],
    }));
    const wearable = (req.body?.wearable || {}) as Record<string, unknown>;
    const syncedCount = await store.syncWearableCommitments({
      uid: user.uid,
      commitments,
      quietHoursStart: String(wearable.quietHoursStart || '22:00').slice(0, 5),
      quietHoursEnd: String(wearable.quietHoursEnd || '06:00').slice(0, 5),
      deviceModel: typeof wearable.amazfitDeviceModel === 'string' ? wearable.amazfitDeviceModel.slice(0, 100) : undefined,
    });
    res.json({ ok: true, syncedCount });
  });

  // Companion Watch Endpoint (Amazfit Zepp OS polls due reminders using bearer pair token)
  router.get('/reminders/feed', async (req, res) => {
    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer.startsWith('lu_zepp_')) {
      res.status(401).json({ error: 'Valid Amazfit pairing token required' });
      return;
    }
    const link = await store.findWearableByTokenHash(sha256Hex(bearer));
    if (!link) {
      res.status(401).json({ error: 'Invalid or revoked Amazfit pairing token' });
      return;
    }
    const todayKey = new Date().toISOString().slice(0, 10);
    const items = link.commitments
      .filter((c) => c.reminderEnabled && c.sendToSmartwatch)
      .map((c) => ({
        id: c.id,
        title: c.title,
        dimension: c.dimension,
        reminderTime: c.reminderTime,
        cadence: c.cadence,
        completedToday: c.completedDates.includes(todayKey),
      }));
    res.json({
      brand: 'amazfit',
      deviceModel: link.deviceModel,
      quietHours: { start: link.quietHoursStart, end: link.quietHoursEnd },
      dateKey: todayKey,
      reminders: items,
    });
  });

  // Companion Watch Acknowledgement (marks commitment complete from Amazfit watch)
  router.post('/amazfit/ack', async (req, res) => {
    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer.startsWith('lu_zepp_')) {
      res.status(401).json({ error: 'Valid Amazfit pairing token required' });
      return;
    }
    const link = await store.findWearableByTokenHash(sha256Hex(bearer));
    if (!link) {
      res.status(401).json({ error: 'Invalid or revoked Amazfit pairing token' });
      return;
    }
    const commitmentId = String(req.body?.commitmentId || '').trim();
    const dateKey = String(req.body?.dateKey || new Date().toISOString().slice(0, 10)).slice(0, 10);
    if (!commitmentId) {
      res.status(400).json({ error: 'commitmentId is required' });
      return;
    }
    const updated = await store.ackWearableCommitment(link.uid, commitmentId, dateKey);
    res.json({ ok: updated, commitmentId, dateKey });
  });

  return router;
}
