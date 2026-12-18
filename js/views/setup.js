// 처음 시작하기 · 설정 · 내 농지(필지) 등록 · 지역 고르기
import { CROPS } from '../data.js';
import { SIDO, findSido, regionLabel } from '../regions.js';
import { geocode, locate, loadGeo } from '../weather.js';
import { FIELD_ICON, ICON } from '../art.js';
import { db, uid, settings } from '../db.js';
import { $, $$, esc, on, toast, openSheet, closeSheet, sure, app } from '../ui.js';
import { state, saveProfile, loadData, loadWeather, setFilter, fieldById, save, shareConfigWithWorker } from '../store.js';
import { todayIso } from '../planner.js';
import { chip, cropName, fieldIcon } from './common.js';

export const TYPES = [['paddy', '논'], ['field', '밭'], ['house', '하우스']];
export const SCALES = [[1, '보통'], [1.15, '크게'], [1.3, '아주 크게']];

// 글자 크기·햇빛 모드 적용
export function applyLook() {
  const p = state.profile || settings.get('look', { scale: 1, sun: false });
  document.body.style.zoom = p.scale || 1;
  document.body.classList.toggle('sun', !!p.sun);
}

// ════════════════════════════════════════════════════════
// 처음 시작하기 (한 화면에 하나씩, 큰 버튼으로)
// ════════════════════════════════════════════════════════
const wiz = { step: 0, name: '', field: { name: '1번 논', type: 'paddy', pyeong: 600, region: {} }, crops: ['rice'], planted: todayIso() };
const STEPS = ['글자 크기', '이름', '내 농지', '농지 위치', '키우는 작물'];

