import { ROWS, COLS, BLOCK, TOTAL, DIMS, defaults, seatId, parseSeat, metrics, describe } from './geometry.js';

const $ = (id) => document.getElementById(id);
const KEY = 'dolby-view-v1';

// ── 저장: 설정·메모는 localStorage, 사진은 IndexedDB ──
const state = {
  seat: 'H12', other: null, heat: 'wide', ratio: '1.85', fov: 90,
  heads: true, lights: false, subtitle: true,
  dims: defaults(), missing: [], favs: [], notes: {},
};
try {
  const old = JSON.parse(localStorage.getItem(KEY) || '{}');
  Object.assign(state, old, { dims: { ...state.dims, ...old.dims } });
} catch { /* 저장된 값이 없거나 막혀 있으면 기본값 */ }
let saved = true;
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saved = true; } catch { saved = false; }
  if (!saved) $('noteHint').textContent = '이 브라우저에서는 저장이 막혀 있어 닫으면 기록이 사라져요.';
};

const db = new Promise((ok, no) => {
  const q = indexedDB.open('dolby-view', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('photos');
  q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
});
db.catch(() => {});
const photos = async (mode, run) => {
  const tx = (await db).transaction('photos', mode);
  const q = run(tx.objectStore('photos'));
  return new Promise((ok, no) => { tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); });
};

// ── 3D ──
let theater = null;
const look = { yaw: 0, pitch: 0 };
const gone = () => new Set(state.missing);
let queued = false, dirty = true;
function draw(rebuild) {
  dirty ||= !!rebuild;
  if (queued || !theater) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (dirty) { theater.build({ ...state, missing: gone() }); dirty = false; }
    const views = [parseSeat(state.seat)];
    if (state.other) views.push(parseSeat(state.other));
    theater.render(views, look, state.fov);
  });
}

// ── 좌석표 ──
const U = 13, RH = 25, LEFT = 20, GAP = 9, TOP = 34;
const MW = LEFT + COLS * U + GAP * 2 + 4, MH = TOP + ROWS.length * RH + 4;
const cx = (c) => LEFT + (c - 1) * U + (c >= BLOCK[0] ? GAP : 0) + (c > BLOCK[1] ? GAP : 0);
$('map').setAttribute('viewBox', `0 0 ${MW} ${MH}`);
const HINT = {
  wide: '밝을수록 화면이 크게 보이는 자리예요.',
  top: '밝을수록 고개를 많이 들어야 하는 자리예요.',
  skew: '밝을수록 옆에서 비스듬히 보는 자리예요.',
};
const mix = (t) => {
  const a = [44, 48, 60], b = [159, 208, 234];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
};
function drawMap() {
  const miss = gone(), all = [];
  ROWS.forEach((_, r) => { for (let c = 1; c <= COLS; c++) all.push({ r, c, id: seatId(r, c), v: metrics(state.dims, r, c)[state.heat] }); });
  const vs = all.map((s) => s.v), lo = Math.min(...vs), hi = Math.max(...vs);
  const mid = (cx(1) + cx(COLS) + U) / 2;
  let h = `<path d="M${cx(1)} 17Q${mid} 5 ${cx(COLS) + U} 17" fill="none" stroke="#f3f1ed" stroke-width="3"/>
    <text x="${mid}" y="28" text-anchor="middle">스크린</text>`;
  ROWS.forEach((n, r) => { h += `<text x="4" y="${TOP + r * RH + 16}">${n}</text>`; });
  for (const s of all) {
    const x = cx(s.c), y = TOP + s.r * RH, on = s.id === state.seat, cmp = s.id === state.other;
    if (miss.has(s.id)) {
      if ($('editOn').checked) h += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${U - 3}" height="${RH - 6}" rx="3" fill="none" stroke="#6b6c78" stroke-dasharray="2 2"/>`;
      continue;
    }
    h += `<rect x="${x + 1}" y="${y + 1}" width="${U - 2}" height="${RH - 5}" rx="3" fill="${on ? '#ff6a4d' : cmp ? '#f3f1ed' : mix((s.v - lo) / (hi - lo || 1))}"/>`;
    if (state.favs.includes(s.id)) h += `<circle cx="${x + U / 2}" cy="${y + 11}" r="2.6" fill="${on || cmp ? '#0c0c0f' : '#ff6a4d'}"/>`;
  }
  $('map').innerHTML = h;
  $('mapHint').textContent = $('editOn').checked ? '없는 자리를 눌러 빼세요. 다시 누르면 되살아나요.' : `${HINT[state.heat]} 옆으로 문지르면 시야가 바로 바뀝니다.`;
  $('count').textContent = `지금 ${all.length - miss.size}석, 실제 ${TOTAL}석`;
}
function hit(e) {
  const b = $('map').getBoundingClientRect(), k = MW / b.width;
  const x = (e.clientX - b.left) * k, r = Math.floor(((e.clientY - b.top) * k - TOP) / RH);
  if (r < 0 || r >= ROWS.length) return null;
  let best = 1;
  for (let c = 2; c <= COLS; c++) if (Math.abs(cx(c) + U / 2 - x) < Math.abs(cx(best) + U / 2 - x)) best = c;
  return seatId(r, best);
}

