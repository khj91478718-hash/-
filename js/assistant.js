// 🤖 규칙 기반 "AI 비서"
// 진짜 AI(예: Claude API)로 바꾸고 싶으면 이 파일의 함수만 바꾸면 돼요.
// 화면(app.js)은 여기 함수들의 결과만 받아서 그려요.
import { CROPS, PRODUCTS, PYEONG_M2 } from './data.js';

const DAY = 86400000;
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDate = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
export const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysSince = (s) => Math.round((today() - parseDate(s)) / DAY);

// ── 1. 비료·토양 계산 + 견적서 ─────────────────────────────
export function calcFertilizer({ cropKey, pyeong, soilDepthCm = 0, prices = {} }) {
  const crop = CROPS[cropKey];
  const m2 = pyeong * PYEONG_M2;
  const k = m2 / 1000; // 10a(1000㎡) 대비 비율
  const items = [];
  const add = (key, kg, why) => {
    const p = { ...PRODUCTS[key], price: prices[key] ?? PRODUCTS[key].price };
    const bags = Math.max(1, Math.ceil(kg / p.bag));
    items.push({ key, name: p.name, kg, bags, unit: p.bag, price: p.price, cost: bags * p.price, why });
  };
  add('compost', crop.compost * k, '밑거름 · 흙을 부드럽게');
  add('urea', (crop.fert.N * k) / 0.46, `질소 ${(crop.fert.N * k).toFixed(2)}kg · 잎과 줄기`);
  add('phos', (crop.fert.P * k) / 0.2, `인산 ${(crop.fert.P * k).toFixed(2)}kg · 뿌리와 꽃`);
  add('potash', (crop.fert.K * k) / 0.6, `칼리 ${(crop.fert.K * k).toFixed(2)}kg · 열매와 튼튼함`);
  let soilL = 0;
  if (soilDepthCm > 0) {
    soilL = m2 * (soilDepthCm / 100) * 1000; // ㎥ → L
    const p = { ...PRODUCTS.soil, price: prices.soil ?? PRODUCTS.soil.price };
    const bags = Math.ceil(soilL / 50);
    items.push({ key: 'soil', name: p.name, kg: soilL, isL: true, bags, unit: 50, price: p.price, cost: bags * p.price, why: `${soilDepthCm}cm 높이로 채우기` });
  }
  const total = items.reduce((s, x) => s + x.cost, 0);
  // 밑거름(심기 전) / 웃거름(자라는 중) 나누기: 질소·칼리는 절반씩
  const split = `요소와 염화칼리는 절반은 심기 1~2주 전 밑거름으로, 나머지는 자라면서 2~3번 나눠 웃거름으로 주세요. 퇴비·용과린은 전부 밑거름이에요.`;
  return { crop, m2, items, total, soilL, split };
}

// ── 2. 수확 시기 예측 ─────────────────────────────────────
// 기본 생육일수에, 앞으로의 기온이 작물에게 맞는지 보고 조금 당기거나 미뤄요.
export function predictHarvest(myCrop, weather) {
  const crop = CROPS[myCrop.type];
  const planted = parseDate(myCrop.planted);
  let [lo, hi] = crop.days;
  let note = '평균 생육일수 기준';
  if (weather?.length) {
    const avg = weather.reduce((s, d) => s + (d.max + d.min) / 2, 0) / weather.length;
    const [tMin, tMax] = crop.temp;
    let shift = 0;
    if (avg < tMin) shift = Math.round((tMin - avg) * 1.5);      // 추우면 늦어져요
    else if (avg > tMax) shift = Math.round((avg - tMax) * 1);   // 너무 더워도 조금 늦어져요
    else shift = -2;                                              // 딱 좋으면 살짝 빨라져요
    shift = Math.max(-5, Math.min(15, shift));
    lo += shift; hi += shift;
    note = `이번 주 평균 ${avg.toFixed(1)}℃ (적정 ${tMin}~${tMax}℃) → ${shift > 0 ? `${shift}일 늦춰` : shift < 0 ? `${-shift}일 당겨` : '그대로'} 예측`;
  }
  const from = new Date(planted.getTime() + lo * DAY);
  const to = new Date(planted.getTime() + hi * DAY);
  const age = daysSince(myCrop.planted);
  const progress = Math.max(0, Math.min(1, age / lo));
  const dday = Math.round((from - today()) / DAY);
  return { from, to, age, progress, dday, note, stage: stageOf(progress) };
}

export function stageOf(p) {
  // level 은 art.js 의 성장 그림 번호예요 (0 씨앗 → 4 수확)
  if (p >= 1) return { level: 4, name: '고개 숙여 익었어요' };
  if (p >= 0.7) return { level: 3, name: '이삭이 영그는 중' };
  if (p >= 0.35) return { level: 2, name: '쑥쑥 자라는 중' };
  if (p >= 0.08) return { level: 1, name: '새싹' };
  return { level: 0, name: '씨앗·모종' };
}

