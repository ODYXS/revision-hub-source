/* Revision Hub service worker: it only shows a notification when a push arrives (a new big update). The push carries no text:
   the words come from /api/push?latest. No caching, no offline mode. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let m = { title: 'Revision Hub', body: 'A new update is out.', url: '/#patches' };
  try { const r = await fetch('/api/push?latest', { cache: 'no-store' }); if (r.ok) { const d = await r.json(); if (d && d.title) m = d; } } catch (x) {}
  await self.registration.showNotification(m.title, { body: m.body, tag: 'rh-update', data: { url: m.url || '/#patches' } });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const raw = String((e.notification.data && e.notification.data.url) || '');
  const url = new URL(raw.startsWith('/') && !raw.startsWith('//') ? raw : '/#patches', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if (new URL(c.url).origin === self.location.origin) { await c.focus(); if ('navigate' in c) return c.navigate(url); return; }
    return self.clients.openWindow(url);
  })());
});
