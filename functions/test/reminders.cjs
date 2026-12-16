const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const webpush = require('web-push');
const { reminder, nextDue, localClock } = require('../lib/goalPush');
const { validEndpoint, dispatchDue, goalPushSettings } = require('../lib/push');
const now = Date.parse('2026-12-16T12:00:00Z');
const date = '2026-12-16';
const prefs = { time: '19:00', zone: 'Asia/Jakarta', details: false, lang: 'id' };
const step = {
  id: 'a',
  dreamGoal: 'Buka toko',
  updates: [{ date: '2026-12-15', status: 'progress', next: 'Hubungi tiga toko' }],
};
const profile = { dreamSteps: [step] };
test('local clock, next day, missed slots and DST', () => {
  assert.deepEqual(localClock(now, prefs.zone), { date, time: '19:00' });
  assert.equal(nextDue(now - 60000, prefs), now);
  assert.equal(nextDue(now, prefs), now + 86400000);
  assert.equal(nextDue(now - 60000, prefs, date), now + 86400000);
  const ny = { ...prefs, zone: 'America/New_York' };
  assert.equal(nextDue(Date.parse('2026-03-08T00:00:00Z'), ny), Date.parse('2026-03-08T23:00:00Z'));
});
test('default privacy, personal follow-up, no duplicate update, achievement', () => {
  assert.doesNotMatch(reminder(profile, prefs, date), /toko/);
  assert.match(reminder(profile, { ...prefs, details: true }, date), /Buka toko.*Hubungi tiga toko/);
  const today = { ...step, updates: [{ date, status: 'progress' }] };
  assert.equal(reminder({ dreamSteps: [today] }, prefs, date), null);
  assert.match(
    reminder(
      { dreamSteps: [{ ...today, archived: true, updates: [{ date, status: 'achieved' }] }] },
      prefs,
      date,
    ),
    /hal lain/,
  );
  assert.match(reminder({ dreamSteps: [{ ...step, completed: true }] }, prefs, date), /Apakah/);
  assert.match(
    reminder({ dreamSteps: [{ ...step, updates: [{ status: 'blocked' }] }] }, prefs, date),
    /Kendala/,
  );
});
test('push service allowlist', () => {
  assert.ok(validEndpoint('https://web.push.apple.com/a'));
  assert.ok(validEndpoint('https://updates.push.services.mozilla.com/wpush/v2/a'));
  for (const url of [
    'http://fcm.googleapis.com/a',
    'https://local.invalid/a',
    'https://fcm.googleapis.com.local.invalid/a',
    'https://fcm.googleapis.com:444/a',
  ])
    assert.equal(validEndpoint(url), false);
});
test('worker handles push without an open page, ignores stale accounts and opens dashboard', async () => {
  const events = {},
    notes = [],
    windows = [];
  const self = {
    addEventListener: (key, fn) => (events[key] = fn),
    registration: { showNotification: (title, opts) => notes.push({ title, ...opts }) },
    clients: { matchAll: async () => [], openWindow: (url) => windows.push(url) },
  };
  const caches = { open: async () => ({ match: async () => new Response('current') }) };
  require('node:vm').runInNewContext(readFileSync(__dirname + '/../../public/goal-push.js', 'utf8'), {
    self,
    caches,
    URL,
  });
  let wait;
  for (const binding of ['old', 'current']) {
    events.push({ data: { json: () => ({ body: 'Follow up', binding }) }, waitUntil: (p) => (wait = p) });
    await wait;
  }
  assert.equal(notes.length, 1);
  events.notificationclick({ notification: { ...notes[0], close() {} }, waitUntil: (p) => (wait = p) });
  await wait;
  assert.deepEqual(windows, ['/#goal-review']);
});
test(
  'emulator registration, concurrent scheduler, Web Push encryption, opt-out and expiration',
  { skip: !process.env.FIRESTORE_EMULATOR_HOST },
  async () => {
    assert.ok(process.env.GCLOUD_PROJECT.startsWith('demo-'));
    const admin = require('firebase-admin');
    admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
    const db = admin.firestore();
    const uid = randomUUID();
    const sub = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/' + uid,
      keys: { auth: randomBytes(16).toString('base64url'), p256dh: webpush.generateVAPIDKeys().publicKey },
    };
    const data = { ...prefs, binding: randomUUID(), details: true, action: 'save', sub };
    const run = (action, as = uid) => goalPushSettings.run({ auth: { uid: as }, data: { ...data, action } });
    const devices = db.collection('goalPushDevices');
    try {
      await assert.rejects(goalPushSettings.run({ data }));
      await run('save');
      await assert.rejects(run('save', 'other'));
      const ref = (await devices.where('uid', '==', uid).get()).docs[0].ref;
      await db.doc('users/' + uid + '/profile/main').set(profile);
      await ref.update({ due: now });
      let sent = 0;
      const send = async (subscription, payload, opts) => {
        const encrypted = webpush.generateRequestDetails(subscription, payload, opts);
        assert.ok(encrypted.body.length > 0);
        assert.match(JSON.parse(payload).body, /Hubungi tiga toko/);
        sent++;
      };
      await Promise.all([dispatchDue(now, send), dispatchDue(now, send)]);
      assert.equal(sent, 1);
      await run('off');
      assert.equal((await ref.get()).exists, false);
      await run('save');
      await ref.update({ due: now });
      await dispatchDue(now, async () => {
        throw { statusCode: 410 };
      });
      assert.equal((await ref.get()).exists, false);
    } finally {
      await admin.app().delete();
    }
  },
);
