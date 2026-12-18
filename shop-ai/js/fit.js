// ③ ⭐ 맞춤 추천 엔진
//   - 체형 맞춤 사이즈·핏 추천 (sizeFor)
//   - 공간 크기에 맞는 가구 매칭 (roomFit, floorPlan)
//   - 취향 학습 스타일 점수 (tasteMatch, rank)
import { S } from './store.js';
import { PRODUCTS, STYLES, CATS, isFurn } from './data.js';
import { ergoFor, bodySeg } from './ergo.js';

// ── 1. 체형 → 몸 치수 추정 ───────────────────────────────
// 키·몸무게만으로 가슴둘레·허리둘레를 대략 추정해요(직접 입력하면 그 값을 써요).
export function bodyDims(b = S.body) {
  if (!b) return null;
  const chest = b.chest || Math.round(0.42 * b.weight + 0.16 * b.height + 37);
  const waist = b.waist || Math.round(0.62 * b.weight + 0.1 * b.height + 20);
  return { chest, waist };
}

const USER_EASE = { slim: 4, regular: 8, loose: 12 }; // 내가 좋아하는 여유분(가슴 단면 cm)
const DESIGN_EASE = { slim: 4, regular: 8, over: 13 }; // 옷이 원래 의도한 여유분
const FIT_NAME = { slim: '슬림핏', regular: '레귤러핏', over: '오버핏' };
export const PREF_NAME = { slim: '딱 맞게', regular: '적당히', loose: '넉넉하게' };

// 결과: { size, conf(%), risk: 'low'|'mid'|'high', lines: [이유 문장], rows: 사이즈표 강조용 }
export function sizeFor(p, b = S.body) {
  if (!b || !p.sizes) return null;
  const d = bodyDims(b);
  const sizes = Object.keys(p.sizes);
  const top = p.cat !== 'bottom';
  let best;
  let target;
  if (top) {
    // 옷이 의도한 핏을 살리고, 내 취향(딱/적당/넉넉)만큼 더하거나 빼요
    const ease = DESIGN_EASE[p.fit] + (USER_EASE[b.pref] - USER_EASE.regular) * 0.5;
    target = d.chest / 2 + ease;
    best = pick(sizes, (s) => p.sizes[s].chest, target);
  } else {
    target = d.waist / 2 + { slim: 0, regular: 0.5, loose: 1.5 }[b.pref];
    best = pick(sizes, (s) => p.sizes[s].waist, target);
  }
  const chart = p.sizes[best.size];
  const conf = Math.max(52, Math.min(97, Math.round(97 - best.diff * 9)));
  const lines = [];
  lines.push(`키 ${b.height}cm · ${b.weight}kg, "${PREF_NAME[b.pref]}" 입는 걸 좋아하셔서 ${best.size}를 추천해요.`);
  if (top) {
    const room = Math.round((chart.chest * 2 - d.chest) * 10) / 10;
    lines.push(`${FIT_NAME[p.fit]} 제품이라 가슴 여유가 약 ${room}cm 생겨요.`);
    const sh = chart.shoulder - bodySeg(b).shoulderW;
    if (sh >= 5) lines.push(`어깨선이 약 ${sh}cm 내려오는 드롭숄더라 팔을 움직이기 편해요.`);
    else if (sh <= -1) lines.push(`어깨가 ${-sh}cm 좁아 팔을 들 때 당길 수 있어요.`);
    else lines.push(`어깨선이 어깨 끝에 딱 맞아요.`);
    const idealLen = Math.round(b.height * (p.cat === 'outer' && chart.length > 90 ? 0.61 : 0.4));
    const diff = chart.length - idealLen;
    if (diff >= 5) lines.push(`총장 ${chart.length}cm로 엉덩이를 덮는 긴 기장이에요.`);
    else if (diff <= -5) lines.push(`총장 ${chart.length}cm로 살짝 짧게 떨어져요(크롭 느낌).`);
    else lines.push(`총장 ${chart.length}cm로 키에 딱 맞는 기장이에요.`);
  } else {
    lines.push(`허리 단면 ${chart.waist}cm로 추정 허리(${d.waist}cm)에 맞아요.`);
    const idealLen = Math.round(b.height * 0.59);
    const cut = chart.length - idealLen;
    if (cut >= 4) lines.push(`총장이 ${cut}cm 정도 길어요. 롤업하거나 수선하면 좋아요.`);
    else if (cut <= -4) lines.push(`총장이 ${-cut}cm 정도 짧아 발목이 보여요.`);
    else lines.push(`총장 ${chart.length}cm로 기장 수선이 필요 없어요.`);
  }
  // 경계에 있으면 다른 사이즈도 안내
  const i = sizes.indexOf(best.size);
  const alt = best.signed > 0 ? sizes[i - 1] : sizes[i + 1];
  if (best.diff > 1.2 && alt) lines.push(`${best.signed > 0 ? '조금 더 딱 맞게' : '더 넉넉하게'} 입고 싶다면 ${alt}도 괜찮아요.`);
  const risk = conf >= 85 ? 'low' : conf >= 70 ? 'mid' : 'high';
  return { size: best.size, conf, risk, lines, alt };
}

