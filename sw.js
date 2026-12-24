// Peekaboo service worker: keeps the app files so it opens offline and can be installed.
// Notes live in the browser's own storage, so this only caches the app's code, fonts and pictures.
const CACHE = 'peekaboo-v1';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'merge.js', 'share.js', 'mascot.js', 'cast.js', 'cast.css',
  'crazy.js', 'crazy.css', 'boo.js', 'boo.css', 'fx.js', 'fx.css', 'study.js', 'hero.js', 'mindmap.js', 'tooldrawer.js',
  'icon.png', 'manifest.webmanifest', 'pwa/icon-192.png', 'pwa/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates show up), the saved copy when offline. Only this site's files; the sync server is never cached.
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r).then((m) => m || caches.match('index.html'))));
});