export function welcomeView() {
  const s = wiz.step;
  const look = settings.get('look', { scale: 1, sun: false });
  const dots = STEPS.map((n, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('');
  let body = '';
  if (s === 0) {
    body = `<h3>글자 크기를 골라 주세요</h3><p class="muted">나중에 설정(밀짚모자)에서 바꿀 수 있어요</p>
      <div class="scale-pick">${SCALES.map(([v, n]) => `<button class="scale-btn" data-act="w-scale" data-v="${v}" aria-pressed="${look.scale === v}"><span style="font-size:${Math.round(18 * v)}px">가나다</span><b>${n}</b></button>`).join('')}</div>
      <button class="toggle" data-act="w-sun" aria-pressed="${!!look.sun}"><span>☀️ 햇빛 모드</span><small>밖에서 화면이 잘 안 보이면 켜세요 (진한 글씨)</small></button>`;
  } else if (s === 1) {
    body = `<h3>뭐라고 불러 드릴까요?</h3>
      <div class="with-mic"><input id="w-name" maxlength="12" placeholder="예) 감자왕" value="${esc(wiz.name)}"><button class="mic" data-mic="w-name" aria-label="말로 입력">${ICON.mic}</button></div>`;
  } else if (s === 2) {
    body = `<h3>첫 번째 농지를 알려 주세요</h3>${fieldForm(wiz.field)}`;
  } else if (s === 3) {
    body = `<h3>농지가 어디에 있나요?</h3><p class="muted">동네까지 알려 주시면 날씨를 더 정확히 맞춰요</p><div id="region-box"></div>`;
  } else {
    body = `<h3>무엇을 키우나요? <small>(여러 개 골라도 돼요)</small></h3>
      <div class="chips big" id="w-crops">${Object.entries(CROPS).map(([k, c]) => chip(`${c.icon} ${c.name}`, `data-act="w-crop" data-k="${k}"`, wiz.crops.includes(k))).join('')}</div>
      <label class="field"><span>심은 날 (아직이면 오늘)</span><input id="w-date" type="date" value="${wiz.planted}"></label>`;
  }
  return `<div class="welcome"><img src="img/welcome.jpg" alt="황금 들판에서 벼를 베는 농부"><div class="welcome-text"><h2>나만의 농사 비서</h2><p>평수와 작물만 알려주면 바로 시작해요</p></div></div>
  <div class="card lift wiz">
    <div class="dots" aria-label="${s + 1}/${STEPS.length} 단계">${dots}</div>
    ${body}
    <div class="row wiz-nav">${s ? '<button class="btn ghost" data-act="w-prev">이전</button>' : ''}<button class="btn" data-act="w-next">${s === STEPS.length - 1 ? '시작하기 🌾' : '다음'}</button></div>
  </div>`;
}

export function mountWelcome() {
  if (wiz.step === 3) mountRegion($('#region-box'), wiz.field);
  if (wiz.step === 2) bindFieldForm($('.wiz'), wiz.field);
}

function readStep() {
  if (wiz.step === 1) wiz.name = $('#w-name').value.trim();
  if (wiz.step === 4) wiz.planted = $('#w-date').value || todayIso();
}
on('w-scale', (el) => { const l = settings.get('look', {}); l.scale = +el.dataset.v; settings.set('look', l); applyLook(); app.render(); });
on('w-sun', () => { const l = settings.get('look', {}); l.sun = !l.sun; settings.set('look', l); applyLook(); app.render(); });
on('w-crop', (el) => {
  const k = el.dataset.k;
  wiz.crops = wiz.crops.includes(k) ? wiz.crops.filter((x) => x !== k) : [...wiz.crops, k];
  el.setAttribute('aria-pressed', wiz.crops.includes(k));
});
on('w-prev', () => { readStep(); wiz.step--; app.render(); });
on('w-next', async () => {
  readStep();
  if (wiz.step === 1 && !wiz.name) return toast('이름을 알려 주세요 🙂');
  if (wiz.step === 3 && wiz.field.lat == null) {
    const r = findSido(wiz.field.region.sido);
    if (!r) return toast('도를 골라 주세요');
    Object.assign(wiz.field, { lat: r.lat, lon: r.lon });
  }
  if (wiz.step === 4) {
    if (!wiz.crops.length) return toast('작물을 하나 이상 골라 주세요');
    const look = settings.get('look', { scale: 1, sun: false });
    saveProfile({ name: wiz.name || '농부', scale: look.scale || 1, sun: !!look.sun, notify: false, capacityMin: 300 });
    const f = { id: uid(), ...wiz.field, at: Date.now() };
    await db.put('fields', f);
    for (const k of wiz.crops) await db.put('crops', { id: uid(), type: k, nick: '', fieldId: f.id, planted: wiz.planted, pyeong: Math.round(f.pyeong / wiz.crops.length) });
    await loadData();
    app.render(); scrollTo(0, 0);
    await loadWeather(); app.render();
    shareConfigWithWorker();
    return;
  }
  wiz.step++;
  app.render(); scrollTo(0, 0);
});

// ════════════════════════════════════════════════════════
// 농지 입력 칸 (이름·종류·평수)
// ════════════════════════════════════════════════════════
const NAME_PRESETS = ['1번 논', '2번 논', '윗밭', '아랫밭', '집앞 텃밭', '하우스'];
function fieldForm(f) {
  return `
  <label class="field"><span>이름</span>
    <div class="with-mic"><input id="ff-name" maxlength="12" value="${esc(f.name)}"><button class="mic" data-mic="ff-name" aria-label="말로 입력">${ICON.mic}</button></div></label>
  <div class="chips">${NAME_PRESETS.map((n) => `<button type="button" class="chip sm" data-name="${n}">${n}</button>`).join('')}</div>
  <div class="field"><span>종류</span><div class="type-pick">${TYPES.map(([k, n]) => `<button type="button" class="type-btn" data-type="${k}" aria-pressed="${f.type === k}">${FIELD_ICON[k]}<b>${n}</b></button>`).join('')}</div></div>
  <div class="field"><span>크기</span>
    <div class="stepper"><button type="button" data-step="-1" aria-label="줄이기">−</button><output id="ff-py">${f.pyeong}</output><span>평</span><button type="button" data-step="1" aria-label="늘리기">＋</button></div>
    <div class="chips">${[100, 300, 600, 1000, 2000].map((v) => `<button type="button" class="chip sm" data-py="${v}">${v}평</button>`).join('')}</div>
    <p class="small" id="ff-hint">${pyHint(f)}</p></div>`;
}
const pyHint = (f) => `약 ${Math.round(f.pyeong * 3.3058).toLocaleString()}㎡` + (f.type === 'paddy' ? ` · 논 ${(f.pyeong / 200).toFixed(1)}마지기(200평 기준)` : '');

function bindFieldForm(root, f) {
  const name = $('#ff-name', root);
  name.addEventListener('input', () => (f.name = name.value.trim()));
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.name) { f.name = b.dataset.name; name.value = f.name; }
    if (b.dataset.type) { f.type = b.dataset.type; $$('.type-btn', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.step) { const st = f.pyeong < 500 ? 50 : 100; f.pyeong = Math.max(10, f.pyeong + st * +b.dataset.step); }
    if (b.dataset.py) f.pyeong = +b.dataset.py;
    $('#ff-py', root).textContent = f.pyeong;
    $('#ff-hint', root).textContent = pyHint(f);
  });
}

