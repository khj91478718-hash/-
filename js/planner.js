// 🤖 날씨 기반 자동 스케줄링 AI (규칙 기반)
// 1) 작물별 할 일 만들기 → 2) 일기 기록 반영 → 3) 날씨 보고 미루기/앞당기기
// → 4) 하루 일이 몰리지 않게 우선순위로 나누기 → 5) 새벽/오전/한낮/오후/저녁 시간대 배치
import { CROPS, KINDS, RENTAL, ACTS, kindOf } from './data.js';
import { predictHarvest } from './assistant.js';

// ── 날짜 도우미 ──────────────────────────────────────────
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((toDate(a) - toDate(b)) / 86400000);
export const todayIso = () => iso(new Date());
export const fmt = (s) => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]})`; };
export const when = (s) => ['오늘', '내일', '모레'][diffDays(s, todayIso())] || fmt(s);

// 하루를 5개 시간대로 나눠요 (Timeblocks 처럼 위에 고정)
export const BLOCKS = [
  { id: 'dawn', name: '새벽', from: 5, to: 8 },
  { id: 'morning', name: '오전', from: 8, to: 11 },
  { id: 'noon', name: '한낮', from: 11, to: 15 },
  { id: 'afternoon', name: '오후', from: 15, to: 18 },
  { id: 'evening', name: '저녁', from: 18, to: 20 },
];

const FROST_WEAK = ['pepper', 'tomato', 'sweetpotato', 'bean', 'corn'];
const wet = (d) => d && (d.rain >= 1 || d.pop >= 60);
const heavy = (d) => d && (d.rain >= 20 || (d.pop >= 70 && d.rain >= 10));

// ── 메인: 농장 전체 일정 계산 ─────────────────────────────
export function planFarm({ fields, crops, logs, userTasks = [], wx = {}, done = {}, capacityMin = 300, to }) {
  const today = todayIso();
  const end = to || addDays(today, 60);
  const fieldOf = (id) => fields.find((f) => f.id === id) || fields[0];
  const day = (fid, s) => wx[fid]?.daily?.find((d) => d.date === s);
  const inForecast = (fid, s) => !!day(fid, s);
  const notes = [];
  let tasks = [];

  // 1) 작물별 할 일 만들기 ───────────────────────────────
  for (const c of crops) {
    const crop = CROPS[c.type];
    if (!crop) continue;
    const f = fieldOf(c.fieldId);
    const area = c.pyeong || f?.pyeong || 100;
    const myLogs = logs.filter((l) => (l.cropIds?.includes(c.id)) || (!l.cropIds?.length && l.fieldId === c.fieldId));
    const lastLog = (kind) => myLogs.filter((l) => l.acts?.some((a) => ACTS.find((x) => x.id === a)?.kind === kind)).map((l) => l.date).sort().pop();
    const pred = predictHarvest(c, wx[c.fieldId]?.daily);
    const harvestIso = iso(pred.from);
    const age = diffDays(today, c.planted);
    // 수확 기록이 있고 충분히 자랐으면 이 작물은 끝!
    if (lastLog('harvest') && age >= crop.days[0] * 0.8) continue;

    const base = { fieldId: c.fieldId, cropId: c.id, area, cropName: c.nick || crop.name, icon: crop.icon };
    crop.tasks.forEach((t, i) => {
      const kind = kindOf(t.text);
      const date = kind === 'harvest' ? harvestIso : addDays(c.planted, t.day);
      tasks.push({ ...base, id: `${c.id}:t${i}`, kind, title: t.text, date, origDate: date });
    });

    // 반복 일: 물 주기 / 방제 / 풀 뽑기 (마지막 기록에서 다시 세요)
    const repeat = (kind, every, start, stop, title, limitDays) => {
      let d = start;
      const last = addDays(today, limitDays);
      while (d <= stop && d <= last && d <= end) {
        if (d >= addDays(today, -3)) tasks.push({ ...base, id: `${c.id}:${kind}:${d}`, kind, title, date: d, origDate: d, repeat: true });
        d = addDays(d, every);
      }
    };
    const every = c.type === 'rice' ? 3 : Math.max(2, crop.water);
    repeat('water', every, addDays(lastLog('water') || c.planted, every), addDays(harvestIso, -7), c.type === 'rice' ? '논물 확인' : '물 주기', 7);
    repeat('spray', 14, addDays(lastLog('spray') || addDays(c.planted, 6), 14), addDays(harvestIso, -10), '병해충 예방 방제(약 치기)', 45);
    if (lastLog('mulch')) notes.push(`🌞 ${base.cropName}는 비닐을 덮어서 풀 뽑기 일정을 뺐어요.`);
    else repeat('weed', 21, addDays(lastLog('weed') || c.planted, 21), addDays(harvestIso, -14), '풀 뽑기', 45);

    // 농기구 대여 연계: 수확 며칠 전에 예약 알림
    const r = RENTAL[c.type];
    if (r && area >= r.minPyeong) {
      const d = addDays(harvestIso, -r.before);
      tasks.push({ ...base, id: `${c.id}:rental`, kind: 'rental', title: `${r.tool} 빌리기 예약`, date: d, origDate: d, rental: r.tool });
    }
  }

  // 내가 직접 넣은 일정
  for (const u of userTasks) {
    const f = fieldOf(u.fieldId);
    tasks.push({ ...u, user: true, origDate: u.date, area: f?.pyeong || 100, cropName: f?.name || '' });
  }

  // 2) 끝난 일 표시: 체크했거나, 비슷한 날 같은 일을 일기에 적었으면 완료 ──
  for (const t of tasks) {
    if (done[t.id]) { t.done = true; continue; }
    const hit = logs.find((l) => (l.cropIds?.includes(t.cropId) || (!l.cropIds?.length && l.fieldId === t.fieldId))
      && l.acts?.some((a) => ACTS.find((x) => x.id === a)?.kind === t.kind)
      && Math.abs(diffDays(l.date, t.date)) <= (t.repeat ? 1 : 5));
    if (hit) { t.done = true; t.doneBy = 'log'; }
  }
  // 오래 지난 일은 숨기고, 최근 밀린 일은 오늘로
  tasks = tasks.filter((t) => t.date <= end && (t.done ? t.date >= addDays(today, -40) : (t.date >= addDays(today, -7) || t.kind === 'harvest')));
  for (const t of tasks) {
    if (!t.done && t.date < today) {
      t.moved = { dir: 'late', icon: '⏰', msg: `${fmt(t.date)}에 못 한 일이에요. 오늘 챙겨요!` };
      t.date = today;
    }
  }

  // 3) 날씨 보고 미루기·앞당기기 ─────────────────────────
  const problem = (t, s) => {
    const d0 = day(t.fieldId, s), d1 = day(t.fieldId, addDays(s, 1)), dm1 = day(t.fieldId, addDays(s, -1));
    if (!d0) return null;
    switch (t.kind) {
      case 'spray':
        if (wet(d0) || wet(d1)) return { why: 'rain', d: wet(d0) ? d0 : d1 };
        if (d0.wind >= 7) return { why: 'wind', d: d0 };
        return null;
      case 'fert':
        if (heavy(d0) || heavy(d1)) return { why: 'heavy', d: heavy(d0) ? d0 : d1 };
        if (wet(d0)) return { why: 'rain', d: d0 };
        return null;
      case 'harvest':
        if (wet(d0)) return { why: 'rain', d: d0 };
        if (t.cropId && crops.find((c) => c.id === t.cropId)?.type === 'rice' && dm1 && dm1.rain >= 5) return { why: 'damp', d: dm1 };
        return null;
      case 'mulch': case 'plant': case 'weed': case 'care':
        if (d0.rain >= 10) return { why: 'rain', d: d0 };
        if (d0.wind >= 9) return { why: 'wind', d: d0 };
        return null;
      default: return null;
    }
  };
  const fieldName = (t) => fieldOf(t.fieldId)?.name || '';

  for (const t of tasks) {
    if (t.done || t.user || !inForecast(t.fieldId, t.date)) continue;
    const label = `${fieldName(t)} ${t.cropName} ${t.title}`.trim();

    // 물 주기: 비가 오면 쉬어요
    if (t.kind === 'water') {
      const d0 = day(t.fieldId, t.date), dm1 = day(t.fieldId, addDays(t.date, -1));
      if ((d0 && d0.rain >= 5) || (dm1 && dm1.rain >= 5)) {
        t.done = true; t.doneBy = 'rain';
        t.moved = { dir: 'skip', icon: '💧', msg: `${when(t.date)}엔 비가 대신 물을 줘요! ${fieldName(t)} 물 주기는 쉬어요 🙂` };
      }
      continue;
    }

    // 서리에 약한 작물: 서리 전에 수확 앞당기기
    if (t.kind === 'harvest' && FROST_WEAK.includes(crops.find((c) => c.id === t.cropId)?.type)) {
      const frost = wx[t.fieldId]?.daily?.find((d) => d.date >= today && d.date <= t.date && d.min <= 2);
      if (frost) {
        let s = addDays(frost.date, -1);
        while (s >= today && problem(t, s)) s = addDays(s, -1);
        if (s >= today && s < t.date) {
          t.moved = { dir: 'early', icon: '❄️', msg: `${when(frost.date)} 서리(${Math.round(frost.min)}℃) 예보! ${label}를 ${fmt(s)}로 앞당겼어요. 얼기 전에 거둬요!` };
          t.date = s;
          continue;
        }
      }
    }

    const p = problem(t, t.date);
    if (!p) continue;
    let target = null, dir = 'later';
    // 비 오는 당일이 문제면 하루 앞당기기 먼저 (비료는 큰비가 뒤에 오면 앞당겨도 소용없어요)
    const prev = addDays(t.date, -1);
    if (p.why === 'rain' && ['harvest', 'spray', 'fert'].includes(t.kind) && prev >= today && p.d.date === t.date && !problem(t, prev)) {
      target = prev; dir = 'early';
    } else {
      for (let i = 1; i <= 7; i++) {
        const s = addDays(t.date, i);
        if (!inForecast(t.fieldId, s)) break;
        if (!problem(t, s)) { target = s; break; }
      }
    }
    const mm = Math.round(p.d.rain), w = Math.round(p.d.wind);
    if (!target) {
      t.moved = { dir: 'watch', icon: '👀', msg: `${when(t.date)} 날씨가 안 좋아요(${p.why === 'wind' ? `바람 ${w}m/s` : `비 ${mm}mm`}). ${label}는 날씨를 보며 정해요.` };
      continue;
    }
    const MSG = {
      spray: {
        rain: `☔ ${when(p.d.date)} 비 예보! ${label}를 ${fmt(target)}로 ${dir === 'early' ? '당겼어요' : '미뤘어요'}. 약이 빗물에 씻겨 가면 아깝잖아요~`,
        wind: `🌬️ ${when(t.date)} 바람 ${w}m/s! 약이 옆 밭으로 날아가요. ${label}는 ${fmt(target)}로 옮겼어요.`,
      },
      fert: {
        heavy: `🌧️ ${when(p.d.date)} 큰비 ${mm}mm! 비료가 쓸려 내려가지 않게 ${label}를 ${fmt(target)}로 미뤘어요.`,
        rain: `☔ 비 오는 날 비료는 힘들어요. ${label}를 ${fmt(target)}로 ${dir === 'early' ? '하루 당겼어요. 다음 날 비가 비료를 쏙 녹여줘요!' : '옮겼어요.'}`,
      },
      harvest: {
        rain: dir === 'early' ? `🌾 ${when(t.date)} 비 소식! ${label}를 ${fmt(target)}로 앞당겼어요. 젖기 전에 거둬요!` : `🌾 비 때문에 ${label}를 ${fmt(target)}로 미뤘어요.`,
        damp: `🌾 전날 비로 벼가 젖어 있어요. 하루 말린 뒤 ${fmt(target)}에 베요.`,
      },
    };
    t.moved = { dir, icon: { rain: '☔', heavy: '🌧️', wind: '🌬️', damp: '🌾' }[p.why],
      msg: MSG[t.kind]?.[p.why] || `☔ ${when(t.date)} 날씨 때문에 ${label}를 ${fmt(target)}로 ${dir === 'early' ? '당겼어요' : '미뤘어요'}.` };
    t.date = target;
  }

  // 날씨 경고 + 보호 작업 자동 추가
  const alerts = [];
  const seen = new Set();
  for (const f of fields) {
    const sensitive = crops.some((c) => c.fieldId === f.id && FROST_WEAK.includes(c.type));
    for (const d of (wx[f.id]?.daily || []).slice(0, 3)) {
      const add = (type, level, icon, title, text, task) => {
        const k = `${d.date}:${type}:${f.lat},${f.lon}`;
        if (!seen.has(k)) { seen.add(k); alerts.push({ id: k, date: d.date, type, level, icon, title, text, fields: [f.name] }); }
        else alerts.find((a) => a.id === k)?.fields.push(f.name);
        if (task) {
          const s = d.date === today ? today : addDays(d.date, -1);
          tasks.push({ id: `${f.id}:${type}:${d.date}`, fieldId: f.id, kind: 'protect', title: task, date: s, origDate: s, area: f.pyeong, cropName: '', auto: true, done: !!done[`${f.id}:${type}:${d.date}`] });
        }
      };
      if (heavy(d)) add('heavy', 'danger', '☔', `${when(d.date)} 큰비 ${Math.round(d.rain)}mm`, '배수로를 미리 뚫어 두세요. 비료·약은 비 그친 뒤에!', '배수로·물꼬 정리');
      else if (d.pop >= 60 || d.rain >= 5) add('rain', 'warn', '🌧️', `${when(d.date)} 비 ${d.pop}%`, '비 오기 전에 할 일을 먼저 해요.');
      if (d.max >= 33) add('heat', 'danger', '🥵', `${when(d.date)} 폭염 ${Math.round(d.max)}℃`, '한낮(11~15시)에는 쉬고, 물 자주 드세요!');
      if (d.min <= 2) add('frost', 'danger', '❄️', `${when(d.date)} 서리 ${Math.round(d.min)}℃`, '저녁에 보온 덮개를 덮어 주세요.', sensitive ? '보온 덮개·부직포 덮기' : null);
      if (d.wind >= 9) add('wind', 'warn', '🌬️', `${when(d.date)} 강풍 ${Math.round(d.wind)}m/s`, '지주와 비닐하우스를 단단히 묶어요.', '지주·하우스 점검');
    }
  }

  // 4) 하루 일 나누기: 점수 높은 일부터, 하루 일할 시간을 넘으면 다음 날로 ──
  for (const t of tasks) {
    const k = KINDS[t.kind] || KINDS.care;
    const cap = { water: 60, rental: 10, protect: 60 }[t.kind] || 240;
    t.minutes = t.minutes || Math.round(Math.min(cap, Math.max(10, k.min * Math.max(0.5, (t.area || 100) / 100))));
  }
  const score = (t) => {
    const k = KINDS[t.kind] || KINDS.care;
    let s = k.weight + Math.min(15, (t.area || 0) / 200);
    if (t.moved?.dir === 'late') s += 20;           // 밀린 일
    if (t.user) s += 10;                              // 내가 직접 넣은 일
    if (t.auto) s += 30;                              // 날씨 대비 보호 작업
    if (problem(t, addDays(t.date, 1))) s += 25;      // 내일은 날씨 때문에 못 하는 일
    return Math.round(s);
  };
  for (let i = 0; i <= 13; i++) {
    const s = addDays(today, i);
    const list = tasks.filter((t) => t.date === s && !t.done);
    list.forEach((t) => (t.score = score(t)));
    list.sort((a, b) => b.score - a.score);
    let used = 0;
    for (const t of list) {
      used += t.minutes;
      if (used > capacityMin && !['harvest', 'protect'].includes(t.kind) && !t.user && t.score < 60) {
        let n = addDays(s, 1);
        while (problem(t, n) && diffDays(n, s) < 5) n = addDays(n, 1);
        t.moved = { dir: 'later', icon: '📋', msg: `${when(s)} 일이 몰려서 ${fieldName(t)} ${t.cropName} ${t.title}는 ${fmt(n)}로 넘겼어요.` };
        t.date = n;
        used -= t.minutes;
      }
    }
  }

  // 5) 시간대 배치 (시간별 예보로 비·더위·바람 피하기) ─────────
  for (const t of tasks) t.block = t.block || pickBlock(t, wx[t.fieldId]?.hourly);

  // 날짜별로 묶기 (시간대 → 필지 순서라 같은 밭 일을 몰아서 해요)
  const order = Object.fromEntries(BLOCKS.map((b, i) => [b.id, i]));
  const byDate = {};
  for (const t of tasks) (byDate[t.date] ??= []).push(t);
  for (const list of Object.values(byDate)) list.sort((a, b) => (a.done - b.done) || (order[a.block] - order[b.block]) || `${a.fieldId}`.localeCompare(`${b.fieldId}`) || (b.score || 0) - (a.score || 0));

  return { tasks, byDate, alerts, notes, today };
}

// 시간대의 날씨 요약
export function blockWeather(hourly, date, b) {
  const hs = (hourly || []).filter((h) => h.date === date && h.hour >= b.from && h.hour < b.to);
  if (!hs.length) return null;
  return {
    pop: Math.max(...hs.map((h) => h.pop)), rain: hs.reduce((s, h) => s + h.rain, 0),
    temp: Math.max(...hs.map((h) => h.temp)), wind: Math.max(...hs.map((h) => h.wind)),
  };
}

function pickBlock(t, hourly) {
  const prefs = (KINDS[t.kind] || KINDS.care).blocks;
  const good = (id) => {
    const w = blockWeather(hourly, t.date, BLOCKS.find((b) => b.id === id));
    if (!w) return true;
    if (w.pop >= 50 || w.rain >= 0.5) return false;
    if (w.temp >= 31 && t.kind !== 'water') return false;
    if (t.kind === 'spray' && w.wind >= 4) return false;
    return true;
  };
  return prefs.find(good) || prefs[0];
}
