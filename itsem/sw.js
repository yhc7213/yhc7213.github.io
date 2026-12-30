// Service worker: keeps a copy of the game on the device so it opens without a connection.
// Always tries the network first so updates appear right away, falling back to cache offline.
const CACHE = 'itsem-v16';
const ASSETS = [
  './',
  'index.html',
  'privacy.html',
  'css/style.css',
  'js/app.js',
  'js/core.js',
  'js/render.js',
  'js/audio.js',
  'js/meta.js',
  'js/ads.js',
  'js/pay.js',
  'js/online.js',
  'js/i18n.js',
  'js/lang/en.js',
  'js/portal.js',
  'manifest.webmanifest',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'sfx/pluck.mp3',
  'sfx/pop.mp3',
  'sfx/clear.mp3',
  'sfx/chime.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
  );
});
