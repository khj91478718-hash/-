// 📅 달력: 한 달 보기(날씨·기록 아이콘·할 일 수) + 하루 보기
// 하루 보기는 Timeblocks 처럼 ① 위에 AI 시간대 계획 고정 ② 아래에 체크 목록
import { KINDS, ACTS } from '../data.js';
import { ACT_ICON, ICON } from '../art.js';
import { describe } from '../weather.js';
import { db, uid } from '../db.js';
import { $$, esc, on, openSheet, closeSheet, toast, app, sure } from '../ui.js';
import { state, plan, tasksOn, mainField, inFilter, loadData } from '../store.js';
import { BLOCKS, blockWeather, todayIso, fmt, toDate, iso, addDays } from '../planner.js';
import { taskRow, kindIcon, fieldName } from './common.js';

export function calView() {
  const [y, m] = state.calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const t = todayIso();
  const f = mainField();
  const daily = state.wx[f?.id]?.daily || [];
  const p = plan();

  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push('<span class="cell blank"></span>');
  for (let d = 1; d <= days; d++) {
    const s = iso(new Date(y, m - 1, d));
    const w = daily.find((x) => x.date === s);
    const tasks = (p.byDate[s] || []).filter((x) => inFilter(x.fieldId));
    const left = tasks.filter((x) => !x.done).length;
    const logs = state.logs.filter((l) => l.date === s && inFilter(l.fieldId));
    const acts = [...new Set(logs.flatMap((l) => l.acts || []))].slice(0, 3);
    const alert = p.alerts.find((a) => a.date === s && (state.filter === 'all' || a.fields.includes(f?.name)));
    cells.push(`<button class="cell ${s === t ? 'today' : ''} ${s === state.calDay ? 'sel' : ''} ${alert ? 'al-' + alert.level : ''} ${s < t ? 'past' : ''}" data-act="cal-pick" data-date="${s}" aria-label="${fmt(s)} 할 일 ${left}개">
      <span class="n">${d}</span>${w ? `<span class="wx">${describe(w.code).icon}</span>` : ''}
      <span class="acts">${acts.map((a) => `<i>${ACT_ICON[a] || ACT_ICON.look}</i>`).join('')}</span>
      ${left ? `<span class="cnt">${left}</span>` : ''}</button>`);
  }

  return `
  <section class="month">
    <div class="mhead"><button class="nav" data-act="cal-move" data-d="-1" aria-label="이전 달">‹</button>
      <h2>${y}년 ${m}월</h2><button class="nav" data-act="cal-move" data-d="1" aria-label="다음 달">›</button>
      <button class="btn sm ghost" data-act="cal-today">오늘</button></div>
    <div class="wdays">${[...'일월화수목금토'].map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="grid">${cells.join('')}</div>
    <p class="small legend-row">숫자 = 남은 할 일 · 아이콘 = 그날 한 일(일기) · 빨간 테두리 = 날씨 경고</p>
  </section>
  ${dayView(state.calDay)}`;
}

// ── 하루 보기 ─────────────────────────────────────────────
function dayView(s) {
  const f = mainField();
  const w = state.wx[f?.id]?.daily?.find((x) => x.date === s);
  const hourly = state.wx[f?.id]?.hourly;
  const tasks = tasksOn(s);
  const hot = w && w.max >= 31;
  const logs = state.logs.filter((l) => l.date === s && inFilter(l.fieldId));

  const strip = BLOCKS.map((b) => {
    const bw = blockWeather(hourly, s, b);
    const list = tasks.filter((x) => x.block === b.id && !x.done);
    const rest = hot && b.id === 'noon';
    return `<a class="tb ${rest ? 'rest' : ''} ${list.length ? 'has' : ''}" href="#blk-${b.id}">
      <b>${b.name}</b><small>${b.from}~${b.to}시</small>
      ${bw ? `<span class="tbw">${Math.round(bw.temp)}° ${bw.pop >= 40 ? `☔${bw.pop}%` : ''}</span>` : ''}
      <span class="tbi">${rest ? '🥵 쉬기' : list.slice(0, 3).map((x) => `<i>${kindIcon(x.kind)}</i>`).join('') || '<em>·</em>'}</span></a>`;
  }).join('');

  const groups = BLOCKS.map((b) => {
    const list = tasks.filter((x) => x.block === b.id);
    if (!list.length) return '';
    return `<h3 class="blk" id="blk-${b.id}">${b.name} <small>${b.from}~${b.to}시</small></h3>
      <ul class="tasks">${list.map((x) => taskRow(x) + (x.user ? `<button class="link del-task" data-act="del-task" data-id="${esc(x.id)}">지우기</button>` : '')).join('')}</ul>`;
  }).join('');

  return `
  <section class="day-view" id="day">
    <div class="day-head"><div><span class="label">${s === todayIso() ? '오늘' : ''}</span><h2>${fmt(s)}</h2>
      ${w ? `<p class="small">${describe(w.code).icon} ${describe(w.code).text} · ${Math.round(w.min)}~${Math.round(w.max)}℃ · 비 ${w.pop}% · 바람 ${Math.round(w.wind)}m/s</p>` : '<p class="small">예보는 14일 앞까지만 보여요</p>'}</div></div>
    <div class="timeblocks" aria-label="AI가 짠 시간대 계획">${strip}</div>
    <div class="checklist">
      ${groups || `<div class="card muted">${s < todayIso() ? '이날 일정이 없어요.' : '할 일이 없어요. 쉬어 가는 날! 🍵'}</div>`}
      <div class="row" style="margin-top:12px"><button class="btn" data-act="add-task" data-date="${s}">+ 할 일 추가</button>
        <button class="btn ghost" data-act="log-acts" data-date="${s}">📒 이날 기록</button></div>
    </div>
    ${logs.length ? `<h3 class="blk">이날 한 일</h3><ul class="loglist">${logs.map((l) => `<li><span class="li-icons">${(l.acts || []).map((a) => `<i>${ACT_ICON[a] || ACT_ICON.look}</i>`).join('')}</span>
      <span><b>${esc(fieldName(l.fieldId))}</b> ${esc((l.acts || []).map((a) => ACTS.find((x) => x.id === a)?.name).filter(Boolean).join(', '))}${l.memo ? ` — ${esc(l.memo)}` : ''}</span></li>`).join('')}</ul>` : ''}
  </section>`;
}

