// Keeps the app itself available offline. Mushaf pages and recitations are cached by app.js.
const SHELL = 'shell-v6';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'icons.js', 'manifest.webmanifest', 'vendor/adhan.js',
  'data/adhkar.json', 'data/nawawi.json', 'data/surahs.json', 'data/adhans.json', 'data/quran.json', 'fonts/Cairo-Regular.ttf', 'fonts/Cairo-Bold.ttf',
  'fonts/Amiri-Regular.ttf', 'icons/icon-180.png', 'icons/hero.jpg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL)
  .then((c) => c.addAll(FILES).then(() => c.add('adhan.ogg').catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Network first so updates arrive; the saved copy is used when offline.
  e.respondWith(fetch(e.request).then((r) => {
    if (r.status === 200) { const copy = r.clone(); caches.open(SHELL).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