// ════════════════════════════════════════════════════════
// 지역 고르기: 도 → 시·군 → 읍·면 → 리, 또는 GPS
// ════════════════════════════════════════════════════════
export function mountRegion(box, f) {
  f.region ??= {};
  const r = f.region;
  let emds = [];
  const draw = () => {
    const sido = findSido(r.sido);
    box.innerHTML = `
    <div class="field"><span>도·광역시</span>${sido
      ? `<div class="picked"><b>${sido.name}</b><button type="button" class="link" data-reset="sido">바꾸기</button></div>`
      : `<div class="chips">${SIDO.map((s) => `<button type="button" class="chip" data-sido="${s.name}">${s.short}</button>`).join('')}</div>`}</div>
    ${sido ? `<div class="field"><span>시·군·구</span>${r.sigungu
      ? `<div class="picked"><b>${r.sigungu}</b><button type="button" class="link" data-reset="sigungu">바꾸기</button></div>`
      : `<div class="chips">${sido.sgg.map((n) => `<button type="button" class="chip" data-sgg="${n}">${n}</button>`).join('')}</div>`}</div>` : ''}
    ${r.sigungu ? `<div class="field"><span>읍·면·동</span>${r.eupmyeon
      ? `<div class="picked"><b>${esc(r.eupmyeon)}</b><button type="button" class="link" data-reset="emd">바꾸기</button></div>`
      : `<div class="chips">${emds.map((n) => `<button type="button" class="chip" data-emd="${esc(n)}">${esc(n)}</button>`).join('') || '<span class="muted">목록을 불러오는 중…</span>'}</div>
        <p class="small">2013년 행정구역 기준이라 이름이 예전 것(예: 홍북면→지금 홍북읍)일 수 있어요.</p>`}</div>` : ''}
    ${r.eupmyeon ? `<label class="field"><span>리 (선택)</span><div class="with-mic"><input id="rg-ri" placeholder="예) 신경리" value="${esc(r.ri || '')}"><button type="button" class="mic" data-mic="rg-ri" aria-label="말로 입력">${ICON.mic}</button></div></label>` : ''}
    <button type="button" class="btn ghost full" data-gps="1" style="margin-top:10px">📍 지금 이 농지에 서 있어요 (GPS)</button>
    <p class="loc-msg" id="rg-msg">${f.lat != null ? `✅ 위치 저장됨: ${esc(f.locMsg || regionLabel(r))}` : ''}</p>`;
  };
  draw();
  box.addEventListener('input', (e) => { if (e.target.id === 'rg-ri') r.ri = e.target.value.trim(); });
  async function listEmd() {
    draw();
    try { emds = Object.keys((await loadGeo())[r.sido]?.[r.sigungu]?.[2] || {}); } catch { emds = []; }
    draw();
  }
  if (r.sigungu && !r.eupmyeon) listEmd();
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.sido) { r.sido = b.dataset.sido; delete r.sigungu; setFromSido(); draw(); }
    else if (b.dataset.sgg) { r.sigungu = b.dataset.sgg; await listEmd(); find(); }
    else if (b.dataset.emd) { r.eupmyeon = b.dataset.emd; find(); }
    else if (b.dataset.reset === 'emd') { delete r.eupmyeon; delete r.ri; await listEmd(); }
    else if (b.dataset.reset === 'sido') { Object.keys(r).forEach((k) => delete r[k]); delete f.lat; draw(); }
    else if (b.dataset.reset === 'sigungu') { delete r.sigungu; delete r.eupmyeon; delete r.ri; draw(); }
    else if (b.dataset.gps) {
      $('#rg-msg', box).textContent = '위치 찾는 중…';
      try { const p = await locate(); Object.assign(f, p, { locSource: 'gps', locMsg: `GPS (${p.lat}, ${p.lon})` }); draw(); }
      catch { $('#rg-msg', box).textContent = '❗ GPS를 못 가져왔어요. 위치 권한을 허락하거나 주소를 골라 주세요'; }
    }
  });
  function setFromSido() { const s = findSido(r.sido); if (s && f.locSource !== 'gps') Object.assign(f, { lat: s.lat, lon: s.lon, locSource: 'sido', locMsg: `${s.short} (대략)` }); }
  async function find() {
    $('#rg-msg', box).textContent = '위치 찾는 중…';
    try {
      const g = await geocode(r);
      Object.assign(f, { lat: g.lat, lon: g.lon, locSource: 'address', locMsg: `${regionLabel(r)} → ${g.found} 기준` });
    } catch { /* 도 좌표 유지 */ }
    draw();
  }
}

