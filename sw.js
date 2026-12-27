// オフラインでも開けるようにする Service Worker
const CACHE = 'moji-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'logo.png', 'favicon.ico', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('moji-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !font)) return;

  const fromNetwork = () => fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque'){
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
    }
    return res;
  });

  // フォントは保存済みを優先。サイト本体は更新が反映されるようネットを優先
  e.respondWith(font
    ? caches.match(e.request).then(hit => hit || fromNetwork())
    : fromNetwork().catch(() => caches.match(e.request, {ignoreSearch: true})));
});
