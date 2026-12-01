// No almacenamos páginas autenticadas, respuestas API, cookies ni datos personales.
const VERSION = 'nr-offline-v1';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(['/offline.html', '/pwa-192.png'])));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('nr-offline-') && key !== VERSION)
      .map(key => caches.delete(key))
  )));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.mode !== 'navigate') return;
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
});
