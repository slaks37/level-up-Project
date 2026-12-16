import { createHash } from 'node:crypto';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as webpush from 'web-push';
import { localClock, nextDue, reminder, type Preferences, type Profile } from './goalPush';

const region = 'asia-southeast2';
type Device = Preferences & {
  uid: string;
  binding: string;
  sub: webpush.PushSubscription;
  due: number;
  lastDate: string;
  revision: number;
};
type Keys = ReturnType<typeof webpush.generateVAPIDKeys>;
async function signingKeys(): Promise<Keys> {
  const db = getFirestore();
  const ref = db.doc('pushInternal/vapid');
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists) return snap.data() as Keys;
    const keys = webpush.generateVAPIDKeys();
    tx.create(ref, keys);
    return keys;
  });
}
function invalid(): never {
  throw new HttpsError('invalid-argument', 'Invalid push preferences');
}
export function validEndpoint(endpoint: string) {
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false;
  try {
    const u = new URL(endpoint);
    return (
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.hash &&
      (['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(
        u.hostname,
      ) ||
        u.hostname.endsWith('.notify.windows.com')) &&
      u.pathname.length > 1 &&
      u.href === endpoint
    );
  } catch {
    return false;
  }
}
export const goalPushSettings = onCall({ region, maxInstances: 5 }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first');
  const uid = req.auth.uid;
  const { action, sub, time, zone, details, lang, binding } = req.data || {};
  if (action === 'key') return { publicKey: (await signingKeys()).publicKey };
  if (!validEndpoint(sub?.endpoint)) return invalid();
  const db = getFirestore();
  const devices = db.collection('goalPushDevices');
  const ref = devices.doc(createHash('sha256').update(sub.endpoint).digest('hex'));
  return db.runTransaction(async (tx) => {
    const old = (await tx.get(ref)).data() as Device | undefined;
    if (old && old.uid !== uid) throw new HttpsError('permission-denied', 'Device already registered');
    if (action === 'off') {
      if (old) tx.delete(ref);
      return { enabled: false };
    }
    if (
      action !== 'save' ||
      typeof time !== 'string' ||
      !/^([01]\d|2[0-3]):(00|15|30|45)$/.test(time) ||
      typeof zone !== 'string' ||
      zone.length > 80 ||
      !['id', 'en'].includes(lang) ||
      typeof details !== 'boolean' ||
      typeof binding !== 'string' ||
      !/^[a-f0-9-]{36}$/.test(binding) ||
      !/^[\w-]{87}$/.test(sub.keys?.p256dh) ||
      !/^[\w-]{22}$/.test(sub.keys?.auth)
    )
      return invalid();
    if (
      typeof sub.keys.p256dh !== 'string' ||
      typeof sub.keys.auth !== 'string' ||
      Buffer.from(sub.keys.p256dh, 'base64url')[0] !== 4
    )
      return invalid();
    const pref: Preferences = { time, zone, lang, details };
    const now = Date.now();
    const lastDate = old?.lastDate || '';
    let due: number;
    try {
      due = nextDue(now, pref, lastDate);
    } catch {
      return invalid();
    }
    if (!old && (await tx.get(devices.where('uid', '==', uid).limit(6))).size >= 6)
      throw new HttpsError('resource-exhausted', 'Device limit reached');
    const device: Device = {
      ...pref,
      uid,
      binding,
      due,
      lastDate,
      revision: now,
      sub: { endpoint: sub.endpoint, keys: { auth: sub.keys.auth, p256dh: sub.keys.p256dh } },
    };
    tx.set(ref, device);
    return { enabled: true };
  });
});

export async function dispatchDue(now: number, send = webpush.sendNotification) {
  const db = getFirestore();
  const docs = await db.collection('goalPushDevices').where('due', '<=', now).orderBy('due').limit(500).get();
  if (docs.empty) return;
  const keys = await signingKeys();
  async function deliver(ref: FirebaseFirestore.DocumentReference) {
    // Reserve this local date transactionally before calling the external push service.
    const claimed = await db.runTransaction(async (tx) => {
      const device = (await tx.get(ref)).data() as Device | undefined;
      if (!device || device.due > now) return;
      const date = localClock(now, device.zone).date;
      const due = nextDue(now, device, date);
      if (device.lastDate === date || now - device.due > 3600000) {
        tx.update(ref, { due: nextDue(now, device, device.lastDate) });
        return;
      }
      const profile = (
        await tx.get(db.collection('users').doc(device.uid).collection('profile').doc('main'))
      ).data() as Profile | undefined;
      if (!profile) {
        tx.delete(ref);
        return;
      }
      const body = Array.isArray(profile.dreamSteps) ? reminder(profile, device, date) : null;
      tx.update(ref, { lastDate: date, due });
      return body ? { body, device, date } : undefined;
    });
    if (!claimed) return;
    const { body, device, date } = claimed;
    try {
      await send(device.sub, JSON.stringify({ body, binding: device.binding, date }), {
        TTL: 3600,
        timeout: 10000,
        topic: 'levelup-daily',
        vapidDetails: { subject: 'https://levelup.sociopreneur.online', ...keys },
      });
    } catch (error) {
      const code = (error as { statusCode?: number }).statusCode;
      await db.runTransaction(async (tx) => {
        const latest = (await tx.get(ref)).data() as Device | undefined;
        if (!latest || latest.revision !== device.revision || latest.lastDate !== date) return;
        if (code === 410 || code === 404) tx.delete(ref);
        else if ((code === 429 || (code && code >= 500)) && now - device.due < 2700000)
          tx.update(ref, { due: device.due, lastDate: device.lastDate });
      });
      console.warn('Daily push provider error', code || 'network');
    }
  }
  for (let i = 0; i < docs.size; i += 20) {
    const results = await Promise.allSettled(docs.docs.slice(i, i + 20).map((d) => deliver(d.ref)));
    if (results.some((r) => r.status === 'rejected')) console.warn('One or more push jobs failed');
  }
}
export const goalPushDaily = onSchedule(
  { region, schedule: '*/15 * * * *', timeZone: 'UTC', maxInstances: 1, timeoutSeconds: 540 },
  async () => dispatchDue(Date.now()),
);
