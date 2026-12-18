// 화면을 그리고 버튼을 처리하는 메인 파일
import { CROPS, PRODUCTS, CITIES } from './data.js';
import { db, settings, uid, shrinkPhoto } from './db.js';
import { getWeather, locate, describe } from './weather.js';
import * as ai from './assistant.js';
import { ICON, TODO, growth, SCARECROW } from './art.js';

// ── 앱 상태 ────────────────────────────────────────────
const state = {
  tab: 'home',
  farm: settings.get('farm', null), // { name, pyeong, place:{name,lat,lon} }
  crops: [],        // 내 작물
  diary: [],        // 성장 일기
  posts: [],        // 피드 게시글
  weather: null,    // 7일 예보
  weatherError: false,
  planDay: 0,       // 일정 탭에서 고른 날
  diaryCrop: null,  // 일기 탭에서 보고 있는 작물 id
  chat: [],         // 비서와 대화
  calc: null,       // 계산기 입력값
};

const $ = (s) => document.querySelector(s);
const view = $('#view');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
const cropName = (c) => c.nick || CROPS[c.type].name;
const weekday = (iso) => '일월화수목금토'[ai.parseDate(iso).getDay()];

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2200);
}

// ── 시트(아래에서 올라오는 창) ───────────────────────────
function openSheet(html, onMount) {
  $('#sheet').innerHTML = html;
  $('#sheet-bg').hidden = false;
  onMount?.($('#sheet'));
}
function closeSheet() { $('#sheet-bg').hidden = true; $('#sheet').innerHTML = ''; }
$('#sheet-bg').addEventListener('click', (e) => { if (e.target.id === 'sheet-bg' || e.target.dataset.close != null) closeSheet(); });

// ── 탭 이동 ─────────────────────────────────────────────
// 하단 탭과 설정 버튼에 손그림 아이콘 넣기
document.querySelectorAll('#tabs button').forEach((b) => (b.querySelector('span').innerHTML = ICON[b.dataset.tab]));
$('#btn-settings').innerHTML = ICON.settings;

// 성장 링: 벼가 자라서 고개를 숙이는 그림 + 작물 배지
const ring = (c, p, cls = '') => `<div class="ring ${cls}" style="--p:${p.progress}"><span>${growth(p.stage.level)}</span><em>${CROPS[c.type].icon}</em></div>`;

const TITLES = { home: '농사 비서', calc: '비료·토양 계산', plan: '날씨 농사 일정', diary: '성장 일기', feed: '작물 피드' };
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  state.tab = b.dataset.tab;
  if (state.tab === 'diary') state.diaryCrop = null;
  render();
  scrollTo(0, 0);
});
$('#btn-settings').addEventListener('click', openSettings);

function render() {
  const started = !!state.farm;
  $('#tabs').hidden = !started;
  $('#btn-settings').hidden = !started;
  if (!started) { $('#title').textContent = ''; view.innerHTML = welcomeView(); return; }
  $('#title').textContent = TITLES[state.tab];
  document.querySelectorAll('#tabs button').forEach((b) => b.removeAttribute('aria-current'));
  document.querySelector(`#tabs [data-tab="${state.tab}"]`).setAttribute('aria-current', 'page');
  view.innerHTML = ({ home: homeView, calc: calcView, plan: planView, diary: diaryView, feed: feedView })[state.tab]();
  if (state.tab === 'home') { const c = $('.chat'); if (c) c.scrollTop = c.scrollHeight; }
}

// 화면 속 버튼은 data-act 로 구분해서 한 곳에서 처리해요
view.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el, e);
});

// ════════════════════════════════════════════════════════
// 0. 시작하기 (평수·작물만 입력하면 시작)
// ════════════════════════════════════════════════════════
function welcomeView() {
  const chips = Object.entries(CROPS).map(([k, c]) => `<button type="button" class="chip" data-act="pick-crop" data-k="${k}" aria-pressed="${k === 'rice'}">${c.icon} ${c.name}</button>`).join('');
  const cities = CITIES.map((c, i) => `<option value="${i}">${c.name}</option>`).join('');
  return `
  <div class="welcome"><img src="img/welcome.jpg" alt="황금 들판에서 벼를 베는 농부"><div class="welcome-text"><h2>나만의 농사 비서</h2><p>평수와 작물만 알려주면 바로 시작해요</p></div></div>
  <form class="card lift" id="start-form">
    <label class="field"><span>이름(별명)</span><input id="w-name" maxlength="12" placeholder="예) 감자왕" required></label>
    <label class="field"><span>밭 크기 (평)</span><input id="w-pyeong" type="number" inputmode="decimal" min="1" step="0.5" value="10" required></label>
    <div class="field"><span>무엇을 키우나요?</span><div class="chips" id="w-crops">${chips}</div></div>
    <label class="field"><span>심은 날 (안 심었으면 오늘)</span><input id="w-date" type="date" value="${ai.isoDate(new Date())}" required></label>
    <label class="field"><span>지역 (날씨용)</span><select id="w-city">${cities}</select></label>
    <button class="btn full">시작하기 🌱</button>
  </form>`;
}