// ════════════════════════════════════════════════════════
// 농지 추가·고치기 시트
// ════════════════════════════════════════════════════════
export function openFieldSheet(id) {
  const old = id && fieldById(id);
  const f = old ? structuredClone(old) : { name: `${state.fields.length + 1}번 농지`, type: 'field', pyeong: 300, region: structuredClone(state.fields[0]?.region || {}), lat: state.fields[0]?.lat, lon: state.fields[0]?.lon };
  const pick = new Set(old ? [] : ['pepper']);
  const myCrops = old ? state.crops.filter((c) => c.fieldId === id) : [];
  openSheet(`<h2>${old ? '농지 고치기' : '농지 추가'}</h2>
    <form id="field-form">${fieldForm(f)}
      <div class="field"><span>위치</span><div id="region-box"></div></div>
      ${old ? `<div class="field"><span>이 농지의 작물</span><ul class="mini-list">${myCrops.map((c) => `<li>${CROPS[c.type].icon} ${esc(cropName(c))} <small>${c.planted} 심음</small><button type="button" class="link" data-delcrop="${c.id}">빼기</button></li>`).join('') || '<li class="muted">아직 없어요</li>'}</ul>
        <button type="button" class="btn ghost full" data-act="add-crop" data-field="${id}">+ 작물 추가</button></div>`
      : `<div class="field"><span>키울 작물 (여러 개)</span><div class="chips">${Object.entries(CROPS).map(([k, c]) => `<button type="button" class="chip" data-crop="${k}" aria-pressed="${pick.has(k)}">${c.icon} ${c.name}</button>`).join('')}</div></div>
        <label class="field"><span>심은 날</span><input id="ff-date" type="date" value="${todayIso()}"></label>`}
      <div class="row"><button type="button" class="btn ghost" data-close>취소</button><button class="btn">저장</button></div>
      ${old ? '<button type="button" class="link danger" id="ff-del" style="margin-top:16px">이 농지 지우기</button>' : ''}
    </form>`, (s) => {
    bindFieldForm(s, f);
    mountRegion($('#region-box', s), f);
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.crop) { pick.has(b.dataset.crop) ? pick.delete(b.dataset.crop) : pick.add(b.dataset.crop); b.setAttribute('aria-pressed', pick.has(b.dataset.crop)); }
      if (b?.dataset.delcrop && sure(b, '정말 뺄까요?')) { await db.del('crops', b.dataset.delcrop); await loadData(); openFieldSheet(id); app.render(); }
      if (b?.id === 'ff-del' && sure(b, '한 번 더 누르면 농지와 작물·기록이 지워져요')) {
        for (const c of myCrops) await db.del('crops', c.id);
        for (const l of state.logs.filter((x) => x.fieldId === id)) await db.del('diary', l.id);
        await db.del('fields', id); await loadData(); closeSheet(); app.render(); toast('농지를 지웠어요');
      }
    });
    $('#field-form', s).addEventListener('submit', async (e) => {
      e.preventDefault();
      if (f.lat == null) { const sd = findSido(f.region.sido) || { lat: 37.57, lon: 126.98 }; f.lat = sd.lat; f.lon = sd.lon; }
      const item = { ...f, id: old?.id || uid(), at: old?.at || Date.now() };
      await db.put('fields', item);
      if (!old) {
        const planted = $('#ff-date', s).value || todayIso();
        for (const k of pick) await db.put('crops', { id: uid(), type: k, nick: '', fieldId: item.id, planted, pyeong: Math.round(item.pyeong / Math.max(1, pick.size)) });
      }
      await loadData(); closeSheet(); app.render(); toast(old ? '저장했어요' : `${item.name} 추가!`);
      await loadWeather(); app.render(); shareConfigWithWorker();
    });
  });
}

