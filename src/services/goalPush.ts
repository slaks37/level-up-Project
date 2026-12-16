import { getAuth } from 'firebase/auth';
import { doc, getDoc, getFirestore, runTransaction } from 'firebase/firestore';
import { nextDue, type Preferences } from '../../functions/src/goalPush';
import type { Language } from '../types';

const key = 'levelup:goal-push';
type Settings = {
  uid: string;
  time: string;
  zone: string;
  details: boolean;
  lang: Language;
  binding: string;
};
export const canPush = () =>
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window &&
  'caches' in window;
export function savedPush(): Settings | null {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}
type Request =
  | { action: 'key' }
  | { action: 'off'; sub: PushSubscriptionJSON }
  | (Settings & { action: 'save'; sub: PushSubscriptionJSON });
type Result = { publicKey?: string; enabled?: boolean };
type Device = Preferences & { due: number; lastDate: string; binding: string; sub: PushSubscriptionJSON };

async function queue(data: Request): Promise<Result> {
  const db = getFirestore();
  if (data.action === 'key')
    return { publicKey: (await getDoc(doc(db, 'pushInternal', 'public'))).data()?.publicKey };
  const uid = getAuth().currentUser?.uid;
  if (!uid || !data.sub.endpoint || (data.action === 'save' && data.uid !== uid)) throw new Error('account');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data.sub.endpoint));
  const key = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  const ref = doc(db, 'goalPushQueue', uid);
  return runTransaction(db, async (tx) => {
    const devices: Record<string, Device> = (await tx.get(ref)).data()?.devices || {};
    if (data.action === 'off') delete devices[key];
    else {
      const { time, lang, details, zone, binding, sub } = data;
      const lastDate = devices[key]?.lastDate || '';
      devices[key] = {
        time,
        lang,
        details,
        zone,
        binding,
        sub,
        lastDate,
        due: nextDue(Date.now(), data, lastDate),
      };
    }
    const entries = Object.values(devices);
    if (entries.length) tx.set(ref, { devices, due: Math.min(...entries.map((d) => d.due)) });
    else tx.delete(ref);
    return { enabled: data.action === 'save' };
  });
}

async function call(data: Request): Promise<Result> {
  if (!import.meta.env.VITE_GOAL_PUSH_ORIGIN && import.meta.env.VITE_GOAL_PUSH_BACKEND !== 'functions')
    return queue(data);
  const { getFunctions, httpsCallable, httpsCallableFromURL, connectFunctionsEmulator } =
    await import('firebase/functions');
  const fn = getFunctions(undefined, 'asia-southeast2');
  if (import.meta.env.DEV && fn.app.options.projectId?.startsWith('demo-')) {
    connectFunctionsEmulator(fn, '127.0.0.1', 5001);
  }
  const base = import.meta.env.VITE_GOAL_PUSH_ORIGIN;

  const execute = base
    ? httpsCallableFromURL<unknown, Result>(fn, new URL('/goalPushSettings', base).href, { timeout: 10000 })
    : httpsCallable<unknown, Result>(fn, 'goalPushSettings', { timeout: 10000 });
  return (await execute(data)).data;
}
async function registration() {
  const active = await navigator.serviceWorker.getRegistration();
  if (!active?.active) throw new Error('worker');
  return active;
}
export async function enablePush(uid: string, time: string, details: boolean, lang: Language) {
  if (!canPush() || (await Notification.requestPermission()) !== 'granted') throw new Error('permission');
  const worker = await registration();
  const { publicKey } = await call({ action: 'key' });
  if (!publicKey || getAuth().currentUser?.uid !== uid) throw new Error('account');
  let old = await worker.pushManager.getSubscription();
  if (old && !savedPush()) {
    await old.unsubscribe();
    old = null;
  }
  const sub =
    old || (await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
  const settings: Settings = {
    uid,
    time,
    lang,
    details,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    binding: crypto.randomUUID(),
  };
  try {
    const result = await call({ ...settings, action: 'save', sub: sub.toJSON() });
    if (!result.enabled || getAuth().currentUser?.uid !== uid) throw new Error('account');
    const cache = await caches.open('levelup-push-v1');
    await cache.put('/__goal-binding', new Response(settings.binding));
    localStorage.setItem(key, JSON.stringify(settings));
    return settings;
  } catch (error) {
    if (!old) await sub.unsubscribe().catch(() => false);
    throw error;
  }
}
export async function disablePush() {
  const saved = savedPush();
  localStorage.removeItem(key);
  if ('caches' in window) await caches.delete('levelup-push-v1');
  if (!canPush()) return;
  const worker = await navigator.serviceWorker.getRegistration();
  if (!worker) return;
  for (const note of await worker.getNotifications({ tag: 'levelup-goals' })) note.close();
  const sub = await worker.pushManager.getSubscription();
  if (!sub) return;
  const data = sub.toJSON();
  await sub.unsubscribe();
  if (saved && saved.uid === getAuth().currentUser?.uid)
    await call({ action: 'off', sub: data }).catch(() => {});
}