on('cal-pick', (el) => { state.calDay = el.dataset.date; app.render(); document.getElementById('day')?.scrollIntoView({ behavior: 'smooth' }); });
on('cal-move', (el) => {
  const [y, m] = state.calMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + +el.dataset.d, 1);
  state.calMonth = iso(d).slice(0, 7); app.render();
});
on('cal-today', () => { state.calDay = todayIso(); state.calMonth = state.calDay.slice(0, 7); app.render(); });
on('go-day', (el) => { state.calDay = el.dataset.date; state.calMonth = el.dataset.date.slice(0, 7); app.go('cal'); setTimeout(() => document.getElementById('day')?.scrollIntoView(), 50); });
on('del-task', async (el) => { if (!sure(el, '지울까요?')) return; await db.del('tasks', el.dataset.id); await loadData(); app.render(); });

// ── 할 일 직접 추가 (큰 버튼으로 고르기) ─────────────────────────
const ADD_KINDS = ['water', 'fert', 'spray', 'weed', 'harvest', 'plant', 'mulch', 'care'];
on('add-task', (el) => {
  const draft = { date: el.dataset.date || todayIso(), kind: 'water', fieldId: state.filter !== 'all' ? state.filter : state.fields[0]?.id, block: '' };
  openSheet(`<h2>할 일 추가 · ${fmt(draft.date)}</h2>
    <div class="field"><span>무슨 일?</span><div class="act-grid">${ADD_KINDS.map((k) => `<button type="button" class="act-btn" data-k="${k}" aria-pressed="${k === draft.kind}"><i>${kindIcon(k)}</i><b>${KINDS[k].name}</b></button>`).join('')}</div></div>
    <div class="field"><span>어느 농지?</span><div class="chips">${state.fields.map((f) => `<button type="button" class="chip" data-f="${f.id}" aria-pressed="${f.id === draft.fieldId}">${esc(f.name)}</button>`).join('')}</div></div>
    <div class="field"><span>언제?</span><div class="chips"><button type="button" class="chip" data-b="" aria-pressed="true">AI가 정해줘</button>${BLOCKS.map((b) => `<button type="button" class="chip" data-b="${b.id}" aria-pressed="false">${b.name}</button>`).join('')}</div></div>
    <label class="field"><span>메모 (선택)</span><div class="with-mic"><input id="at-title" placeholder="예) 윗밭 배수로 보기"><button type="button" class="mic" data-mic="at-title" aria-label="말로 입력">${ICON.mic}</button></div></label>
    <button class="btn full" id="at-save">추가하기</button>`, (s) => {
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const pick = (attr, key) => { draft[key] = b.dataset[attr]; $$(`[data-${attr}]`, s).forEach((x) => x.setAttribute('aria-pressed', x === b)); };
      if (b.dataset.k) pick('k', 'kind');
      if (b.dataset.f) pick('f', 'fieldId');
      if (b.dataset.b != null && b.classList.contains('chip')) pick('b', 'block');
      if (b.id === 'at-save') {
        const title = s.querySelector('#at-title').value.trim() || KINDS[draft.kind].name;
        await db.put('tasks', { id: 'u:' + uid(), date: draft.date, kind: draft.kind, fieldId: draft.fieldId, block: draft.block || undefined, title });
        await loadData(); closeSheet(); app.render(); toast('할 일을 넣었어요');
      }
    });
  });
});

export { addDays, toDate };
