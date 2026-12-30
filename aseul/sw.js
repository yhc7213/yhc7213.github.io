// Offline support. Always tries the network first (so an update shows up at once)
// and falls back to the saved copy when there is no connection.
const CACHE = 'aseul-v16';
const FILES = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'js/core.js',
  'js/bot.js',
  'js/meta.js',
  'js/rivals.js',
  'js/replay.js',
  'js/online.js',
  'js/config.js',
  'js/ads.js',
  'privacy.html',
  'js/render.js',
  'js/audio.js',
  'js/i18n.js',
  'js/lang/en.js',
  'js/portal.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'sfx/parry.mp3',
  'sfx/block.mp3',
  'sfx/dash.mp3',
  'sfx/hit.mp3',
  'vfx/parry.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
  );
});
