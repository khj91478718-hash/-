// 서비스 워커: 앱 파일을 폰에 저장해 두고, 인터넷이 없어도 앱이 열리게 해줘요.
// 앱 파일을 고치면 VERSION 숫자를 올려야 폰에서 새 버전을 받아요!
const VERSION = 'farm-ai-v4';
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/app.js', 'js/art.js', 'js/data.js', 'js/db.js', 'js/weather.js', 'js/assistant.js',
  'js/planner.js', 'js/regions.js', 'js/geo-kr.json', 'js/store.js', 'js/ui.js',
  'js/views/common.js', 'js/views/home.js', 'js/views/cal.js', 'js/views/diary.js', 'js/views/chat.js', 'js/views/crew.js', 'js/views/setup.js',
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

// ── 알림 ────────────────────────────────────────────────
// 알림을 누르면 앱을 열어요
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => list[0]?.focus() || self.clients.openWindow('./')));
});

// 안드로이드 크롬(홈 화면 앱)에서는 앱을 안 열어도 하루 한두 번 날씨를 보고 알려줘요.
// (아이폰은 이 기능이 없어서 앱을 열 때 알려줘요)
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'farm-daily') e.waitUntil(dailyCheck());
});

async function dailyCheck() {
  const res = await (await caches.open('farm-config')).match('farm-config.json');
  if (!res) return;
  const cfg = await res.json();
  if (!cfg.notify) return;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${cfg.lat}&longitude=${cfg.lon}`
    + '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=2';
  const d = (await (await fetch(url)).json()).daily;
  const i = 1; // 내일
  const msgs = [];
  if (d.precipitation_sum[i] >= 20) msgs.push(`☔ 내일 큰비 ${Math.round(d.precipitation_sum[i])}mm! 비료·약 치기는 미루고 배수로 확인해요`);
  else if (d.precipitation_probability_max[i] >= 60) msgs.push(`🌧️ 내일 비 올 확률 ${d.precipitation_probability_max[i]}%. 오늘 할 일을 먼저 끝내요`);
  if (d.temperature_2m_max[i] >= 33) msgs.push(`🥵 내일 폭염 ${Math.round(d.temperature_2m_max[i])}℃! 한낮엔 쉬어요`);
  if (d.temperature_2m_min[i] <= 2) msgs.push(`❄️ 내일 서리 ${Math.round(d.temperature_2m_min[i])}℃! 저녁에 보온 덮개 덮어요`);
  if (d.wind_speed_10m_max[i] >= 9) msgs.push(`🌬️ 내일 강풍 ${Math.round(d.wind_speed_10m_max[i])}m/s! 지주·하우스 묶어요`);
  if (msgs.length) await self.registration.showNotification(`🌾 ${cfg.name} 내일 날씨 알림`, { body: msgs.join('\n'), icon: 'icons/icon-192.png', tag: 'farm-daily' });
}
