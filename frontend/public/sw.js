// Elite Events service worker
// Strategy: network-first for API calls, cache-first for static assets (fonts, images, scripts).
const CACHE = 'ee-v1';
const PRECACHE = ['/offline', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Never intercept API calls, hot-reload traffic or chrome-extension requests
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/webpack-hmr') || url.protocol !== 'https:' && url.hostname !== 'localhost') return;
  // API / navigation: network first, fallback to /offline for navigations
  if (url.pathname.startsWith('/api/') || e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.match('/offline').then((r) => r ?? new Response('Offline', { status: 503 }))
      )
    );
    return;
  }
  // Static assets: cache first, update in background
  if (e.request.destination === 'font' || e.request.destination === 'image' || e.request.destination === 'script' || e.request.destination === 'style') {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(e.request);
        const fetchPromise = fetch(e.request).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
        return cached ?? fetchPromise;
      })
    );
  }
});