// ════════════════════════════════════════════════════════
// 1. 홈: 오늘 할 일 + 내 작물 + 비서에게 물어보기
// ════════════════════════════════════════════════════════
function homeView() {
  const w = state.weather?.[0];
  const d = w && describe(w.code);
  const sched = ai.buildSchedule(state.weather, state.crops);
  const todayIso = ai.isoDate(new Date());
  const done = settings.get('done', {});
  const todos = sched[todayIso] || [];
  
  const weatherLine = w ? `${d.text} · ${Math.round(w.min)}~${Math.round(w.max)}℃ · 비 ${w.pop}%`
    : state.weatherError ? '날씨를 불러오지 못했어요 (인터넷 확인)' : '날씨를 불러오는 중…';

  const cropCards = state.crops.map((c) => {
    const p = ai.predictHarvest(c, state.weather);
    return `<button class="crop" data-act="open-crop" data-id="${c.id}">
      ${ring(c, p)}
      <b>${esc(cropName(c))}</b><span class="small">${p.age}일째 · ${p.stage.name}</span>
      <span class="dday">${p.dday > 0 ? 'D-' + p.dday : '수확 가능'}</span></button>`;
  }).join('') || `<button class="crop" data-act="add-crop"><div class="ring"><span>${growth(1)}</span></div><b>+ 작물 추가</b></button>`;

  return `
  <section class="hero">
    <h2>${esc(state.farm.name)}님,<br>풍성한 하루 보내요</h2>
    <p>${d ? d.icon + ' ' : ''}${esc(state.farm.place.name)} · ${weatherLine}</p>
  </section>

  <section>
    <div class="sec-title"><h2>오늘 할 일</h2><button class="link" data-act="go" data-tab="plan">일주일 보기</button></div>
    ${todos.length ? `<ul class="todo">${todos.map((t) => {
      const key = todayIso + t.text;
      return `<li class="${t.type} ${done[key] ? 'done' : ''}" data-act="toggle-done" data-key="${esc(key)}"><i>${TODO[t.type]}</i><span>${esc(t.text)}</span></li>`;
    }).join('')}</ul>` : '<div class="card muted">오늘은 특별한 일이 없어요. 작물에게 인사 한 번 해주세요 🙂</div>'}
  </section>

  <section>
    <div class="sec-title"><h2>내 작물</h2><button class="link" data-act="add-crop">+ 추가</button></div>
    <div class="crops">${cropCards}</div>
  </section>

  <section>
    <div class="sec-title"><h2>비서에게 물어보기</h2></div>
    <div class="chat">${(state.chat.length ? state.chat : [{ me: false, text: `무엇이든 물어보세요! 저는 ${esc(state.farm.name)}님의 농사 비서예요 🌾` }])
      .map((m) => `<div class="bubble ${m.me ? 'me' : 'bot'}">${esc(m.text)}</div>`).join('')}</div>
    <div class="quick">${['오늘 물 줘도 돼?', '비료 얼마나 필요해?', '언제 수확해?', '잎이 노랗게 변했어'].map((q) => `<button data-act="ask" data-q="${q}">${q}</button>`).join('')}</div>
    <form class="row" id="ask-form"><input id="ask-input" placeholder="예) 고추 언제 수확해?" autocomplete="off"><button class="btn" style="flex:none">보내기</button></form>
  </section>`;
}

