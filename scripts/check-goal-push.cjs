const { chromium } = require('playwright-core');
const { spawn } = require('node:child_process');
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', '4981', '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' },
);
(async () => {
  const origin = 'http://127.0.0.1:4981';
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      if ((await fetch(origin + '/sw.js')).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  const b = await chromium.launch({ executablePath: process.env.GYM_BROWSER_PATH || undefined });
  try {
    const ctx = await b.newContext();
    await ctx.grantPermissions(['notifications'], { origin });
    await ctx.route('**/*', (r) => (r.request().url().startsWith(origin) ? r.continue() : r.abort()));
    const monitor = await ctx.newPage(),
      cdp = await ctx.newCDPSession(monitor);
    let rid;
    cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
      for (const r of registrations) if (r.scopeURL === origin + '/') rid = r.registrationId;
    });
    await cdp.send('ServiceWorker.enable');
    const p = await ctx.newPage();
    await p.goto(origin + '/manifest.webmanifest');
    await p.evaluate(async () => {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      await (await caches.open('levelup-push-v1')).put('/__goal-binding', new Response('demo-binding'));
    });
    await p.evaluate(async () => {
      const sw = (await navigator.serviceWorker.ready).active;
      if (sw.state !== 'activated')
        await new Promise((resolve) =>
          sw.addEventListener('statechange', () => {
            if (sw.state === 'activated') resolve();
          }),
        );
    });
    await p.close();
    console.log(
      'app tabs closed',
      ctx.pages().map((p) => p.url()),
    );
    if (!rid) throw Error('registration missing');
    await cdp.send('ServiceWorker.deliverPushMessage', {
      origin,
      registrationId: rid,
      data: JSON.stringify({ binding: 'demo-binding', body: 'Test progress offline' }),
    });
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const worker = ctx.serviceWorkers()[0];
      if (
        worker &&
        (await worker.evaluate(async () => {
          const notes = await self.registration.getNotifications();
          const ok = notes.some((n) => n.body === 'Test progress offline');
          notes.forEach((n) => n.close());
          return ok;
        }))
      ) {
        console.log('PASS Chrome SW notification with app closed');
        return;
      }
    }
    throw Error('notification missing');
  } finally {
    await b.close();
  }
})().finally(() => server.kill());