function pick(sizes, val, target) {
  let best = null;
  for (const s of sizes) {
    const signed = val(s) - target;
    const diff = Math.abs(signed);
    if (!best || diff < best.diff) best = { size: s, diff, signed };
  }
  return best;
}

export const RISK = {
  low: { name: '반품 위험 낮음', cls: 'ok' },
  mid: { name: '반품 위험 보통', cls: 'mid' },
  high: { name: '반품 위험 높음', cls: 'bad' },
};

// ── 2. 공간 → 가구 매칭 ─────────────────────────────────
const AISLE = 70; // 사람이 지나갈 통로 최소 폭(cm)

export function roomFit(p, room = S.room) {
  if (!room || !p.dims) return null;
  const { w, d } = p.dims;
  const opts = [
    { w, d, rot: false },
    { w: d, d: w, rot: true },
  ].filter((o) => o.w <= room.w && o.d <= room.d);
  if (!opts.length) {
    return { ok: false, status: 'no', text: `방(${room.w}×${room.d})보다 커서 들어가지 않아요.` };
  }
  // 통로가 남는 방향을 우선
  const aisle = (o) => Math.max(room.w - o.w, room.d - o.d);
  opts.sort((a, b) => aisle(b) - aisle(a));
  const o = opts[0];
  const usedOthers = S.placed.filter((id) => id !== p.id).map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean)
    .reduce((s, x) => s + x.dims.w * x.dims.d, 0);
  const area = room.w * room.d;
  const free = Math.round((1 - (usedOthers + w * d) / area) * 100);
  const hasAisle = aisle(o) >= AISLE;
  const status = !hasAisle || free < 35 ? 'tight' : 'ok';
  const text = status === 'ok'
    ? `쏙 들어가요! 놓고 나도 바닥이 ${free}% 남아요.`
    : free < 35 ? `들어가지만 바닥이 ${Math.max(free, 0)}%만 남아 답답할 수 있어요.` : `들어가지만 통로(${AISLE}cm)가 부족해요.`;
  return { ok: true, status, rot: o.rot, free, text };
}

export const ROOM_STATUS = {
  ok: { name: '내 방에 쏙', cls: 'ok' },
  tight: { name: '빠듯해요', cls: 'mid' },
  no: { name: '안 들어가요', cls: 'bad' },
};