// ════════════════════════════════════════════════════════
// 2. 계산: 평수별 비료·토양량 + 견적서
// ════════════════════════════════════════════════════════
function calcView() {
  const c = state.calc ??= { cropKey: state.crops[0]?.type || 'pepper', pyeong: state.farm.pyeong, soilDepthCm: 0, prices: settings.get('prices', {}) };
  const r = ai.calcFertilizer(c);
  const opts = Object.entries(CROPS).map(([k, v]) => `<option value="${k}" ${k === c.cropKey ? 'selected' : ''}>${v.icon} ${v.name}</option>`).join('');
  const priceInputs = Object.entries(PRODUCTS).map(([k, p]) => `<label class="field"><span>${p.name} 1포대(${p.bag}${k === 'soil' ? 'L' : 'kg'}) 가격</span><input type="number" inputmode="numeric" data-price="${k}" value="${c.prices[k] ?? p.price}"></label>`).join('');

  return `
  <section class="card">
    <div class="row">
      <label class="field"><span>작물</span><select id="c-crop">${opts}</select></label>
      <label class="field"><span>평수</span><input id="c-pyeong" type="number" inputmode="decimal" min="1" step="0.5" value="${c.pyeong}"></label>
    </div>
    <label class="field"><span>새 흙 채우기 (텃밭 상자·두둑)</span>
      <select id="c-soil">${[0, 10, 20, 30, 40].map((v) => `<option value="${v}" ${v === c.soilDepthCm ? 'selected' : ''}>${v ? v + 'cm 높이로 채우기' : '안 채워요'}</option>`).join('')}</select></label>
    <p class="small">${c.pyeong}평 = ${r.m2.toFixed(1)}㎡ · ${r.crop.name}의 표준 시비량(10a 기준)을 평수에 맞춰 계산해요.</p>
  </section>

  <section class="card quote-card">
    <div class="wheat-strip" role="img" aria-label="고개 숙인 벼 이삭"></div>
    <div class="sec-title"><h2>견적서</h2><span class="muted">${r.crop.icon} ${r.crop.name} ${c.pyeong}평</span></div>
    <table class="quote">
      <thead><tr><th>품목</th><th>필요량</th><th>금액</th></tr></thead>
      <tbody>${r.items.map((x) => `<tr><td><b>${x.name}</b><span class="why">${x.why}</span></td>
        <td>${x.isL ? Math.round(x.kg) + 'L' : x.kg < 1 ? Math.round(x.kg * 1000) + 'g' : x.kg.toFixed(1) + 'kg'}<span class="why">${x.bags}포대</span></td>
        <td>${won(x.cost)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="2">합계</td><td class="total">${won(r.total)}</td></tr></tfoot>
    </table>
    <p class="small">💡 ${r.split}</p>
    <button class="btn full" data-act="copy-quote">견적서 복사하기</button>
  </section>

  <details class="card"><summary><b>가격 바꾸기</b> <span class="small">(예시 가격이에요. 동네 농약사 가격으로 고쳐 주세요)</span></summary><div style="margin-top:12px">${priceInputs}</div></details>
  <p class="small" style="margin-top:12px">※ 비료량은 농촌진흥청 표준시비량을 참고한 근사치예요. 흙 상태(토양검정)에 따라 달라질 수 있어요.</p>`;
}

// ════════════════════════════════════════════════════════
// 3. 일정: 7일 날씨 + 날짜별 농사 일정
// ════════════════════════════════════════════════════════
function planView() {
  const w = state.weather;
  const head = `<div class="banner" style="background-image:url(img/field.jpg)">
    <span class="pill">📍 ${esc(state.farm.place.name)} 7일 예보</span><button class="pill btnpill" data-act="settings">지역 바꾸기</button></div>`;
  if (!w) return head + `<div class="card empty"><div class="big">${state.weatherError ? '📡' : '⏳'}</div>${state.weatherError ? '날씨를 불러오지 못했어요.<br><button class="btn sm" data-act="reload-weather" style="margin-top:10px">다시 시도</button>' : '날씨를 불러오는 중…'}</div>`;

  const sched = ai.buildSchedule(w, state.crops);
  const sel = w[state.planDay];
  const items = sched[sel.date] || [];
    const d = describe(sel.code);

  return head + `
  <section class="week">${w.map((x, i) => `<button class="day" data-act="pick-day" data-i="${i}" aria-pressed="${i === state.planDay}">
    <span>${i === 0 ? '오늘' : weekday(x.date)}</span><span class="ic">${describe(x.code).icon}</span>
    <span class="t">${Math.round(x.max)}°</span><span class="small">${Math.round(x.min)}°</span><span class="pop">${x.pop}%</span>
    ${sched[x.date] ? '<span class="dot"></span>' : ''}</button>`).join('')}</section>

  <section class="card" style="margin-top:12px">
    <div class="label">${ai.fmtDate(ai.parseDate(sel.date))} (${weekday(sel.date)})</div>
    <h2 style="font-size:20px;margin:4px 0 8px">${d.icon} ${d.text}, ${Math.round(sel.min)}~${Math.round(sel.max)}℃</h2>
    <p class="small" style="margin:0">비 올 확률 ${sel.pop}% · 강수량 ${sel.rain}mm · 바람 ${Math.round(sel.wind)}m/s</p>
  </section>

  <section>
    <div class="sec-title"><h2>이날 할 일</h2></div>
    ${items.length ? `<ul class="todo">${items.map((t) => `<li class="${t.type}"><i>${TODO[t.type]}</i><span>${esc(t.text)}</span></li>`).join('')}</ul>`
      : '<div class="card muted">특별한 일정이 없어요. 평소처럼 돌봐 주세요.</div>'}
  </section>
  <p class="small legend"><i>${TODO.warn}</i>주의 <i>${TODO.good}</i>작업하기 좋은 날 <i>${TODO.task}</i>작물별 할 일 · 날씨: Open-Meteo</p>`;
}

// ════════════════════════════════════════════════════════
// 4. 일기: 작물이 자라는 기록 + 수확 예측
// ════════════════════════════════════════════════════════
function diaryView() {
  if (state.diaryCrop) return cropDetailView();
  if (!state.crops.length) return `<div class="card empty">${SCARECROW}<p>허수아비가 심심해해요. 작물을 심어볼까요?</p><button class="btn" data-act="add-crop">작물 추가하기</button></div>`;
  return `<div class="banner tall" style="background-image:url(img/harvest.jpg)"><span class="pill">올해의 농사 일기 · ${state.crops.length}작물</span></div>
  <section>${state.crops.map((c) => {
    const p = ai.predictHarvest(c, state.weather);
    const n = state.diary.filter((e) => e.cropId === c.id).length;
    return `<div class="card"><button class="mycrop" data-act="open-crop" data-id="${c.id}">
      ${ring(c, p, 'sm')}
      <div><b>${esc(cropName(c))}</b> <span class="tag">${CROPS[c.type].name}</span>
        <div class="small">${p.age}일째 · 기록 ${n}개</div><div class="bar"><i style="width:${p.progress * 100}%"></i></div></div>
      <span class="label">${p.dday > 0 ? 'D-' + p.dday : '수확!'}</span></button></div>`;
  }).join('')}</section>
  <button class="btn ghost full" data-act="add-crop">+ 작물 추가</button>`;
}

function cropDetailView() {
  const c = state.crops.find((x) => x.id === state.diaryCrop);
  if (!c) { state.diaryCrop = null; return diaryView(); }
  const crop = CROPS[c.type];
  const p = ai.predictHarvest(c, state.weather);
  const entries = state.diary.filter((e) => e.cropId === c.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  return `
  <button class="link" data-act="back-diary">← 작물 목록</button>
  <section class="card" style="text-align:center;display:grid;justify-items:center;gap:6px">
    ${ring(c, p, 'lg')}
    <h2 style="font-size:24px">${esc(cropName(c))}</h2>
    <div class="muted">${crop.icon} ${crop.name} · ${ai.fmtDate(ai.parseDate(c.planted))} 심음 · ${p.age}일째 · ${p.stage.name}</div>
  </section>
  <section class="card">
    <div class="label">수확 예측</div>
    <h2 style="font-size:22px;margin:4px 0">${ai.fmtDate(p.from)} ~ ${ai.fmtDate(p.to)} <span class="total">${p.dday > 0 ? 'D-' + p.dday : '지금 가능!'}</span></h2>
    <p class="small" style="margin:0">${esc(p.note)}</p>
    <p style="margin:10px 0 0;font-size:15px">💡 ${crop.tip}</p>
  </section>
  <section>
    <div class="sec-title"><h2>성장 기록</h2><button class="btn sm" data-act="add-entry" data-id="${c.id}">+ 기록 남기기</button></div>
    <div class="timeline">${entries.map((e) => `<article class="entry">
      ${e.photo ? `<img src="${e.photo}" alt="${esc(cropName(c))} 사진">` : ''}
      <div class="body"><div class="meta"><span>${ai.fmtDate(ai.parseDate(e.date))} · ${ai.daysSince(c.planted) - ai.daysSince(e.date)}일째</span>
      <button class="link" data-act="del-entry" data-id="${e.id}" style="padding:0">삭제</button></div>
      ${e.height ? `<b>키 ${esc(e.height)}cm</b> ` : ''}<span>${esc(e.memo)}</span></div></article>`).join('')
      || '<div class="card empty">첫 기록을 남겨보세요! 사진을 찍어두면 자라는 모습을 비교할 수 있어요 📸</div>'}</div>
  </section>
  <button class="btn ghost full" data-act="del-crop" data-id="${c.id}" style="margin-top:8px">이 작물 삭제</button>`;
}

// ════════════════════════════════════════════════════════
// 5. 피드: 인스타그램처럼 작물 자랑·소통 (지금은 내 폰에만 저장)
// ════════════════════════════════════════════════════════
function feedView() {
  const posts = [...state.posts].sort((a, b) => b.at - a.at);
  return `
  <div class="banner tall" style="background-image:url(img/birds.jpg)"><button class="btn" data-act="new-post">📸 내 작물 자랑하기</button></div>
  ${posts.map((p) => `<article class="post">
    <div class="head"><div class="avatar">${esc(p.author[0])}</div><div><b>${esc(p.author)}</b>${p.crop ? `<span class="tag">${CROPS[p.crop]?.icon} ${CROPS[p.crop]?.name}</span>` : ''}
      <div class="small">${timeAgo(p.at)}</div></div></div>
    ${p.photo ? `<img src="${p.photo}" alt="게시글 사진">` : `<div class="emoji-pic">${CROPS[p.crop] ? growth(3) : SCARECROW}</div>`}
    <div class="acts"><button data-act="like" data-id="${p.id}" class="${p.liked ? 'liked' : ''}">${p.liked ? '❤️' : '🤍'} ${p.likes}</button>
      <button data-act="comment" data-id="${p.id}">💬 ${p.comments.length}</button>
      ${p.mine ? `<button data-act="del-post" data-id="${p.id}" style="margin-left:auto">🗑️</button>` : ''}</div>
    <div class="body" style="padding-top:0"><b>${esc(p.author)}</b> ${esc(p.text)}</div>
    ${p.comments.length ? `<div class="comments">${p.comments.map((m) => `<div><b>${esc(m.author)}</b> ${esc(m.text)}</div>`).join('')}</div>` : ''}
  </article>`).join('')}
  <p class="sample">지금은 게시글이 이 폰에만 저장돼요. 처음 보이는 글 몇 개는 예시예요.</p>`;
}

function timeAgo(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / 1440)}일 전`;
}

// ════════════════════════════════════════════════════════
// 버튼 동작 모음
// ════════════════════════════════════════════════════════
const ACTIONS = {
  'pick-crop'(el) { document.querySelectorAll('#w-crops .chip').forEach((c) => c.setAttribute('aria-pressed', c === el)); },
  go(el) { state.tab = el.dataset.tab; render(); scrollTo(0, 0); },
  settings: () => openSettings(),

  'toggle-done'(el) {
    const done = settings.get('done', {});
    if (done[el.dataset.key]) delete done[el.dataset.key]; else done[el.dataset.key] = 1;
    settings.set('done', done);
    el.classList.toggle('done');
  },
  ask(el) { ask(el.dataset.q); },

  'open-crop'(el) { state.tab = 'diary'; state.diaryCrop = el.dataset.id; render(); scrollTo(0, 0); },
  'back-diary'() { state.diaryCrop = null; render(); },
  'add-crop': () => openCropSheet(),
  async 'del-crop'(el) {
    if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = '한 번 더 누르면 삭제돼요 (기록도 함께)'; return; }
    await db.del('crops', el.dataset.id);
    for (const e of state.diary.filter((x) => x.cropId === el.dataset.id)) await db.del('diary', e.id);
    await loadData(); state.diaryCrop = null; render(); toast('삭제했어요');
  },
  'add-entry'(el) { openEntrySheet(el.dataset.id); },
  async 'del-entry'(el) {
    if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = '정말 삭제?'; return; }
    await db.del('diary', el.dataset.id); await loadData(); render();
  },

  'pick-day'(el) { state.planDay = +el.dataset.i; render(); },
  'reload-weather'() { loadWeather(true); },

  async 'copy-quote'() {
    const r = ai.calcFertilizer(state.calc);
    const text = `[${r.crop.name} ${state.calc.pyeong}평 비료 견적서]\n`
      + r.items.map((x) => `- ${x.name}: ${x.isL ? Math.round(x.kg) + 'L' : x.kg.toFixed(1) + 'kg'} (${x.bags}포대) ${won(x.cost)}`).join('\n')
      + `\n합계: ${won(r.total)}\n- 나만의 농사 AI 비서`;
    try { await navigator.clipboard.writeText(text); toast('견적서를 복사했어요'); } catch { toast('복사가 안 되는 환경이에요'); }
  },

  async like(el) {
    const p = state.posts.find((x) => x.id === el.dataset.id);
    p.liked = !p.liked; p.likes += p.liked ? 1 : -1;
    await db.put('posts', p); render();
  },
  comment(el) {
    const p = state.posts.find((x) => x.id === el.dataset.id);
    openSheet(`<h2>댓글</h2>
      ${p.comments.map((m) => `<p style="margin:0 0 8px"><b>${esc(m.author)}</b> ${esc(m.text)}</p>`).join('') || '<p class="muted">첫 댓글을 남겨보세요</p>'}
      <form class="row" id="cm-form" style="margin-top:12px"><input id="cm-text" placeholder="댓글 달기" required autocomplete="off"><button class="btn" style="flex:none">등록</button></form>`,
    (s) => s.querySelector('#cm-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      p.comments.push({ author: state.farm.name, text: s.querySelector('#cm-text').value.trim() });
      await db.put('posts', p); closeSheet(); render();
    }));
  },
  'new-post': () => openPostSheet(),
  async 'del-post'(el) {
    if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = '삭제?'; return; }
    await db.del('posts', el.dataset.id); await loadData(); render();
  },
};

