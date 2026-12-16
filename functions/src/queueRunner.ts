import { initializeApp, deleteApp, setLogLevel } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  where,
  type DocumentReference,
  type Transaction,
} from 'firebase/firestore/lite';
import { createHash } from 'node:crypto';
import * as push from 'web-push';
import { localClock, nextDue, reminder, type Preferences, type Profile } from './goalPush';
import { validEndpoint } from './push';

type Device = Preferences & { binding: string; sub: push.PushSubscription; due: number; lastDate: string };
type Devices = Record<string, Device>;
type Credentials = {
  email: string;
  password: string;
  uid: string;
  apiKey: string;
  publicKey: string;
  privateKey: string;
};
function save(tx: Transaction, ref: DocumentReference, devices: Devices) {
  const entries = Object.values(devices);
  if (entries.length) tx.set(ref, { devices, due: Math.min(...entries.map((d) => d.due)) });
  else tx.delete(ref);
}
function valid(key: string, d: Device) {
  return (
    validEndpoint(d?.sub?.endpoint) &&
    createHash('sha256').update(d.sub.endpoint).digest('hex') === key &&
    typeof d.binding === 'string' &&
    /^[a-f0-9-]{36}$/.test(d.binding) &&
    typeof d.time === 'string' &&
    /^([01]\d|2[0-3]):(00|15|30|45)$/.test(d.time) &&
    typeof d.zone === 'string' &&
    d.zone.length < 81 &&
    Number.isSafeInteger(d.due) &&
    typeof d.details === 'boolean' &&
    ['id', 'en'].includes(d.lang) &&
    typeof d.sub.keys?.p256dh === 'string' &&
    /^[\w-]{87}$/.test(d.sub.keys.p256dh) &&
    typeof d.sub.keys?.auth === 'string' &&
    /^[\w-]{22}$/.test(d.sub.keys.auth)
  );
}

export async function run(cred: Credentials, now = Date.now()) {
  // SDK diagnostics may include account paths and subscription data in public CI logs.
  setLogLevel('silent');
  const app = initializeApp({ projectId: 'level-up-os-sl26', apiKey: cred.apiKey });
  const db = getFirestore(app);
  const stats = { accounts: 0, accepted: 0, expired: 0, failed: 0 };
  try {
    const auth = await signInWithEmailAndPassword(getAuth(app), cred.email, cred.password);
    if (auth.user.uid !== cred.uid) throw Error('Unexpected runner');
    const due = await getDocs(query(collection(db, 'goalPushQueue'), where('due', '<=', now), limit(500)));
    stats.accounts = due.size;
    async function deliver(ref: DocumentReference) {
      const claims = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists() || snap.data().due > now) return [];
        const devices: Devices = snap.data().devices;
        const profile = (await tx.get(doc(db, 'users', ref.id, 'profile', 'main'))).data() as
          Profile | undefined;
        if (!profile) {
          tx.delete(ref);
          return [];
        }
        const pending = [];
        for (const [key, d] of Object.entries(devices)) {
          if (!valid(key, d)) {
            delete devices[key];
            continue;
          }
          if (d.due > now) continue;
          try {
            const { date } = localClock(now, d.zone);
            const originalDue = d.due;
            if (d.lastDate === date || now - originalDue > 2 * 3600000) {
              d.due = nextDue(now, d, d.lastDate);
              continue;
            }
            d.due = nextDue(now, d, date);
            d.lastDate = date;
            const body = reminder(profile, d, date);
            if (body) pending.push({ key, d, body, date, originalDue });
          } catch {
            delete devices[key];
          }
        }
        save(tx, ref, devices);
        return pending;
      });
      for (const { key, d, body, date, originalDue } of claims) {
        try {
          await push.sendNotification(
            { endpoint: d.sub.endpoint, keys: { auth: d.sub.keys.auth, p256dh: d.sub.keys.p256dh } },
            JSON.stringify({ body, binding: d.binding, date }),
            {
              TTL: 3600,
              timeout: 10000,
              topic: 'levelup-daily',
              vapidDetails: {
                subject: 'https://levelup.sociopreneur.online',
                publicKey: cred.publicKey,
                privateKey: cred.privateKey,
              },
            },
          );
          stats.accepted++;
        } catch (error) {
          const code = (error as { statusCode?: number }).statusCode;
          const expired = code === 410 || code === 404;
          if (expired) stats.expired++;
          else stats.failed++;
          if (expired || ((code === 429 || (code && code >= 500)) && now - originalDue < 5400000)) {
            await runTransaction(db, async (tx) => {
              const devices: Devices = (await tx.get(ref)).data()?.devices || {};
              const current = devices[key];
              if (current?.binding !== d.binding || current.lastDate !== date) return;
              if (expired) delete devices[key];
              else {
                current.due = originalDue;
                current.lastDate = '';
              }
              save(tx, ref, devices);
            });
          }
        }
      }
    }
    for (let i = 0; i < due.size; i += 12) {
      const batch = await Promise.allSettled(due.docs.slice(i, i + 12).map((s) => deliver(s.ref)));
      stats.failed += batch.filter((r) => r.status === 'rejected').length;
    }
    return stats;
  } finally {
    await deleteApp(app);
  }
}
if (require.main === module) {
  run(JSON.parse(process.env.LEVELUP_PUSH_RUNNER || '{}'))
    .then((stats) => {
      console.log('Reminder delivery totals', stats);
      if (stats.failed) process.exitCode = 1;
    })
    .catch((e) => {
      console.error('Runner failed', String(e.code || 'unknown').slice(0, 60));
      process.exitCode = 1;
    });
}