// ── 3. 날씨 기반 농사 일정 ─────────────────────────────────
// 날짜별로 할 일 목록을 만들어요. type: warn(주의) / good(적기) / task(작물 할 일)
export function buildSchedule(weather, myCrops) {
  const out = {};
  const push = (date, item) => (out[date] ??= []).push(item);
  const names = myCrops.map((c) => c.nick || CROPS[c.type].name).join('·') || '작물';

  (weather || []).forEach((d, i) => {
    const next = weather[i + 1];
    const wet = d.pop >= 60 || d.rain >= 5;
    if (wet) push(d.date, { type: 'warn', text: `비 예보(${d.pop}%) — 물주기·비료·농약은 미뤄요. 배수로 점검!` });
    if (!wet && next && (next.pop >= 60 || next.rain >= 5)) push(d.date, { type: 'good', text: '내일 비 소식 — 오늘 웃거름 주기·파종하기 좋은 날' });
    if (d.min <= 2) push(d.date, { type: 'warn', text: `최저 ${Math.round(d.min)}℃ 서리 주의 — 부직포·비닐 덮기` });
    if (d.max >= 32) push(d.date, { type: 'warn', text: `최고 ${Math.round(d.max)}℃ 폭염 — 아침·저녁에 물 주고 한낮 작업 쉬기` });
    if (d.wind >= 9) push(d.date, { type: 'warn', text: `바람 ${Math.round(d.wind)}m/s — 지주·비닐하우스 단단히 묶기` });
    const dryRun = weather.slice(Math.max(0, i - 2), i + 1).every((x) => x.rain < 1 && x.pop < 40);
    if (i >= 2 && dryRun && !wet && d.max >= 15) push(d.date, { type: 'good', text: `사흘째 맑음 — ${names} 물 듬뿍 주기` });
  });

  // 작물별 할 일 (심은 날부터 계산)
  const start = today();
  for (const c of myCrops) {
    const crop = CROPS[c.type];
    const planted = parseDate(c.planted);
    for (const t of crop.tasks) {
      const when = new Date(planted.getTime() + t.day * DAY);
      const diff = Math.round((when - start) / DAY);
      if (diff >= -3 && diff <= 6) {
        const date = isoDate(diff < 0 ? start : when);
        push(date, { type: 'task', text: `${crop.icon} ${c.nick || crop.name}: ${t.text}${diff < 0 ? ' (밀린 일)' : ''}` });
      }
    }
  }
  return out;
}

// ── 4. 비서에게 물어보기 (키워드 규칙) ──────────────────────
export function answer(question, { myCrops, weather, farm }) {
  const q = question.replace(/\s/g, '');
  const target = myCrops.find((c) => q.includes(CROPS[c.type].name) || (c.nick && q.includes(c.nick.replace(/\s/g, ''))))
    || (Object.entries(CROPS).find(([, v]) => q.includes(v.name)) && { type: Object.entries(CROPS).find(([, v]) => q.includes(v.name))[0], planted: null })
    || myCrops[0];
  const crop = target && CROPS[target.type];
  const has = (...w) => w.some((x) => q.includes(x));

  if (has('비료', '거름', '퇴비', '견적')) {
    if (!crop) return '작물을 먼저 등록하면 비료량을 계산해 드릴게요!';
    const r = calcFertilizer({ cropKey: target.type, pyeong: farm.pyeong || 10 });
    return `${farm.pyeong || 10}평 ${crop.name} 기준이에요.\n` + r.items.map((x) => `· ${x.name} ${x.kg.toFixed(1)}kg`).join('\n')
      + `\n예상 비용 약 ${r.total.toLocaleString()}원. 자세한 견적서는 '계산' 탭에서 볼 수 있어요.`;
  }
  if (has('수확', '언제')) {
    if (!crop) return '어떤 작물인지 알려주세요. 예) "고추 언제 수확해?"';
    if (!target.planted) return `${crop.name}는 심고 나서 보통 ${crop.days[0]}~${crop.days[1]}일 뒤에 수확해요.`;
    const p = predictHarvest(target, weather);
    return `${crop.icon} ${target.nick || crop.name}는 ${fmtDate(p.from)} ~ ${fmtDate(p.to)} 사이에 수확할 수 있을 것 같아요. (${p.dday > 0 ? `D-${p.dday}` : '지금 수확 가능!'})\n${p.note}`;
  }
  if (has('물')) {
    if (!crop) return '보통 겉흙 2~3cm가 말랐을 때 듬뿍 주는 게 좋아요.';
    const rainSoon = weather?.slice(0, 2).some((d) => d.pop >= 60);
    return `${crop.name}는 ${crop.water}일에 한 번 정도, 겉흙이 마르면 듬뿍 주세요.` + (rainSoon ? '\n그런데 곧 비 소식이 있어서 오늘은 쉬어도 돼요 ☔' : '');
  }
  if (has('날씨', '비와', '비오', '추워', '더워')) {
    if (!weather?.length) return '날씨 정보를 아직 못 불러왔어요. 일정 탭에서 지역을 설정해 주세요.';
    const d = weather[0];
    return `오늘은 최고 ${Math.round(d.max)}℃ / 최저 ${Math.round(d.min)}℃, 비 올 확률 ${d.pop}%예요.`;
  }
  if (has('벌레', '병', '노랗', '시들', '잎')) {
    return '잎이 노랗거나 시들면 ① 물이 너무 많거나 적은지 ② 잎 뒷면에 벌레가 있는지 ③ 비료가 부족한지 차례로 확인해 보세요. 사진을 일기에 남겨두면 변화를 비교하기 좋아요.'
      + (crop ? `\n💡 ${crop.tip}` : '');
  }
  if (has('팁', '추천', '알려')) return crop ? `💡 ${crop.tip}` : '작물을 등록하면 맞춤 팁을 알려드려요.';
  return '아직 배우는 중인 비서라 이런 질문을 잘 알아들어요 🙂\n· "고추 비료 얼마나 필요해?"\n· "상추 언제 수확해?"\n· "오늘 물 줘도 돼?"\n· "잎이 노랗게 변했어"';
}