// 입력창(폼) 제출 처리
view.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'start-form') {
    const k = document.querySelector('#w-crops [aria-pressed="true"]')?.dataset.k || 'pepper';
    state.farm = { name: $('#w-name').value.trim() || '농부', pyeong: +$('#w-pyeong').value || 10, place: CITIES[+$('#w-city').value] };
    settings.set('farm', state.farm);
    await db.put('crops', { id: uid(), type: k, nick: '', planted: $('#w-date').value, pyeong: state.farm.pyeong });
    await loadData(); render(); scrollTo(0, 0); loadWeather();
  }
  if (e.target.id === 'ask-form') { const v = $('#ask-input').value.trim(); if (v) ask(v, true); }
});

// 계산기 입력이 바뀌면 바로 다시 계산
view.addEventListener('change', (e) => {
  if (state.tab !== 'calc') return;
  const c = state.calc;
  if (e.target.id === 'c-crop') c.cropKey = e.target.value;
  if (e.target.id === 'c-pyeong') c.pyeong = Math.max(0.5, +e.target.value || 1);
  if (e.target.id === 'c-soil') c.soilDepthCm = +e.target.value;
  if (e.target.dataset.price) { c.prices[e.target.dataset.price] = +e.target.value || 0; settings.set('prices', c.prices); }
  const open = view.querySelector('details')?.open;
  render();
  if (open) view.querySelector('details').open = true;
});

