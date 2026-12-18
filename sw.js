// 서비스 워커: 앱 파일을 폰에 저장해 두고, 인터넷이 없어도 앱이 열리게 해줘요.
// 앱 파일을 고치면 VERSION 숫자를 올려야 폰에서 새 버전을 받아요!
const VERSION = 'farm-ai-v2';
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/app.js', 'js/art.js', 'js/data.js', 'js/db.js', 'js/weather.js', 'js/assistant.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'img/welcome.jpg', 'img/home.jpg', 'img/field.jpg', 'img/wheat.jpg', 'img/harvest.jpg',
  'img/scarecrow.jpg', 'img/reaper.jpg', 'img/birds.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 날씨 같은 외부 요청은 그대로 인터넷으로 보내요
  if (url.origin !== location.origin) return;
  // 내 앱 파일: 인터넷 먼저 시도 → 안 되면 저장해 둔 파일
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