// 방 평면도(SVG): 이미 놓은 가구는 회색, 지금 보는 가구는 주황색
export function floorPlan(highlight, room = S.room) {
  if (!room) return '';
  const W = 300;
  const k = W / Math.max(room.w, room.d);
  const rw = room.w * k;
  const rd = room.d * k;
  const items = S.placed.filter((id) => !highlight || id !== highlight.id).map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean);
  if (highlight?.dims) items.push(highlight);
  // 벽을 따라 왼쪽→오른쪽으로 놓고, 넘치면 다음 줄로 (간단한 선반 배치)
  let x = 0;
  let y = 0;
  let rowH = 0;
  const rects = [];
  for (const it of items) {
    let { w, d } = it.dims;
    if (w > room.w && d <= room.w) [w, d] = [d, w];
    if (x + w > room.w) { x = 0; y += rowH + 10; rowH = 0; }
    rects.push({ it, x, y, w, d, over: y + d > room.d || w > room.w });
    x += w + 10;
    rowH = Math.max(rowH, d);
  }
  const g = rects.map((r) => {
    const hi = highlight && r.it.id === highlight.id;
    const fill = hi ? (r.over ? '#ff4d4f' : '#ff6a00') : '#cfcfcf';
    const label = CATS[r.it.cat].name.split('·')[0];
    return `<g><rect x="${r.x * k}" y="${r.y * k}" width="${r.w * k}" height="${r.d * k}" rx="3" fill="${fill}" fill-opacity="${hi ? 0.85 : 1}"/>
      <text x="${(r.x + r.w / 2) * k}" y="${(r.y + r.d / 2) * k + 4}" text-anchor="middle" font-size="10" fill="${hi ? '#fff' : '#555'}">${hi ? '이 상품' : label}</text></g>`;
  }).join('');
  return `<svg class="plan" viewBox="-14 -14 ${rw + 28} ${rd + 34}" role="img" aria-label="방 평면도">
    <rect x="0" y="0" width="${rw}" height="${rd}" fill="#fafafa" stroke="#111" stroke-width="3"/>
    <rect x="${rw - 40}" y="${rd - 2}" width="34" height="4" fill="#fff"/>
    <path d="M${rw - 40} ${rd} A34 34 0 0 1 ${rw - 6} ${rd - 34}" fill="none" stroke="#bbb" stroke-dasharray="3 3"/>
    ${g}
    <text x="${rw / 2}" y="${rd + 16}" text-anchor="middle" font-size="11" fill="#777">가로 ${room.w}cm × 세로 ${room.d}cm</text>
  </svg>`;
}

// 평 → 정사각형 가로세로(cm)
export const pyeongToCm = (n) => Math.round(Math.sqrt(n * 3.3058) * 100);

// ── 3. 취향 학습 ─────────────────────────────────────────
export function tasteMatch(p) {
  const t = S.taste;
  const max = Math.max(...Object.values(t), 0.0001);
  if (max < 0.5) return 70;
  const avg = p.styles.reduce((s, k) => s + t[k] / max, 0) / p.styles.length;
  return Math.round(55 + avg * 44);
}

export function topStyles(n = 2) {
  return Object.entries(S.taste).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => STYLES[k].name);
}

// 종합 점수: 취향 + 사이즈 확신도 + 방 맞춤 + 평점
export function score(p) {
  let s = tasteMatch(p);
  if (!isFurn(p)) {
    const f = sizeFor(p);
    if (f) s += (f.conf - 75) * 0.4;
  } else {
    const r = roomFit(p);
    if (r) s += r.status === 'ok' ? 12 : r.status === 'tight' ? 0 : -40;
    const g = ergoFor(p);
    if (g) s += (g.score - 75) * 0.3;
  }
  s += (p.rating - 4.5) * 10;
  return s;
}

export const rank = (list) => [...list].sort((a, b) => score(b) - score(a));

// 추천 이유 칩
export function reasons(p) {
  const out = [];
  const tm = tasteMatch(p);
  if (tm >= 85) out.push(`취향 ${tm}%`);
  if (!isFurn(p)) {
    const f = sizeFor(p);
    if (f) out.push(`${f.size} 추천`);
  } else {
    const r = roomFit(p);
    if (r) out.push(ROOM_STATUS[r.status].name);
    const g = ergoFor(p);
    if (g && g.score >= 85) out.push(`체형 ${g.score}점`);
  }
  return out;
}