// 작물 추가 (여러 개 한 번에)
on('add-crop', (el) => {
  const fieldId = el.dataset.field || (state.filter !== 'all' ? state.filter : state.fields[0]?.id);
  const pick = new Set();
  openSheet(`<h2>작물 추가</h2>
    <div class="field"><span>어느 농지?</span><div class="chips">${state.fields.map((f) => `<button type="button" class="chip" data-f="${f.id}" aria-pressed="${f.id === fieldId}">${esc(f.name)}</button>`).join('')}</div></div>
    <div class="field"><span>작물 (여러 개)</span><div class="chips big">${Object.entries(CROPS).map(([k, c]) => `<button type="button" class="chip" data-crop="${k}" aria-pressed="false">${c.icon} ${c.name}</button>`).join('')}</div></div>
    <label class="field"><span>심은 날</span><input id="cf-date" type="date" value="${todayIso()}"></label>
    <div class="row"><button class="btn ghost" data-close>취소</button><button class="btn" id="cf-save">추가</button></div>`, (s) => {
    let fid = fieldId;
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.f) { fid = b.dataset.f; $$('[data-f]', s).forEach((x) => x.setAttribute('aria-pressed', x === b)); }
      if (b?.dataset.crop) { pick.has(b.dataset.crop) ? pick.delete(b.dataset.crop) : pick.add(b.dataset.crop); b.setAttribute('aria-pressed', pick.has(b.dataset.crop)); }
      if (b?.id === 'cf-save') {
        if (!pick.size) return toast('작물을 골라 주세요');
        const f = fieldById(fid);
        for (const k of pick) await db.put('crops', { id: uid(), type: k, nick: '', fieldId: fid, planted: $('#cf-date', s).value || todayIso(), pyeong: Math.round((f?.pyeong || 100) / pick.size) });
        await loadData(); closeSheet(); app.render(); toast(`${[...pick].map((k) => CROPS[k].icon).join('')} 추가했어요`);
      }
    });
  });
});

// ════════════════════════════════════════════════════════
// 위쪽 "어느 농지" 고르기
// ════════════════════════════════════════════════════════
export function filterLabel() {
  const f = fieldById(state.filter);
  return f ? esc(f.name) : `전체 농지 ${state.fields.length}곳`;
}
on('pick-filter', () => {
  const row = (id, icon, name, sub) => `<button class="field-row" data-act="set-filter" data-id="${id}" aria-pressed="${state.filter === id}"><i>${icon}</i><span><b>${esc(name)}</b><small>${esc(sub)}</small></span></button>`;
  openSheet(`<h2>어느 농지를 볼까요?</h2>
    ${row('all', ICON.home, '전체 농지', `${state.fields.length}곳 모두`)}
    ${state.fields.map((f) => row(f.id, fieldIcon(f), f.name, `${f.pyeong}평 · ${regionLabel(f.region) || '위치 미정'} · ${state.crops.filter((c) => c.fieldId === f.id).map((c) => CROPS[c.type].icon).join('')}`)).join('')}
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="new-field">+ 농지 추가</button>${state.filter !== 'all' ? `<button class="btn ghost" data-act="edit-field" data-id="${state.filter}">이 농지 고치기</button>` : ''}</div>`);
});
on('set-filter', (el) => { setFilter(el.dataset.id); state.plan = null; closeSheet(); app.render(); });
on('new-field', () => openFieldSheet());
on('edit-field', (el) => openFieldSheet(el.dataset.id));