function ask(q, keepTyping) {
  state.chat.push({ me: true, text: q });
  state.chat.push({ me: false, text: ai.answer(q, { myCrops: state.crops, weather: state.weather, farm: state.farm }) });
  render();
  if (keepTyping) $('#ask-input')?.focus({ preventScroll: true });
}

// ── 시트: 작물 추가 ─────────────────────────────────────
function openCropSheet() {
  const chips = Object.entries(CROPS).map(([k, c], i) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${i === 0}">${c.icon} ${c.name}</button>`).join('');
  openSheet(`<h2>작물 추가</h2><form id="crop-form">
    <div class="field"><span>작물</span><div class="chips" id="cf-chips">${chips}</div></div>
    <label class="field"><span>애칭 (선택)</span><input id="cf-nick" maxlength="10" placeholder="예) 빨강이"></label>
    <label class="field"><span>심은 날</span><input id="cf-date" type="date" value="${ai.isoDate(new Date())}" required></label>
    <div class="row"><button type="button" class="btn ghost" data-close>취소</button><button class="btn">추가</button></div></form>`,
  (s) => {
    s.querySelector('#cf-chips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      s.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
    });
    s.querySelector('#crop-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = s.querySelector('.chip[aria-pressed="true"]').dataset.k;
      await db.put('crops', { id: uid(), type, nick: s.querySelector('#cf-nick').value.trim(), planted: s.querySelector('#cf-date').value, pyeong: state.farm.pyeong });
      closeSheet(); await loadData(); render(); toast(`${CROPS[type].icon} ${CROPS[type].name} 추가!`);
    });
  });
}

