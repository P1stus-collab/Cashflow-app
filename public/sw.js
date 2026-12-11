// Jednoduchy service worker: appka (nie data) sa da otvorit aj bez internetu.
// Vzdy najprv skusi siet (nova verzia z Vercelu ma prednost), az potom ulozenu kopiu.
// Volania /api (n8n) a Google prihlasenie sa nikdy neukladaju.
const CACHE = 'cashflow-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const kopia = res.clone(); caches.open(CACHE).then((c) => c.put(req, kopia)); }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('/') : undefined)).then((r) => r || Response.error()))
  );
});
