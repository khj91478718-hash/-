// ⑥ 앱 화면: 주소(#/...)에 따라 화면을 그려요
import { PRODUCTS, MALLS, STYLES, CATS, buyUrl, byId, isFurn } from './data.js';
import { S, save, reset, learn } from './store.js';
import { sizeFor, roomFit, floorPlan, tasteMatch, rank, reasons, bodyDims, topStyles, pyeongToCm, RISK, ROOM_STATUS, PREF_NAME } from './fit.js';
import { productArt, ICON } from './art.js';
import { reply } from './chat.js';
import { ergoFor, ergoFigure, VERDICT } from './ergo.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const won = (n) => n.toLocaleString('ko-KR') + '원';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const price = (p) => p.sale || p.price;
const off = (p) => (p.sale ? Math.round((1 - p.sale / p.price) * 100) : 0);

const view = $('#view');
let chatCtx = null; // 상세에서 "AI에게 물어보기" 누른 상품

// ── 공용 조각 ─────────────────────────────────────────────
function card(p, opt = {}) {
  const liked = S.likes.includes(p.id);
  const why = opt.why === false ? [] : reasons(p);
  return `<article class="card" data-go="#/p/${p.id}">
    <div class="thumb">${productArt(p)}
      <button class="like ${liked ? 'on' : ''}" data-like="${p.id}" aria-label="좋아요">${liked ? ICON.heartFill : ICON.heart}</button>
      ${opt.rank ? `<span class="rank">${opt.rank}</span>` : ''}
    </div>
    <p class="brand">${esc(p.brand)} <span class="mall ${p.mall}">${MALLS[p.mall].name}</span></p>
    <p class="name">${esc(p.name)}</p>
    <p class="price">${off(p) ? `<b class="off">${off(p)}%</b>` : ''}<b>${won(price(p))}</b></p>
    ${why.length ? `<p class="why">${why.map((w) => `<span>${w}</span>`).join('')}</p>` : ''}
  </article>`;
}

const grid = (list, opt) => `<div class="grid">${list.map((p, i) => card(p, { ...opt, rank: opt?.ranked ? i + 1 : 0 })).join('')}</div>`;
const rail = (list) => `<div class="rail">${list.map((p) => card(p)).join('')}</div>`;

function header(title, back = true, right = '') {
  return `<header class="sub-top">${back ? `<button class="icon" data-back aria-label="뒤로">${ICON.back}</button>` : '<span></span>'}<h1>${title}</h1>${right || '<span></span>'}</header>`;
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.hidden = true), 1800);
}

// ── 1. 시작(온보딩): 체형 → 취향 → 공간 ─────────────────────
const ob = { step: 0, body: { gender: 'm', height: 172, weight: 65, pref: 'regular' }, picks: [], room: { name: '내 방', w: 300, d: 350 } };

