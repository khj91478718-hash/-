// 날씨: Open-Meteo (무료, API 키 없음) — 14일 예보 + 시간별 예보
// 지역 찾기: Open-Meteo 지명 검색(geocoding)
import { settings } from './db.js';
import { findSido } from './regions.js';

const CODES = [
  [0, '☀️', '맑음'], [1, '🌤️', '대체로 맑음'], [2, '⛅', '구름 조금'], [3, '☁️', '흐림'],
  [45, '🌫️', '안개'], [48, '🌫️', '안개'], [51, '🌦️', '이슬비'], [53, '🌦️', '이슬비'], [55, '🌦️', '이슬비'],
  [61, '🌧️', '비'], [63, '🌧️', '비'], [65, '🌧️', '강한 비'], [66, '🌧️', '어는 비'], [67, '🌧️', '어는 비'],
  [71, '🌨️', '눈'], [73, '🌨️', '눈'], [75, '❄️', '많은 눈'], [77, '🌨️', '싸락눈'],
  [80, '🌦️', '소나기'], [81, '🌧️', '소나기'], [82, '⛈️', '강한 소나기'],
  [85, '🌨️', '눈 소나기'], [86, '🌨️', '눈 소나기'], [95, '⛈️', '뇌우'], [96, '⛈️', '뇌우'], [99, '⛈️', '뇌우'],
];
export const describe = (code) => {
  const c = CODES.find((x) => x[0] === code) || [code, '🌡️', '날씨'];
  return { icon: c[1], text: c[2] };
};

const key = (loc) => `${(+loc.lat).toFixed(2)},${(+loc.lon).toFixed(2)}`;

// 한 위치의 예보: { daily:[{date,code,max,min,rain,pop,wind}], hourly:[{time,date,hour,temp,pop,rain,wind}] }
export async function getForecast(loc, force = false) {
  const all = settings.get('wx', {});
  const k = key(loc);
  const hit = all[k];
  if (!force && hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.data;

  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${loc.lat}&longitude=${loc.lon}`
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max'
    + '&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m'
    + '&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=14';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const j = await res.json();
    const d = j.daily, h = j.hourly;
    const data = {
      daily: d.time.map((date, i) => ({
        date, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
        rain: d.precipitation_sum[i] ?? 0, pop: d.precipitation_probability_max[i] ?? 0, wind: d.wind_speed_10m_max[i] ?? 0,
      })),
      hourly: h.time.map((t, i) => ({
        date: t.slice(0, 10), hour: +t.slice(11, 13), temp: h.temperature_2m[i],
        pop: h.precipitation_probability[i] ?? 0, rain: h.precipitation[i] ?? 0, wind: h.wind_speed_10m[i] ?? 0,
      })),
    };
    // 오래된 위치 캐시는 지우고 최근 6곳만 남겨요
    const next = Object.fromEntries(Object.entries({ ...all, [k]: { at: Date.now(), data } }).sort((a, b) => b[1].at - a[1].at).slice(0, 6));
    settings.set('wx', next);
    return data;
  } catch (e) {
    if (hit) return hit.data; // 인터넷이 안 되면 예전에 받아둔 예보라도
    throw e;
  }
}

// 도/시군/읍면/리 → 좌표 찾기. 작은 단위부터 찾아보고, 못 찾으면 큰 단위로.
export async function geocode(region) {
  const sido = findSido(region.sido);
  const tries = [region.ri, region.eupmyeon, region.sigungu, region.sigungu?.replace(/[시군구]$/, '')].filter((x) => x && x.length > 1);
  for (const name of tries) {
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=20&language=ko&countryCode=KR`;
      const j = await (await fetch(url)).json();
      const list = j.results || [];
      // 같은 도·시군에 있는 결과를 골라요
      const sgg = region.sigungu?.replace(/[시군구]$/, '');
      const ok = list.find((r) => (!sido || `${r.admin1 || ''}`.includes(sido.short) || `${r.admin1 || ''}`.includes(sido.name.slice(0, 2)))
        && (!sgg || name === region.sigungu || `${r.admin2 || ''}${r.admin3 || ''}`.includes(sgg)))
        || list.find((r) => !sido || `${r.admin1 || ''}`.includes(sido.short));
      if (ok) return { lat: +ok.latitude.toFixed(3), lon: +ok.longitude.toFixed(3), found: name };
    } catch { /* 인터넷 문제면 다음 방법으로 */ }
  }
  if (sido) return { lat: sido.lat, lon: sido.lon, found: sido.short + '(도청 근처)' };
  throw new Error('not found');
}

// 휴대폰 GPS 위치 (밭에 서서 누르면 가장 정확해요)
export function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('no geolocation'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4) }),
      reject, { timeout: 15000, enableHighAccuracy: true },
    );
  });
}