// ════════════════════════════════════════════════════════
// 설정 (밀짚모자 버튼)
// ════════════════════════════════════════════════════════
export function openSettings() {
  const p = state.profile;
  openSheet(`<h2>설정</h2>
    <label class="field"><span>이름</span><div class="with-mic"><input id="sf-name" maxlength="12" value="${esc(p.name)}"><button class="mic" data-mic="sf-name" aria-label="말로 입력">${ICON.mic}</button></div></label>
    <div class="field"><span>글자 크기</span><div class="scale-pick">${SCALES.map(([v, n]) => `<button class="scale-btn" data-scale="${v}" aria-pressed="${p.scale === v}"><span style="font-size:${Math.round(18 * v)}px">가나다</span><b>${n}</b></button>`).join('')}</div></div>
    <button class="toggle" id="sf-sun" aria-pressed="${!!p.sun}"><span>☀️ 햇빛 모드</span><small>진한 글씨·흰 바탕으로 밖에서도 잘 보여요</small></button>
    <button class="toggle" id="sf-notify" aria-pressed="${!!p.notify}"><span>🔔 알림 받기</span><small>비·폭염·서리·강풍 경고와 일정이 바뀌면 알려줘요</small></button>
    <div class="field"><span>하루에 일하는 시간</span><div class="chips">${[120, 240, 300, 360, 480].map((m) => `<button class="chip" data-cap="${m}" aria-pressed="${(p.capacityMin || 300) === m}">${m / 60}시간</button>`).join('')}</div>
      <p class="small">이 시간을 넘는 일은 AI가 다음 날로 넘겨요.</p></div>
    <div class="field"><span>내 농지</span>
      ${state.fields.map((f) => `<button class="field-row" data-act="edit-field" data-id="${f.id}"><i>${fieldIcon(f)}</i><span><b>${esc(f.name)}</b><small>${f.pyeong}평 · ${esc(regionLabel(f.region) || '위치 미정')}</small></span></button>`).join('')}
      <button class="btn ghost full" data-act="new-field">+ 농지 추가</button></div>
    <button class="btn full" id="sf-save">저장</button>
    <button class="link danger" id="sf-reset" style="margin-top:18px">모든 데이터 지우기</button>`, (s) => {
    const draft = { ...p };
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.scale) { draft.scale = +b.dataset.scale; $$('[data-scale]', s).forEach((x) => x.setAttribute('aria-pressed', x === b)); saveProfile({ scale: draft.scale }); applyLook(); }
      if (b.id === 'sf-sun') { draft.sun = !draft.sun; b.setAttribute('aria-pressed', draft.sun); saveProfile({ sun: draft.sun }); applyLook(); }
      if (b.id === 'sf-notify') {
        if (!draft.notify) {
          if (!('Notification' in window)) return toast('이 폰에서는 알림이 안 돼요. 아이폰은 홈 화면 앱으로 열어 주세요', 4000);
          const ok = await Notification.requestPermission();
          if (ok !== 'granted') return toast('알림이 거절됐어요. 폰 설정에서 허락해 주세요', 4000);
          draft.notify = true;
          const reg = await navigator.serviceWorker?.getRegistration();
          try { await reg?.periodicSync?.register('farm-daily', { minInterval: 12 * 60 * 60 * 1000 }); } catch {}
          reg?.showNotification('🌾 알림을 켰어요!', { body: '비·폭염·서리 소식과 바뀐 일정을 알려 드릴게요', icon: 'icons/icon-192.png' });
        } else draft.notify = false;
        b.setAttribute('aria-pressed', draft.notify);
      }
      if (b.dataset.cap) { draft.capacityMin = +b.dataset.cap; $$('[data-cap]', s).forEach((x) => x.setAttribute('aria-pressed', x === b)); }
      if (b.id === 'sf-save') {
        saveProfile({ ...draft, name: $('#sf-name', s).value.trim() || p.name });
        state.plan = null; closeSheet(); app.render(); toast('저장했어요'); shareConfigWithWorker();
      }
      if (b.id === 'sf-reset' && sure(b, '정말요? 한 번 더 누르면 전부 지워져요')) { localStorage.clear(); indexedDB.deleteDatabase('farm-ai'); location.reload(); }
    });
  });
}

export { save };
