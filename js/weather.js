// 날씨: Open-Meteo (무료, API 키 필요 없음) 7일 예보
import { settings } from './db.js';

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

export async function getWeather(place, force = false) {
  const cache = settings.get('weather', null);
  const key = `${place.lat},${place.lon}`;
  if (!force && cache && cache.key === key && Date.now() - cache.at < 60 * 60 * 1000) return cache.data;

  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${place.lat}&longitude=${place.lon}`
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max'
    + '&wind_speed_unit=ms&timezone=auto&forecast_days=7';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const j = await res.json();
    const d = j.daily;
    const days = d.time.map((date, i) => ({
      date,
      code: d.weather_code[i],
      max: d.temperature_2m_max[i],
      min: d.temperature_2m_min[i],
      rain: d.precipitation_sum[i] ?? 0,
      pop: d.precipitation_probability_max[i] ?? 0,
      wind: d.wind_speed_10m_max[i] ?? 0,
    }));
    settings.set('weather', { key, at: Date.now(), data: days });
    return days;
  } catch (e) {
    // 인터넷이 안 되면 마지막으로 받아둔 날씨라도 보여줘요
    if (cache && cache.key === key) return cache.data;
    throw e;
  }
}

// 휴대폰 위치 가져오기 (권한을 물어봐요)
export function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('no geolocation'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ name: '내 위치', lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
      reject,
      { timeout: 10000 },
    );
  });
}
