// Offline support. Always tries the network first (so an update shows up at once)
// and falls back to the saved copy when there is no connection.
const CACHE = 'bukjeok-v20';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const FILES = [
  './',
  'index.html',
  'privacy.html',
  'css/style.css',
  'js/app.js',
  'js/portal.js',
  'js/core.js',
  'js/render.js',
  'js/light.js',
  'js/guide.js',
  'js/story.js',
  'js/audio.js',
  'js/ads.js',
  'js/config.js', 'js/tales.js', 'js/shops.js',
  'js/i18n.js', 'js/lang/en.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'sfx/bell.mp3',
  'sfx/coin.mp3',
  'sfx/chime.mp3',
  'sfx/sizzle_tap.mp3',
  'sfx/sizzle_loop.mp3',
  'vfx/sparkle.webp',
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
  // The signboard font comes from Google Fonts; keep the first copy so the game still looks right offline.
  if (e.request.method === 'GET' && FONT_HOSTS.includes(new URL(e.request.url).hostname)) {
    e.respondWith(
      caches.open(CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res && res.ok) c.put(e.request, res.clone());
        return res;
      }).catch(() => new Response('', { status: 504 })))),
    );
    return;
  }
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
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || (e.request.mode === 'navigate' ? caches.match('index.html') : new Response('', { status: 504 })))),
  );
});