// ── 화면 갱신 ──
let photoUrl = null, photoTurn = 0, photoOn = false;
async function loadPhoto() {
  const turn = ++photoTurn, id = state.seat;
  let blob = null;
  try { blob = await photos('readonly', (s) => s.get(id)); } catch { /* 사진 저장이 막힌 브라우저 */ }
  if (turn !== photoTurn) return;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = blob ? URL.createObjectURL(blob) : null;
  if (photoUrl) $('photo').src = photoUrl; else { photoOn = false; $('photo').removeAttribute('src'); }
  showPhoto();
}
function showPhoto() {
  $('showPhoto').hidden = $('delPhoto').hidden = !photoUrl;
  $('photo').hidden = !(photoUrl && photoOn);
  $('showPhoto').setAttribute('aria-pressed', photoOn);
}
const press = (box, key, val) => $(box).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset[key] === String(val)));

function refresh() {
  const { r, c } = parseSeat(state.seat), m = metrics(state.dims, r, c), t = describe(m);
  const o = state.other && (() => { const s = parseSeat(state.other); return metrics(state.dims, s.r, s.c); })();
  const n = (v, u, k) => `${v}${u}${o ? `<small>${state.other}: ${k}${u}</small>` : ''}`;
  $('seat').textContent = state.seat;
  $('verdict').textContent = `${t.side}. ${t.size}. ${t.neck}.`;
  const f = (v, d = 0) => v.toFixed(d), z = o || m;
  $('nums').innerHTML = [
    ['화면 중앙까지 거리', n(f(m.dist, 1), 'm', f(z.dist, 1))],
    ['화면이 차지하는 좌우 각도', n(f(m.wide), '°', f(z.wide))],
    ['화면 맨 위를 볼 때 올려보는 각도', n(f(m.top), '°', f(z.top))],
    ['정면에서 벗어난 각도', n(f(m.skew), '°', f(z.skew))],
  ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('tagA').textContent = state.seat;
  $('tagB').textContent = state.other ? `${state.other} (비교)` : '';
  $('tagB').hidden = !state.other;
  $('stage').classList.toggle('two', !!state.other);
  $('compare').textContent = state.other ? '비교 끝내기' : '이 자리와 비교';
  $('compare').setAttribute('aria-pressed', !!state.other);
  const fav = state.favs.includes(state.seat);
  $('fav').textContent = fav ? '찜 해제' : '찜하기';
  $('fav').setAttribute('aria-pressed', fav);
  $('favs').hidden = !state.favs.length;
  $('favList').innerHTML = state.favs.map((s) => `<button data-seat="${s}">${s}</button>`).join('');
  $('noteTitle').textContent = `${state.seat} 내 기록`;
  $('note').value = state.notes[state.seat] || '';
  press('heat', 'heat', state.heat); press('ratio', 'ratio', state.ratio); press('fov', 'fov', state.fov);
  $('recenter').hidden = !(look.yaw || look.pitch);
  drawMap(); draw(); save();
}
function pick(id) {
  if (!id || id === state.seat || state.missing.includes(id)) return;
  state.seat = id; refresh(); loadPhoto();
}
// 빠진 좌석은 건너뛰면서 이동
function move(dr, dc) {
  let { r, c } = parseSeat(state.seat);
  for (;;) {
    r += dr; c += dc;
    if (r < 0 || r >= ROWS.length || c < 1 || c > COLS) return;
    if (!state.missing.includes(seatId(r, c))) return pick(seatId(r, c));
  }
}
function toggleSeat(id) {
  if (!id) return;
  const i = state.missing.indexOf(id);
  if (i >= 0) state.missing.splice(i, 1);
  else if (id !== state.seat && id !== state.other) { state.missing.push(id); state.favs = state.favs.filter((s) => s !== id); }
  else { $('mapHint').textContent = '보고 있는 자리예요. 다른 자리를 고른 뒤 빼 주세요.'; return; }
  refresh(); draw(true);
}

// ── 조작 ──
{
  const map = $('map');
  let down = false;
  map.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !$('editOn').checked) { down = true; pick(hit(e)); } else down = e.pointerType !== 'mouse'; });
  map.addEventListener('pointermove', (e) => { if (down && !$('editOn').checked) pick(hit(e)); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { down = false; });
  map.addEventListener('click', (e) => ($('editOn').checked ? toggleSeat : pick)(hit(e)));

  const cv = $('view');
  let from = null;
  cv.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY, ...look }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!from) return;
    const k = (state.fov * Math.PI) / 180 / cv.clientWidth;
    look.yaw = from.yaw + (e.clientX - from.x) * k;
    look.pitch = Math.max(-1.2, Math.min(1, from.pitch + (e.clientY - from.y) * k));
    $('recenter').hidden = false; draw();
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { from = null; });
}
$('recenter').onclick = () => { look.yaw = look.pitch = 0; refresh(); };
$('pad').onclick = (e) => { const v = e.target.dataset.move; if (v) move(...v.split(',').map(Number)); };
addEventListener('keydown', (e) => {
  if (/TEXTAREA|INPUT/.test(e.target.tagName)) return;
  const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (d) { e.preventDefault(); move(...d); }
});
$('compare').onclick = () => { state.other = state.other ? null : state.seat; refresh(); };
$('fav').onclick = () => {
  state.favs = state.favs.includes(state.seat) ? state.favs.filter((s) => s !== state.seat) : [...state.favs, state.seat];
  refresh();
};
$('showPhoto').onclick = () => { photoOn = !photoOn; showPhoto(); };
$('picks').innerHTML = ['H12', 'I12', 'G12', 'F12'].map((s) => `<button data-seat="${s}">${s}</button>`).join('');
for (const id of ['picks', 'favList']) $(id).onclick = (e) => pick(e.target.dataset.seat);
$('heat').onclick = (e) => { if (e.target.dataset.heat) { state.heat = e.target.dataset.heat; refresh(); } };
$('ratio').onclick = (e) => { if (e.target.dataset.ratio) { state.ratio = e.target.dataset.ratio; refresh(); draw(true); } };
$('fov').onclick = (e) => { if (e.target.dataset.fov) { state.fov = Number(e.target.dataset.fov); refresh(); } };
for (const id of ['heads', 'lights', 'subtitle']) {
  $(id).checked = state[id];
  $(id).onchange = () => { state[id] = $(id).checked; save(); draw(true); };
}
$('note').oninput = () => {
  const v = $('note').value;
  if (v.trim()) state.notes[state.seat] = v; else delete state.notes[state.seat];
  save();
};
$('file').onchange = async () => {
  const file = $('file').files[0], id = state.seat;
  $('file').value = '';
  if (!file) return;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    await photos('readwrite', (s) => s.put(blob, id));
    photoOn = true;
    $('noteHint').textContent = `${id} 사진을 이 기기에 저장했어요.`;
    loadPhoto();
  } catch { $('noteHint').textContent = '사진을 저장하지 못했어요. JPG나 PNG 사진으로 다시 해 보세요.'; }
};
$('delPhoto').onclick = async () => {
  try { await photos('readwrite', (s) => s.delete(state.seat)); $('noteHint').textContent = '사진을 지웠어요.'; } catch { $('noteHint').textContent = '사진을 지우지 못했어요.'; }
  loadPhoto();
};
$('editOn').onchange = drawMap;
$('resetSeats').onclick = () => { state.missing = []; refresh(); draw(true); };

function drawDims() {
  $('dims').innerHTML = DIMS.map((d) => `<label for="d-${d.id}"><span>${d.name}${d.known ? '' : ' (추정)'}</span><output id="o-${d.id}">${state.dims[d.id]}m</output></label>
    <input type="range" id="d-${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${state.dims[d.id]}">`).join('');
}
$('dims').oninput = (e) => {
  const id = e.target.id.slice(2);
  state.dims[id] = Number(e.target.value);
  $(`o-${id}`).textContent = `${state.dims[id]}m`;
  refresh(); draw(true);
};
$('resetDims').onclick = () => { state.dims = defaults(); drawDims(); refresh(); draw(true); };

drawDims(); refresh(); loadPhoto();
import('./theater.js').then(({ Theater }) => {
  theater = new Theater($('view'));
  new ResizeObserver(() => draw()).observe($('view'));
  draw(true);
  document.fonts?.load('600 40px "IBM Plex Sans KR"', '자막').then(() => draw(true)).catch(() => {});
}).catch((err) => { console.error(err); $('fail').hidden = false; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
