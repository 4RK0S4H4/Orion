/* Steady: works offline once installed (cache first, then network) */
var CACHE = 'steady-v1';
var FILES = ['./', 'index.html', 'app.css', 'app.js', 'orion.core.min.css', 'orion.core.min.js', 'orion.data.min.css', 'orion.data.min.js', 'orion.extras.min.css', 'orion.extras.min.js', 'icons-app.js', 'inter-app.woff2', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); });
self.addEventListener('fetch', function (e) { e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request); })); });
