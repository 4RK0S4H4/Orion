/* A service worker for an Orion app people install (round 139). Copy it next to the page as sw.js, list your own files,
   and register it from the page: if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
   The page opens offline after its first visit; data the app keeps in localStorage needs nothing more.
   - The cache name carries your app's version and the Orion version (kept equal to package.json by scripts/build.mjs;
     in an app, the version in orion.json): change either and the old cache is dropped on the next visit, so an update
     never leaves a page on old Orion files. upgrade.mjs names this file when Orion changes; bump ORION here then.
   - FILES lists what the page links AND what Orion fetches later on its own: icons-solar.js (the first icon the page's
     icon file lacks) and m3color.js (an accent worked out at run time). A list copied from the page's tags misses those two.
   - The page itself is fetched from the network first, so a new version shows when online; everything else comes from
     the cache first. This sample is not registered by the repo's example page (it serves the files from ../../components). */
const APP = 'fathom-1';
const ORION = '2.3.0';
const CACHE = `${APP}-orion-${ORION}`;
const FILES = [
  './', 'index.html', 'app.css', 'app.js', 'data.js', 'brand.css', 'water.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'anybody.woff2', 'inter-app.woff2', 'icons-app.js',
  'orion.core.min.css', 'orion.core.min.js', 'orion.data.min.css', 'orion.data.min.js',
  'orion.charts.min.css', 'orion.charts.min.js', 'orion.extras.min.css', 'orion.extras.min.js',
  /* fetched by Orion on demand, never named in the page */
  'icons-solar.js', 'm3color.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(APP + '-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {   /* the page: network first, the cached page when offline */
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));   /* files: cache first (?v= stamps ignored) */
});