// ── 시트: 사진 고르기 공통 ──────────────────────────────
function photoPicker(s, onPhoto) {
  const pick = s.querySelector('.photo-pick');
  const input = s.querySelector('input[type=file]');
  pick.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    if (!input.files[0]) return;
    pick.textContent = '사진 줄이는 중…';
    const data = await shrinkPhoto(input.files[0]);
    pick.innerHTML = `<img src="${data}" alt="고른 사진">`;
    onPhoto(data);
  });
}
const photoField = `<div class="field"><span>사진 (선택)</span><div class="photo-pick" role="button" tabindex="0">📷 눌러서 사진 찍기/고르기</div>
  <input type="file" accept="image/*" hidden></div>`;

// ── 시트: 성장 기록 남기기 ───────────────────────────────
function openEntrySheet(cropId) {
  let photo = null;
  openSheet(`<h2>성장 기록</h2><form id="entry-form">${photoField}
    <div class="row"><label class="field"><span>날짜</span><input id="ef-date" type="date" value="${ai.isoDate(new Date())}" required></label>
    <label class="field"><span>키 (cm, 선택)</span><input id="ef-h" type="number" inputmode="decimal" min="0" step="0.5"></label></div>
    <label class="field"><span>메모</span><textarea id="ef-memo" placeholder="예) 첫 꽃이 피었어요!"></textarea></label>
    <label class="row" style="margin-bottom:14px;gap:8px"><input type="checkbox" id="ef-share" style="flex:none;width:22px;min-height:22px"> <span>피드에도 올리기</span></label>
    <div class="row"><button type="button" class="btn ghost" data-close>취소</button><button class="btn">저장</button></div></form>`,
  (s) => {
    photoPicker(s, (d) => (photo = d));
    s.querySelector('#entry-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const memo = s.querySelector('#ef-memo').value.trim();
      await db.put('diary', { id: uid(), cropId, date: s.querySelector('#ef-date').value, height: s.querySelector('#ef-h').value, memo, photo, at: Date.now() });
      if (s.querySelector('#ef-share').checked) {
        const c = state.crops.find((x) => x.id === cropId);
        await db.put('posts', { id: uid(), author: state.farm.name, crop: c.type, text: memo || `${cropName(c)} ${ai.daysSince(c.planted)}일째!`, photo, likes: 0, liked: false, comments: [], mine: true, at: Date.now() });
      }
      closeSheet(); await loadData(); render(); toast('기록했어요 🌱');
    });
  });
}

