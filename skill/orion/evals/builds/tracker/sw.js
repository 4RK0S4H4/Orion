/* Daybook's service worker (setup.md, "An app people install": the app's own file; cache the page, the app's files and
   the Orion files it links, then the network). The cache name carries the Orion version and the app's own version, so
   an Orion update never serves old files: bump APP when any file here changes. */
var ORION = '2.2.1', APP = '1';
var CACHE = 'daybook-' + APP + '-orion-' + ORION;
var FILES = [
  './', 'index.html', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'orion.core.min.css', 'orion.core.min.js', 'orion.data.min.css', 'orion.data.min.js',
  'orion.charts.min.css', 'orion.charts.min.js', 'orion.extras.min.css', 'orion.extras.min.js',
  'orion.inputs.min.css', 'orion.inputs.min.js',
  'icons-app.js', 'icons-solar.js',   /* icons-solar.js is fetched on first use of an icon icons-app.js lacks: cache it so that works offline */
  'm3color.js',                       /* loaded on demand when the visitor picks a color */
  'inter-app.woff2'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('daybook-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* cache first (everything the app needs is in the cache); a page request falls back to the cached shell */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return req.mode === 'navigate' ? caches.match('index.html') : Response.error(); });
  }));
});
