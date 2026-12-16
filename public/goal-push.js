// Imported by the PWA service worker. Only the current installation can display its payload.
self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      if (!event.data) return;
      const data = event.data.json();
      const cache = await caches.open('levelup-push-v1');
      const active = await cache.match('/__goal-binding');
      if (!active || !data.binding || (await active.text()) !== data.binding || typeof data.body !== 'string')
        return;
      await self.registration.showNotification('Level Up Coach', {
        body: data.body,
        tag: 'levelup-goals',
        icon: '/pwa-192x192.png',
        data: { goalReview: true },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  if (!event.notification.data?.goalReview) return;
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const dashboard = windows.find((c) => new URL(c.url).pathname === '/');
      if (dashboard) {
        await dashboard.focus();
        dashboard.postMessage('open-goal-review');
      } else {
        await self.clients.openWindow('/#goal-review');
      }
    })(),
  );
});