function onboard() {
  const steps = ['체형', '취향', '공간'];
  const bar = `<div class="ob-steps">${steps.map((s, i) => `<span class="${i <= ob.step ? 'on' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
  let body = '';
  if (ob.step === 0) {
    const b = ob.body;
    body = `<h2>내 체형을 알려주세요</h2><p class="muted">사이즈·핏 추천에만 쓰이고 이 폰에만 저장돼요.</p>
      <div class="seg" data-field="gender">${[['m', '남성'], ['f', '여성']].map(([v, n]) => `<button data-v="${v}" class="${b.gender === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <label class="field">키 <b id="hv">${b.height}cm</b><input type="range" id="h" min="140" max="200" value="${b.height}"></label>
      <label class="field">몸무게 <b id="wv">${b.weight}kg</b><input type="range" id="w" min="35" max="120" value="${b.weight}"></label>
      <p class="label">평소 어떻게 입는 걸 좋아하세요?</p>
      <div class="seg" data-field="pref">${Object.entries(PREF_NAME).map(([v, n]) => `<button data-v="${v}" class="${b.pref === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  } else if (ob.step === 1) {
    body = `<h2>끌리는 스타일을 골라주세요</h2><p class="muted">2개 이상 고르면 좋아요. 좋아요·구경 기록으로 계속 학습해요.</p>
      <div class="style-pick">${Object.entries(STYLES).map(([k, s]) => {
        const ex = PRODUCTS.find((p) => p.styles[0] === k) || PRODUCTS.find((p) => p.styles.includes(k));
        return `<button data-style="${k}" class="${ob.picks.includes(k) ? 'on' : ''}"><span class="art">${productArt(ex)}</span><b>${s.name}</b><small>${s.desc}</small><i>${ICON.check}</i></button>`;
      }).join('')}</div>`;
  } else {
    const r = ob.room;
    body = `<h2>가구를 놓을 공간 크기는요?</h2><p class="muted">줄자로 잰 방 크기(cm)나 평수를 넣으면 들어가는 가구만 골라드려요.</p>
      <div class="presets">${[['원룸 5평', 5], ['작은 방 3평', 3], ['거실 8평', 8]].map(([n, py]) => `<button data-py="${py}" data-n="${n.split(' ')[0]}">${n}</button>`).join('')}</div>
      <label class="field">공간 이름<input id="rn" value="${esc(r.name)}"></label>
      <div class="two"><label class="field">가로(cm)<input id="rw" type="number" inputmode="numeric" value="${r.w}"></label>
      <label class="field">세로(cm)<input id="rd" type="number" inputmode="numeric" value="${r.d}"></label></div>
      <div id="ob-plan">${planFor(r)}</div>`;
  }
  view.innerHTML = `<section class="onboard">
    <div class="ob-logo">FITPICK<small>나에게 맞는 것만 골라주는 쇼핑</small></div>${bar}${body}
    <div class="ob-actions">${ob.step === 2 ? '<button class="btn ghost" data-ob="skip">나중에 할게요</button>' : ''}
    <button class="btn" data-ob="next">${ob.step === 2 ? '쇼핑 시작하기' : '다음'}</button></div></section>`;
}

function planFor(r) {
  const prev = S.room;
  S.room = r;
  const svg = floorPlan(null);
  S.room = prev;
  return svg;
}

function onboardClick(e) {
  const seg = e.target.closest('.seg button');
  if (seg) { ob.body[seg.parentElement.dataset.field] = seg.dataset.v; onboard(); return true; }
  const st = e.target.closest('[data-style]');
  if (st) { const k = st.dataset.style; ob.picks = ob.picks.includes(k) ? ob.picks.filter((x) => x !== k) : [...ob.picks, k]; onboard(); return true; }
  const py = e.target.closest('[data-py]');
  if (py) { const s = pyeongToCm(+py.dataset.py); ob.room = { name: py.dataset.n, w: s, d: s }; onboard(); return true; }
  const a = e.target.closest('[data-ob]');
  if (!a) return false;
  if (a.dataset.ob === 'next' && ob.step === 1 && !ob.picks.length) { toast('스타일을 1개 이상 골라주세요'); return true; }
  if (ob.step < 2) { ob.step++; onboard(); scrollTo(0, 0); return true; }
  S.body = { ...ob.body };
  for (const k of ob.picks) S.taste[k] += 3;
  if (a.dataset.ob === 'next') S.room = { ...ob.room };
  save();
  location.hash = '#/home';
  return true;
}

function onboardInput(e) {
  const t = e.target;
  if (t.id === 'h') { ob.body.height = +t.value; $('#hv').textContent = t.value + 'cm'; }
  if (t.id === 'w') { ob.body.weight = +t.value; $('#wv').textContent = t.value + 'kg'; }
  if (t.id === 'rn') ob.room.name = t.value;
  if (t.id === 'rw' || t.id === 'rd') { ob.room[t.id === 'rw' ? 'w' : 'd'] = Math.max(50, +t.value || 0); $('#ob-plan').innerHTML = planFor(ob.room); }
}

// ── 2. 홈 ──────────────────────────────────────────────────
const HOME_TABS = [['rec', '추천'], ['rank', '랭킹'], ['cloth', '의류'], ['furn', '가구'], ['musinsa', '무신사'], ['ikea', '이케아']];
let homeTab = 'rec';

function home() {
  const tabs = `<nav class="top-tabs">${HOME_TABS.map(([k, n]) => `<button data-htab="${k}" class="${homeTab === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`;
  let body = '';
  if (homeTab === 'rec') {
    const taste = topStyles();
    const clothes = rank(PRODUCTS.filter((p) => !isFurn(p)));
    const furn = rank(PRODUCTS.filter((p) => isFurn(p) && (!S.room || roomFit(p).status !== 'no')));
    body = `<section class="banner" data-go="#/chat">
        <p class="eyebrow">AI STYLING</p><h2>나에게 맞는 것만<br>골라주는 쇼핑</h2>
        <p>체형 · 취향 · 공간 크기로 고르고<br>무신사 · 이케아를 한 번에 비교해요</p><span class="banner-cta">AI에게 물어보기 →</span></section>
      <section class="features">
        <a href="#/cat/cloth"><i>${ICON.ruler}</i><b>체형 맞춤</b><small>사이즈·핏</small></a>
        <a href="#/my/taste"><i>${ICON.heart}</i><b>취향 학습</b><small>스타일 제안</small></a>
        <a href="#/cat/furn"><i>${ICON.sofa}</i><b>공간 매칭</b><small>방에 맞는 가구</small></a>
        <a href="#/compare"><i>${ICON.scale}</i><b>쇼핑몰 비교</b><small>+ 대화 상담</small></a>
      </section>
      <section class="sec"><div class="sec-h"><h3>${S.body ? `${S.body.height}cm · ${S.body.weight}kg 체형 맞춤` : '체형 맞춤 추천'}</h3><a href="#/cat/cloth">더보기</a></div>
        <p class="sec-sub">${taste.length ? `${taste.join('·')} 취향을 반영했어요` : '좋아요를 누를수록 더 정확해져요'}</p>${rail(clothes.slice(0, 8))}</section>
      <section class="sec"><div class="sec-h"><h3>${S.room ? `${esc(S.room.name)}(${S.room.w}×${S.room.d})에 들어가는 가구` : '공간 맞춤 가구'}</h3><a href="#/cat/furn">더보기</a></div>
        <p class="sec-sub">${S.room ? '안 들어가는 가구는 미리 뺐어요' : '방 크기를 넣으면 들어가는 것만 보여드려요'}</p>${rail(furn.slice(0, 8))}</section>
      <section class="sec"><div class="sec-h"><h3>지금 많이 보는 상품</h3></div>${grid(rank(PRODUCTS).slice(0, 9))}</section>`;
  } else if (homeTab === 'rank') {
    body = `<p class="note">구매 후기 수 기준 · 예시 데이터</p>${grid([...PRODUCTS].sort((a, b) => b.reviews - a.reviews), { ranked: true })}`;
  } else {
    const list = PRODUCTS.filter((p) => (homeTab === 'cloth' ? !isFurn(p) : homeTab === 'furn' ? isFurn(p) : p.mall === homeTab));
    const mall = MALLS[homeTab];
    body = `${mall ? `<a class="mall-link" href="${mall.home}" target="_blank" rel="noopener">${mall.name} 공식 사이트 바로가기 ${ICON.ext}</a>` : ''}${grid(rank(list))}`;
  }
  view.innerHTML = `<header class="main-top"><a class="logo" href="#/home">FITPICK</a>
      <div class="tools"><a class="icon" href="#/search" aria-label="검색">${ICON.search}</a><a class="icon" href="#/compare" aria-label="비교함">${ICON.scale}${S.compare.length ? `<em>${S.compare.length}</em>` : ''}</a></div></header>
    ${tabs}${body}<footer class="foot">상품·가격·치수는 시안용 예시예요. 구매는 각 쇼핑몰에서 진행돼요.</footer>`;
}

// ── 3. 카테고리 ─────────────────────────────────────────────
let filt = { kind: 'cloth', cat: 'all', mine: true, sort: 'ai' };

function category(kind) {
  if (kind) filt.kind = kind;
  const cats = Object.entries(CATS).filter(([, c]) => c.kind === filt.kind);
  let list = PRODUCTS.filter((p) => CATS[p.cat].kind === filt.kind && (filt.cat === 'all' || p.cat === filt.cat));
  const isF = filt.kind === 'furn';
  if (filt.mine) {
    if (isF && S.room) list = list.filter((p) => roomFit(p).status !== 'no');
    if (!isF && S.body) list = list.filter((p) => sizeFor(p).risk !== 'high');
  }
  list = filt.sort === 'ai' ? rank(list) : filt.sort === 'low' ? [...list].sort((a, b) => price(a) - price(b)) : [...list].sort((a, b) => b.reviews - a.reviews);
  const mineLabel = isF ? (S.room ? `${esc(S.room.name)}에 들어가는 것만` : '방 크기 입력하면 필터') : S.body ? '내 체형에 잘 맞는 것만' : '체형 입력하면 필터';
  view.innerHTML = `${header('카테고리', false)}
    <nav class="top-tabs"><button data-kind="cloth" class="${!isF ? 'on' : ''}">의류 · 무신사</button><button data-kind="furn" class="${isF ? 'on' : ''}">가구 · 이케아</button></nav>
    <div class="chips"><button data-cat="all" class="${filt.cat === 'all' ? 'on' : ''}">전체</button>${cats.map(([k, c]) => `<button data-cat="${k}" class="${filt.cat === k ? 'on' : ''}">${c.name}</button>`).join('')}</div>
    <div class="filter-bar"><label class="tog"><input type="checkbox" id="mine" ${filt.mine ? 'checked' : ''} ${(isF ? S.room : S.body) ? '' : 'disabled'}><span></span>${mineLabel}</label>
      <select id="sort"><option value="ai" ${filt.sort === 'ai' ? 'selected' : ''}>AI 추천순</option><option value="low" ${filt.sort === 'low' ? 'selected' : ''}>낮은 가격순</option><option value="pop" ${filt.sort === 'pop' ? 'selected' : ''}>후기 많은순</option></select></div>
    <p class="count">${list.length}개 상품</p>${list.length ? grid(list) : '<p class="empty">조건에 맞는 상품이 없어요</p>'}`;
}

// ── 4. 상품 상세 ─────────────────────────────────────────────
function detail(id) {
  const p = byId(id);
  if (!p) { location.hash = '#/home'; return; }
  const first = !S.viewed.includes(id);
  if (first) { S.viewed.push(id); learn(p, 'view'); }
  const liked = S.likes.includes(id);
  const inCmp = S.compare.includes(id);
  const mall = MALLS[p.mall];
  let ai = '';
  if (!isFurn(p)) {
    const f = sizeFor(p);
    if (f) {
      if (first) {
        S.stats.checks++;
        if (f.risk !== 'high') S.stats.saved++;
        save();
      }
      const cols = Object.keys(p.sizes[f.size]);
      const COL = { shoulder: '어깨', chest: '가슴단면', length: '총장', waist: '허리단면', thigh: '허벅지' };
      ai = `<section class="ai-box">
        <div class="ai-h"><i>${ICON.ruler}</i><h3>AI 사이즈 추천</h3><span class="badge ${RISK[f.risk].cls}">${RISK[f.risk].name}</span></div>
        <div class="ai-main"><div class="big-size">${f.size}</div><div><b>추천 확신도 ${f.conf}%</b><div class="meter"><span style="width:${f.conf}%"></span></div></div></div>
        <ul class="lines">${f.lines.map((l) => `<li>${l}</li>`).join('')}</ul>
        <table class="size-table"><tr><th>사이즈</th>${cols.map((c) => `<th>${COL[c]}</th>`).join('')}</tr>
        ${Object.entries(p.sizes).map(([s, v]) => `<tr class="${s === f.size ? 'hi' : ''}"><td>${s}${s === f.size ? ' ★' : ''}</td>${cols.map((c) => `<td>${v[c]}</td>`).join('')}</tr>`).join('')}</table>
        <p class="muted small">단위 cm · 키·몸무게로 추정한 값이라 실제와 다를 수 있어요.</p></section>`;
    } else ai = `<a class="ai-box empty-box" href="#/my/body"><b>체형을 입력하면 맞는 사이즈를 알려드려요</b><span>입력하기 →</span></a>`;
  } else {
    const r = roomFit(p);
    const dimsTxt = `가로 ${p.dims.w} × 깊이 ${p.dims.d} × 높이 ${p.dims.h}cm`;
    if (r) {
      const placed = S.placed.includes(id);
      ai = `<section class="ai-box">
        <div class="ai-h"><i>${ICON.sofa}</i><h3>내 공간에 맞을까?</h3><span class="badge ${ROOM_STATUS[r.status].cls}">${ROOM_STATUS[r.status].name}</span></div>
        <p class="dims">${dimsTxt}</p><p><b>${r.text}</b>${r.rot ? ' 90° 돌려 놓으면 더 잘 맞아요.' : ''}</p>
        ${floorPlan(p)}
        <div class="row-btns"><button class="btn line sm" data-place="${id}">${placed ? '내 방에서 빼기' : '내 방에 놓아보기'}</button><a class="btn line sm" href="#/my/room">방 크기 바꾸기</a></div>
        <p class="muted small">회색 = 내 방에 이미 놓은 가구 · 통로 70cm 기준</p></section>`;
    } else ai = `<section class="ai-box"><p class="dims">${dimsTxt}</p><a class="empty-box" href="#/my/room"><b>방 크기를 넣으면 들어가는지 계산해요</b><span>입력하기 →</span></a></section>`;
  }
  const tm = tasteMatch(p);
  const similar = rank(PRODUCTS.filter((x) => x.id !== id && x.cat === p.cat)).slice(0, 6);
  view.innerHTML = `${header('', true, `<a class="icon" href="#/compare" aria-label="비교함">${ICON.scale}${S.compare.length ? `<em>${S.compare.length}</em>` : ''}</a>`)}
    <div class="hero">${productArt(p)}</div>
    <section class="info">
      <p class="brand">${esc(p.brand)} <span class="mall ${p.mall}">${mall.name}</span> <span class="tag-ex">${p.real ? '실제 상품' : '예시 상품'}</span></p>
      <h2>${esc(p.name)}</h2>
      <p class="rating">★ ${p.rating} <span>후기 ${p.reviews.toLocaleString()}</span></p>
      <p class="price-big">${off(p) ? `<s>${won(p.price)}</s><b class="off">${off(p)}%</b>` : ''}<b>${won(price(p))}</b></p>
      <p class="ship">${mall.ship}</p>
      <div class="taste"><span>내 취향 일치</span><div class="meter"><span style="width:${tm}%"></span></div><b>${tm}%</b></div>
      ${p.spec ? `<table class="spec">${p.spec.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>` : ''}
      <p class="style-tags">${p.styles.map((s) => `<span>#${STYLES[s].name}</span>`).join('')}${p.fit ? `<span>#${{ slim: '슬림핏', regular: '레귤러핏', over: '오버핏' }[p.fit]}</span>` : ''}</p>
    </section>
    ${ai}${isFurn(p) ? ergoBox(p) : ''}
    <section class="row-btns pad"><button class="btn line" data-cmp="${id}">${inCmp ? '✓ 비교함에 담김' : '+ 비교함 담기'}</button><button class="btn line" data-ask="${id}">${ICON.ai} AI에게 물어보기</button></section>
    <section class="sec"><div class="sec-h"><h3>비슷한 상품 비교</h3></div>${rail(similar)}</section>
    <div class="buy-bar"><button class="like-big ${liked ? 'on' : ''}" data-like="${id}" aria-label="좋아요">${liked ? ICON.heartFill : ICON.heart}</button>
      <a class="buy" href="${buyUrl(p)}" target="_blank" rel="noopener" data-buy="${id}">${mall.name}에서 구매하기 ${ICON.ext}</a></div>`;
}

// 인체공학 분석 카드
function ergoBox(p) {
  if (!p.ergo) return '';
  if (!S.body) return `<a class="ai-box empty-box" href="#/my/body"><b>키를 입력하면 인체공학 분석을 해드려요</b><span>입력하기 →</span></a>`;
  const g = ergoFor(p);
  if (!g) return '';
  const s = g.s;
  return `<section class="ai-box ergo">
    <div class="ai-h"><i>${ICON.user}</i><h3>AI 인체공학 분석</h3><span class="badge ${VERDICT[g.grade].cls}">${g.score}점</span></div>
    <p class="ergo-sum">${g.summary}</p>
    ${ergoFigure(p)}
    <ul class="ergo-list">${g.items.map((it) => `<li><div class="ergo-row"><b>${it.label}</b><span class="badge ${VERDICT[it.v].cls}">${VERDICT[it.v].name}</span></div>
      <div class="ergo-vals"><span>이 상품 <b>${it.val}</b></span><span>나에게 맞는 값 <b>${it.ideal}</b></span></div><p>${it.tip}</p></li>`).join('')}</ul>
    <details class="ergo-body"><summary>내 신체 치수 (키 ${s.H}cm로 추정)</summary>
      <p>앉았을 때 무릎 뒤 높이 ${s.popliteal}cm · 엉덩이~무릎 뒤 ${s.buttockPop}cm · 앉은 팔꿈치 높이 ${s.sitElbow}cm · 어깨 너비 ${s.shoulderW}cm · 편하게 손 닿는 높이 ${s.reach}cm</p></details>
    <p class="muted small">키 대비 평균 신체 비율로 계산한 참고값이에요. ${p.real ? '상품 치수는 이케아 상품 페이지 기준이에요.' : '상품 치수는 예시예요.'}</p></section>`;
}

// ── 5. 비교 ──────────────────────────────────────────────────
function compare() {
  const list = S.compare.map(byId).filter(Boolean);
  if (!list.length) {
    view.innerHTML = `${header('쇼핑몰 비교')}<div class="empty-state"><i>${ICON.scale}</i><h3>비교함이 비어 있어요</h3><p>상품 상세에서 "비교함 담기"를 누르면<br>무신사·이케아 상품을 나란히 비교할 수 있어요.</p>
      ${S.likes.length >= 2 ? '<button class="btn" data-cmp-likes>좋아요한 상품으로 비교하기</button>' : '<a class="btn" href="#/home">상품 보러 가기</a>'}</div>`;
    return;
  }
  const best = rank(list)[0];
  const cheap = [...list].sort((a, b) => price(a) - price(b))[0];
  const mixed = new Set(list.map(isFurn)).size > 1 || new Set(list.map((p) => p.cat)).size > 1;
  const row = (label, fn) => `<tr><th>${label}</th>${list.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`;
  const fitCell = (p) => {
    if (isFurn(p)) { const r = roomFit(p); return r ? `<span class="badge ${ROOM_STATUS[r.status].cls}">${ROOM_STATUS[r.status].name}</span>` : `${p.dims.w}×${p.dims.d}`; }
    const f = sizeFor(p);
    return f ? `<b>${f.size}</b> · ${f.conf}%` : '-';
  };
  const riskCell = (p) => {
    if (isFurn(p)) return `${p.returnRate}%`;
    const f = sizeFor(p);
    return f ? `<span class="badge ${RISK[f.risk].cls}">${RISK[f.risk].name.replace('반품 위험 ', '')}</span>` : `${p.returnRate}%`;
  };
  view.innerHTML = `${header('쇼핑몰 비교', true, '<button class="text-btn" data-cmp-clear>비우기</button>')}
    <section class="verdict"><p class="eyebrow">AI 비교 결과</p><p>나에게 가장 잘 맞는 건 <b>${esc(best.name)}</b> (${MALLS[best.mall].name})<br>가장 저렴한 건 <b>${esc(cheap.name)}</b> ${won(price(cheap))}</p>${mixed ? '<p class="small" style="opacity:.6;margin-top:6px">종류가 다른 상품이 섞여 있어요. 같은 종류끼리 비교하면 더 정확해요.</p>' : ''}</section>
    <div class="cmp-wrap"><table class="cmp">
      <tr class="imgs"><th></th>${list.map((p) => `<td><div class="cmp-img" data-go="#/p/${p.id}">${productArt(p)}</div><button class="x" data-uncmp="${p.id}" aria-label="빼기">${ICON.close}</button>${p.id === best.id ? '<span class="crown">BEST</span>' : ''}</td>`).join('')}</tr>
      ${row('상품', (p) => `<b class="cmp-name">${esc(p.name)}</b>`)}
      ${row('쇼핑몰', (p) => `<span class="mall ${p.mall}">${MALLS[p.mall].name}</span>`)}
      ${row('가격', (p) => `<b>${won(price(p))}</b>${off(p) ? ` <span class="off">${off(p)}%</span>` : ''}`)}
      ${row('맞춤', fitCell)}
      ${row('반품 위험', riskCell)}
      ${list.some((p) => p.ergo) ? row('인체공학', (p) => { const g = ergoFor(p); return g ? `<span class="badge ${VERDICT[g.grade].cls}">${g.score}점</span>` : '-'; }) : ''}
      ${row('취향 일치', (p) => `${tasteMatch(p)}%`)}
      ${row('평점', (p) => `★ ${p.rating}<br><small>${p.reviews.toLocaleString()}</small>`)}
      ${row('배송', (p) => `<small>${MALLS[p.mall].ship}</small>`)}
      ${row('', (p) => `<a class="btn sm" href="${buyUrl(p)}" target="_blank" rel="noopener" data-buy="${p.id}">구매</a>`)}
    </table></div>
    <div class="pad"><button class="btn line full" data-ask-cmp>${ICON.ai} AI에게 어떤 걸 살지 물어보기</button></div>`;
}

// ── 6. AI 상담 ───────────────────────────────────────────────
function chat() {
  if (!S.chat.length) S.chat.push({ me: false, ...reply('안녕') });
  const msgs = S.chat.map(msg).join('');
  view.innerHTML = `${header('AI 쇼핑 상담', false, '<button class="text-btn" data-chat-clear>새 대화</button>')}
    <div class="chat" id="chat">${msgs}</div>
    <form class="chat-in" id="chat-form"><input id="chat-q" placeholder="예) 출근룩 5만원 이하 추천해줘" autocomplete="off"><button aria-label="보내기">${ICON.send}</button></form>`;
  const box = $('#chat');
  box.scrollTop = box.scrollHeight;
  scrollTo(0, document.body.scrollHeight);
}

function msg(m) {
  if (m.me) return `<div class="msg me"><p>${esc(m.text)}</p></div>`;
  const cards = m.cards?.length ? `<div class="rail mini">${m.cards.map((id) => byId(id)).filter(Boolean).map((p) => card(p)).join('')}</div>` : '';
  const chips = m.chips?.length ? `<div class="chips q">${m.chips.map((c) => `<button data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
  const act = m.action ? `<a class="btn sm" href="${m.action.href}">${m.action.label}</a>` : '';
  return `<div class="msg ai"><span class="ava">${ICON.ai}</span><div><p>${esc(m.text).replace(/\n/g, '<br>')}</p>${act}${cards}${chips}</div></div>`;
}

function ask(q) {
  q = q.trim();
  if (!q) return;
  if (q === '이 크기를 내 방으로 저장') {
    const last = [...S.chat].reverse().find((m) => m.saveRoom);
    if (last) { S.room = { name: '내 방', w: last.saveRoom.w, d: last.saveRoom.d }; S.chat.push({ me: true, text: q }, { me: false, text: `저장했어요! 이제 ${S.room.w}×${S.room.d}cm 기준으로 가구를 골라 드려요.`, chips: ['내 방에 맞는 소파', '책상 추천'] }); }
  } else {
    S.chat.push({ me: true, text: q }, { me: false, ...reply(q, chatCtx) });
  }
  S.chat = S.chat.slice(-40);
  save();
  chat();
}

// ── 7. 좋아요 ────────────────────────────────────────────────
function likes() {
  const list = S.likes.map(byId).filter(Boolean);
  view.innerHTML = `${header('좋아요', false, list.length >= 2 ? '<button class="text-btn" data-cmp-likes>비교하기</button>' : '')}
    ${list.length ? `<p class="count">${list.length}개 · 좋아요한 스타일을 AI가 학습해요</p>${grid(list)}` : `<div class="empty-state"><i>${ICON.heart}</i><h3>좋아요한 상품이 없어요</h3><p>하트를 누르면 취향을 학습해서<br>추천이 점점 정확해져요.</p><a class="btn" href="#/home">추천 보러 가기</a></div>`}`;
}

// ── 8. 마이 ──────────────────────────────────────────────────
function my(sub) {
  if (sub === 'body') return myBody();
  if (sub === 'room') return myRoom();
  const b = S.body;
  const d = bodyDims();
  const entries = Object.entries(S.taste);
  const max = Math.max(...entries.map(([, v]) => v), 1);
  const taste = entries.sort((a, b2) => b2[1] - a[1]).map(([k, v]) => `<div class="bar-row"><span>${STYLES[k].name}</span><div class="meter"><span style="width:${(v / max) * 100}%"></span></div><b>${v}</b></div>`).join('');
  const mins = S.stats.checks * 3;
  view.innerHTML = `${header('마이', false)}
    <section class="my-top"><div class="ava-big">${ICON.user}</div><div><h2>FITPICK 회원</h2><p class="muted">${topStyles().length ? topStyles().join(' · ') + ' 스타일' : '취향 학습 중'}</p></div></section>
    <section class="stats"><div><b>${S.stats.checks}</b><small>사이즈 확인</small></div><div><b>${S.stats.saved}</b><small>반품 걱정 덜기</small></div><div><b>${mins}분</b><small>고민 시간 절약</small></div></section>
    <section class="my-sec"><div class="sec-h"><h3>내 체형</h3><a href="#/my/body">수정</a></div>
      ${b ? `<p>${b.gender === 'f' ? '여성' : '남성'} · ${b.height}cm · ${b.weight}kg · ${PREF_NAME[b.pref]}</p><p class="muted small">추정 가슴둘레 ${d.chest}cm · 허리 ${d.waist}cm</p>` : '<p class="muted">아직 입력하지 않았어요</p>'}</section>
    <section class="my-sec"><div class="sec-h"><h3>내 공간</h3><a href="#/my/room">수정</a></div>
      ${S.room ? `<p>${esc(S.room.name)} · ${S.room.w}×${S.room.d}cm · 놓은 가구 ${S.placed.length}개</p>${floorPlan(null)}` : '<p class="muted">아직 입력하지 않았어요</p>'}</section>
    <section class="my-sec" id="taste"><div class="sec-h"><h3>AI가 학습한 내 취향</h3></div><div class="bars">${taste}</div>
      <p class="muted small">좋아요 +1.5 · 상품 구경 +0.3 · 구매 이동 +1 · 좋아요 취소 −1.5</p></section>
    <section class="premium ${S.premium ? 'on' : ''}"><p class="eyebrow">PREMIUM</p><h3>프리미엄 스타일링 구독</h3>
      <ul><li>매주 내 체형·취향 맞춤 코디 3세트</li><li>집 사진으로 가구 배치 컨설팅</li><li>제휴 쇼핑몰 추가 할인 쿠폰</li></ul>
      <button class="btn ${S.premium ? 'line' : 'white'}" data-premium>${S.premium ? '구독 중 · 해지하기' : '월 4,900원 · 1개월 무료 체험'}</button>
      <p class="small">시안용 화면이에요. 실제 결제는 일어나지 않아요.</p></section>
    <section class="my-sec links"><a href="${MALLS.musinsa.home}" target="_blank" rel="noopener">무신사 바로가기 ${ICON.ext}</a><a href="${MALLS.ikea.home}" target="_blank" rel="noopener">이케아 바로가기 ${ICON.ext}</a>
      <button data-reset>처음부터 다시 설정하기</button></section>`;
  if (sub === 'taste') setTimeout(() => $('#taste')?.scrollIntoView({ block: 'start' }), 0);
}

function myBody() {
  const b = S.body || { gender: 'm', height: 172, weight: 65, pref: 'regular' };
  view.innerHTML = `${header('내 체형')}
    <form class="form" id="body-form">
      <div class="seg" data-field="gender">${[['m', '남성'], ['f', '여성']].map(([v, n]) => `<button type="button" data-v="${v}" class="${b.gender === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="two"><label class="field">키(cm)<input name="height" type="number" inputmode="numeric" value="${b.height}" required></label>
      <label class="field">몸무게(kg)<input name="weight" type="number" inputmode="numeric" value="${b.weight}" required></label></div>
      <p class="label">선호 핏</p><div class="seg" data-field="pref">${Object.entries(PREF_NAME).map(([v, n]) => `<button type="button" data-v="${v}" class="${b.pref === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="label">정확히 알면 입력 (선택)</p>
      <div class="two"><label class="field">가슴둘레(cm)<input name="chest" type="number" inputmode="numeric" value="${b.chest || ''}" placeholder="자동 추정"></label>
      <label class="field">허리둘레(cm)<input name="waist" type="number" inputmode="numeric" value="${b.waist || ''}" placeholder="자동 추정"></label></div>
      <input type="hidden" name="gender" value="${b.gender}"><input type="hidden" name="pref" value="${b.pref}">
      <button class="btn full">저장</button></form>`;
}

function myRoom() {
  const r = S.room || { name: '내 방', w: 300, d: 350 };
  const placed = S.placed.map(byId).filter(Boolean);
  view.innerHTML = `${header('내 공간')}
    <form class="form" id="room-form">
      <div class="presets">${[['원룸 5평', 5], ['작은 방 3평', 3], ['거실 8평', 8]].map(([n, py]) => `<button type="button" data-py="${py}" data-n="${n.split(' ')[0]}">${n}</button>`).join('')}</div>
      <label class="field">공간 이름<input name="name" value="${esc(r.name)}"></label>
      <div class="two"><label class="field">가로(cm)<input name="w" type="number" inputmode="numeric" value="${r.w}" required></label>
      <label class="field">세로(cm)<input name="d" type="number" inputmode="numeric" value="${r.d}" required></label></div>
      <div id="room-plan">${planFor(r)}</div>
      <button class="btn full">저장</button></form>
    <section class="my-sec"><div class="sec-h"><h3>내 방에 놓은 가구</h3></div>
      ${placed.length ? placed.map((p) => `<div class="placed"><span data-go="#/p/${p.id}">${esc(p.name)} <small>${p.dims.w}×${p.dims.d}</small></span><button class="text-btn" data-place="${p.id}">빼기</button></div>`).join('') : '<p class="muted small">가구 상세에서 "내 방에 놓아보기"를 누르면 평면도에 쌓여요.</p>'}</section>`;
}

// ── 9. 검색 ──────────────────────────────────────────────────
let searchQ = '';
function search() {
  view.innerHTML = `<header class="sub-top search-top"><button class="icon" data-back aria-label="뒤로">${ICON.back}</button>
      <input id="sq" type="search" placeholder="상품, 브랜드, 스타일 검색" value="${esc(searchQ)}" autofocus></header>
    <div id="sres"></div>`;
  renderSearch();
  $('#sq').focus();
}
function renderSearch() {
  const q = searchQ.trim();
  const box = $('#sres');
  if (!q) {
    box.innerHTML = `<section class="pad"><p class="label">추천 검색어</p><div class="chips wrap">${['오버핏', '슬랙스', '니트', '소파', '책상', '수납', '린넨', '데님'].map((w) => `<button data-sq="${w}">${w}</button>`).join('')}</div></section>`;
    return;
  }
  const list = rank(PRODUCTS.filter((p) => [p.name, p.brand, MALLS[p.mall].name, CATS[p.cat].name, ...p.styles.map((s) => STYLES[s].name)].join(' ').includes(q)));
  box.innerHTML = `<p class="count">"${esc(q)}" ${list.length}개</p>${list.length ? grid(list) : ''}
    <div class="pad"><button class="btn line full" data-q-search="${esc(q)}">${ICON.ai} AI에게 "${esc(q)}" 물어보기</button>
    <div class="row-btns"><a class="btn line sm" href="${MALLS.musinsa.search(q)}" target="_blank" rel="noopener">무신사에서 검색</a><a class="btn line sm" href="${MALLS.ikea.search(q)}" target="_blank" rel="noopener">이케아에서 검색</a></div></div>`;
}

// ── 라우터 ───────────────────────────────────────────────────
function route() {
  const [, page = 'home', arg] = location.hash.split('/');
  if (!S.body && page !== 'start') { location.replace('#/start'); return; }
  document.body.dataset.mode = page;
  $$('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === ({ p: 'home', compare: 'home', search: 'home', start: '' }[page] ?? page)));
  $('#tabs').hidden = page === 'start' || page === 'p';
  ({ start: onboard, home, cat: () => category(arg), p: () => detail(arg), compare, chat, likes, my: () => my(arg), search }[page] || home)();
  if (page !== 'chat') scrollTo(0, 0);
}

function rerender() {
  const y = scrollY;
  route();
  scrollTo(0, y);
}

// ── 이벤트 ───────────────────────────────────────────────────
document.addEventListener('click', (e) => {
  if (document.body.dataset.mode === 'start' && onboardClick(e)) return;
  const t = e.target;
  const like = t.closest('[data-like]');
  if (like) {
    e.preventDefault(); e.stopPropagation();
    const id = like.dataset.like;
    const p = byId(id);
    if (S.likes.includes(id)) { S.likes = S.likes.filter((x) => x !== id); learn(p, 'unlike'); toast('좋아요 취소'); } else { S.likes.unshift(id); learn(p, 'like'); toast(`좋아요! ${p.styles.map((s) => STYLES[s].name).join('·')} 취향을 학습했어요`); }
    save(); rerender(); return;
  }
  const buy = t.closest('[data-buy]');
  if (buy) { learn(byId(buy.dataset.buy), 'buy'); return; } // 링크는 새 창으로 그대로 열려요
  if (t.closest('[data-back]')) { history.length > 1 ? history.back() : (location.hash = '#/home'); return; }
  const ht = t.closest('[data-htab]');
  if (ht) { homeTab = ht.dataset.htab; home(); return; }
  const kind = t.closest('[data-kind]');
  if (kind) { filt = { ...filt, kind: kind.dataset.kind, cat: 'all' }; location.hash = `#/cat/${filt.kind}`; return; }
  const cat = t.closest('[data-cat]');
  if (cat) { filt.cat = cat.dataset.cat; category(); return; }
  const cmp = t.closest('[data-cmp]');
  if (cmp) {
    const id = cmp.dataset.cmp;
    if (S.compare.includes(id)) S.compare = S.compare.filter((x) => x !== id);
    else { if (S.compare.length >= 3) S.compare.shift(); S.compare.push(id); toast('비교함에 담았어요 (최대 3개)'); }
    save(); rerender(); return;
  }
  const un = t.closest('[data-uncmp]');
  if (un) { S.compare = S.compare.filter((x) => x !== un.dataset.uncmp); save(); compare(); return; }
  if (t.closest('[data-cmp-clear]')) { S.compare = []; save(); compare(); return; }
  if (t.closest('[data-cmp-likes]')) { S.compare = S.likes.slice(0, 3); save(); location.hash = '#/compare'; return; }
  const place = t.closest('[data-place]');
  if (place) {
    const id = place.dataset.place;
    if (S.placed.includes(id)) S.placed = S.placed.filter((x) => x !== id); else { S.placed.push(id); toast('평면도에 놓았어요'); }
    save(); rerender(); return;
  }
  const askB = t.closest('[data-ask]');
  if (askB) { chatCtx = askB.dataset.ask; location.hash = '#/chat'; setTimeout(() => ask(`이거 ${isFurn(byId(chatCtx)) ? '앉으면 편할까? 인체공학적으로 알려줘' : '사이즈 맞을까?'}`), 0); return; }
  if (t.closest('[data-ask-cmp]')) { location.hash = '#/chat'; setTimeout(() => ask('비교함 상품 비교해줘'), 0); return; }
  const qb = t.closest('[data-q]');
  if (qb) { ask(qb.dataset.q); return; }
  const qs = t.closest('[data-q-search]');
  if (qs) { location.hash = '#/chat'; setTimeout(() => ask(qs.dataset.qSearch + ' 추천해줘'), 0); return; }
  if (t.closest('[data-chat-clear]')) { S.chat = []; chatCtx = null; save(); chat(); return; }
  const sq = t.closest('[data-sq]');
  if (sq) { searchQ = sq.dataset.sq; $('#sq').value = searchQ; renderSearch(); return; }
  if (t.closest('[data-premium]')) { S.premium = !S.premium; save(); toast(S.premium ? '프리미엄 체험을 시작했어요 (시안)' : '구독을 해지했어요'); my(); return; }
  if (t.closest('[data-reset]')) { if (confirm('체형·취향·공간·좋아요 기록을 모두 지울까요?')) { reset(); Object.assign(ob, { step: 0, picks: [] }); location.hash = '#/start'; } return; }
  // 마이 > 체형 / 공간 폼의 버튼들
  const seg = t.closest('.form .seg button');
  if (seg) { const f = seg.parentElement.dataset.field; $$('button', seg.parentElement).forEach((b) => b.classList.toggle('on', b === seg)); $(`.form [name=${f}]`).value = seg.dataset.v; return; }
  const py = t.closest('.form [data-py]');
  if (py) { const s = pyeongToCm(+py.dataset.py); const f = $('#room-form'); f.name.value = py.dataset.n; f.w.value = s; f.d.value = s; $('#room-plan').innerHTML = planFor({ w: s, d: s }); return; }
  const go = t.closest('[data-go]');
  if (go && !t.closest('a[href]')) { location.hash = go.dataset.go; }
});

document.addEventListener('input', (e) => {
  if (document.body.dataset.mode === 'start') return onboardInput(e);
  if (e.target.id === 'sq') { searchQ = e.target.value; renderSearch(); }
  if (e.target.form?.id === 'room-form' && ['w', 'd'].includes(e.target.name)) {
    const f = e.target.form;
    $('#room-plan').innerHTML = planFor({ w: +f.w.value || 100, d: +f.d.value || 100 });
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'mine') { filt.mine = e.target.checked; category(); }
  if (e.target.id === 'sort') { filt.sort = e.target.value; category(); }
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'chat-form') { const q = $('#chat-q').value; ask(q); return; }
  const v = Object.fromEntries(new FormData(f));
  if (f.id === 'body-form') {
    S.body = { gender: v.gender, height: +v.height, weight: +v.weight, pref: v.pref, chest: +v.chest || null, waist: +v.waist || null };
    save(); toast('체형을 저장했어요. 사이즈 추천이 바뀌어요'); location.hash = '#/my';
  }
  if (f.id === 'room-form') {
    S.room = { name: v.name || '내 방', w: Math.max(50, +v.w), d: Math.max(50, +v.d) };
    save(); toast('공간을 저장했어요'); location.hash = '#/my';
  }
});

// 하단 탭 아이콘
$$('#tabs a').forEach((a) => (a.querySelector('i').innerHTML = ICON[a.dataset.icon]));
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
