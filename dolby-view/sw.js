// 앱 파일을 저장해 두고 인터넷이 없어도 열리게 한다. 파일을 고치면 VERSION을 올린다.
const VERSION = 'dolby-view-v3';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'geometry.js', 'theater.js', 'manifest.webmanifest',
  'vendor/three.module.min.js', 'vendor/three.core.min.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // 같은 주소의 농사 앱 캐시는 건드리지 않는다
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('dolby-view-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then((c) => c.put(e.request, copy))); }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
