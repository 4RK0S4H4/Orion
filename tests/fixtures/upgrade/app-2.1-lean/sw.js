/* the files kept for offline use */
const FILES = ['index.html', 'app.js', 'draw.js', 'vendor/orion.core.min.css', 'vendor/orion.core.min.js', 'vendor/icons-app.js', 'vendor/inter-app.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open('pantry').then((c) => c.addAll(FILES))));