// ── 시트: 피드 글쓰기 ────────────────────────────────────
function openPostSheet() {
  let photo = null;
  const opts = `<option value="">작물 선택 안 함</option>` + Object.entries(CROPS).map(([k, c]) => `<option value="${k}">${c.icon} ${c.name}</option>`).join('');
  openSheet(`<h2>내 작물 자랑하기</h2><form id="post-form">${photoField}
    <label class="field"><span>작물</span><select id="pf-crop">${opts}</select></label>
    <label class="field"><span>내용</span><textarea id="pf-text" required placeholder="오늘 우리 밭 이야기를 들려주세요"></textarea></label>
    <div class="row"><button type="button" class="btn ghost" data-close>취소</button><button class="btn">올리기</button></div></form>`,
  (s) => {
    photoPicker(s, (d) => (photo = d));
    s.querySelector('#post-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await db.put('posts', { id: uid(), author: state.farm.name, crop: s.querySelector('#pf-crop').value, text: s.querySelector('#pf-text').value.trim(), photo, likes: 0, liked: false, comments: [], mine: true, at: Date.now() });
      closeSheet(); await loadData(); render(); toast('올렸어요!');
    });
  });
}

// ── 시트: 설정 ───────────────────────────────────────────
function openSettings() {
  const f = state.farm;
  const cities = CITIES.map((c, i) => `<option value="${i}" ${c.name === f.place.name ? 'selected' : ''}>${c.name}</option>`).join('');
  openSheet(`<h2>설정</h2><form id="set-form">
    <label class="field"><span>이름(별명)</span><input id="sf-name" maxlength="12" value="${esc(f.name)}"></label>
    <label class="field"><span>밭 크기 (평)</span><input id="sf-pyeong" type="number" inputmode="decimal" min="1" step="0.5" value="${f.pyeong}"></label>
    <label class="field"><span>지역</span><select id="sf-city">${f.place.name === '내 위치' ? '<option value="me" selected>내 위치</option>' : ''}${cities}</select></label>
    <button type="button" class="btn ghost full" id="sf-locate" style="margin-bottom:14px">📍 지금 내 위치로 설정</button>
    <div class="row"><button type="button" class="btn ghost" data-close>닫기</button><button class="btn">저장</button></div>
    <button type="button" class="link" id="sf-reset" style="margin-top:18px">모든 데이터 지우기</button></form>`,
  (s) => {
    let place = f.place;
    s.querySelector('#sf-city').addEventListener('change', (e) => { if (e.target.value !== 'me') place = CITIES[+e.target.value]; });
    s.querySelector('#sf-locate').addEventListener('click', async (e) => {
      e.target.textContent = '위치 찾는 중…';
      try { place = await locate(); e.target.textContent = `📍 내 위치 (${place.lat}, ${place.lon}) — 저장을 눌러주세요`; }
      catch { e.target.textContent = '위치를 못 가져왔어요. 지역을 골라주세요'; }
    });
    s.querySelector('#sf-reset').addEventListener('click', async (e) => {
      if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = '정말요? 한 번 더 누르면 전부 지워져요'; return; }
      localStorage.clear(); indexedDB.deleteDatabase('farm-ai'); location.reload();
    });
    s.querySelector('#set-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const moved = place !== f.place;
      state.farm = { name: s.querySelector('#sf-name').value.trim() || f.name, pyeong: +s.querySelector('#sf-pyeong').value || f.pyeong, place };
      settings.set('farm', state.farm);
      if (state.calc) state.calc.pyeong = state.farm.pyeong;
      closeSheet(); render(); toast('저장했어요');
      if (moved) { state.weather = null; loadWeather(true); }
    });
  });
}

