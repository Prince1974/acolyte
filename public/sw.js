const CACHE = 'acolyte-v1';
const ASSETS = ['/', '/quiz', '/app', '/css/base.css', '/css/landing.css', '/css/quiz.css', '/css/app.css', '/js/common.js', '/js/landing.js', '/icon.svg', '/fonts/fonts.css'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).pathname.startsWith('/api/')) return;
  e.respondWith(fetch(request).catch(() => caches.match(request)));
});