// ── 데이터 불러오기 ──────────────────────────────────────
async function loadData() {
  [state.crops, state.diary, state.posts] = await Promise.all([db.all('crops'), db.all('diary'), db.all('posts')]);
  state.crops.sort((a, b) => a.planted.localeCompare(b.planted));
}

async function loadWeather(force) {
  if (!state.farm) return;
  state.weatherError = false;
  if (force) render();
  try { state.weather = await getWeather(state.farm.place, force); }
  catch { state.weatherError = true; }
  if (state.planDay >= (state.weather?.length || 0)) state.planDay = 0;
  render();
}

// 처음 열 때 예시 게시글 몇 개 넣기
async function seedPosts() {
  if (settings.get('seeded', false)) return;
  const h = 3600000, now = Date.now();
  const samples = [
    { author: '황금들녘', crop: 'rice', photo: 'img/harvest.jpg', text: '벼가 고개를 푹 숙였어요. 이번 주말에 드디어 추수합니다!', likes: 21, at: now - 2 * h, comments: [{ author: '감자왕', text: '들판이 완전 황금빛이네요 ✨' }] },
    { author: '허수아비지기', crop: 'rice', photo: 'img/scarecrow.jpg', text: '참새들 때문에 허수아비 새로 세웠어요. 모자가 포인트!', likes: 14, at: now - 20 * h, comments: [{ author: '주말농부', text: '모자 색이 가을이랑 딱이에요' }] },
    { author: '낫질장인', crop: 'rice', photo: 'img/reaper.jpg', text: '오늘은 낫으로 한 줄 베고 볏짚 묶었습니다. 허리가 아파도 뿌듯해요', likes: 9, at: now - 50 * h, comments: [] },
  ];
  for (const p of samples) await db.put('posts', { id: uid(), liked: false, mine: false, ...p });
  settings.set('seeded', true);
}

// ── 시작 ────────────────────────────────────────────────
(async () => {
  try { await seedPosts(); await loadData(); } catch (e) { console.error(e); }
  render();
  loadWeather();
})();

// 오프라인에서도 열리도록 서비스 워커 등록
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
