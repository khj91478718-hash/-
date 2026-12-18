// ⑦ ⭐ 인체공학 분석
//   키(성별)로 신체 치수를 추정하고, 가구 치수와 비교해서
//   "앉았을 때 발이 닿는지, 등이 기대지는지, 팔꿈치 높이가 맞는지" 등을 판정해요.
//   신체 비율은 인체측정학의 일반적인 키 대비 비율을 쓴 근사치예요.
import { S } from './store.js';

// ── 1. 키 → 신체 치수(cm) ─────────────────────────────────
export function bodySeg(b = S.body) {
  if (!b) return null;
  const H = b.height;
  const f = b.gender === 'f';
  const r = (v) => Math.round(v);
  return {
    H,
    popliteal: r(H * 0.245), // 오금 높이: 앉았을 때 무릎 뒤 ~ 바닥
    buttockPop: r(H * 0.28), // 엉덩이 ~ 무릎 뒤 길이(좌판 깊이 기준)
    buttockKnee: r(H * 0.335), // 엉덩이 ~ 무릎 앞
    sitHeight: r(H * 0.52), // 앉은키
    sitShoulder: r(H * 0.34), // 앉았을 때 어깨 높이(좌판 기준)
    sitElbow: r(H * 0.14), // 앉았을 때 팔꿈치 높이(좌판 기준)
    thigh: r(H * 0.085), // 허벅지 두께
    shoulderW: r(H * (f ? 0.245 : 0.26)), // 어깨 너비
    eye: r(H * 0.936), // 선 눈높이
    reach: r(H * 1.15), // 편하게 손이 닿는 높이
    reachMax: r(H * 1.3), // 까치발로 닿는 높이
  };
}

// 앉기 좋은 책상 높이: 좌판(오금 높이) + 앉은 팔꿈치 높이 + 여유 2cm
export const idealDesk = (s) => Math.round(s.popliteal + s.sitElbow + s.H * 0.02 + 2);

const SCORE = { good: 100, warn: 65, bad: 30 };
export const VERDICT = { good: { name: '잘 맞아요', cls: 'ok' }, warn: { name: '아쉬워요', cls: 'mid' }, bad: { name: '안 맞아요', cls: 'bad' } };

// 목표값과의 차이로 판정: |diff| ≤ good → good, ≤ warn → warn
const judge = (diff, good, warn) => (Math.abs(diff) <= good ? 'good' : Math.abs(diff) <= warn ? 'warn' : 'bad');

// ── 2. 가구별 체크 항목 ───────────────────────────────────
// 결과: { score, grade, summary, items: [{ label, val, ideal, v, tip }] }
export function ergoFor(p, b = S.body) {
  const e = p.ergo;
  const s = bodySeg(b);
  if (!e || !s) return null;
  const items = [];
  const add = (label, val, ideal, v, tip) => items.push({ label, val, ideal, v, tip });

  if (p.cat === 'sofa' || p.cat === 'chair') {
    // 좌판 높이
    if (Array.isArray(e.seatH)) {
      const [lo, hi] = e.seatH;
      const best = Math.min(hi, Math.max(lo, s.popliteal));
      const v = judge(best - s.popliteal, 2, 5);
      add('좌판 높이', `${lo}~${hi}cm 조절`, `${s.popliteal}cm`, v,
        v === 'good' ? `${best}cm로 맞추면 발바닥이 바닥에 딱 닿고 무릎이 90°가 돼요.`
          : best > s.popliteal ? `가장 낮춰도 ${best - s.popliteal}cm 높아요. 발받침을 쓰면 좋아요.` : `가장 높여도 ${s.popliteal - best}cm 낮아 무릎이 올라가요.`);
    } else {
      const target = p.cat === 'sofa' ? s.popliteal - 2 : s.popliteal; // 소파는 살짝 낮아도 편해요
      const d = e.seatH - target;
      const v = judge(d, 3, 6);
      add('좌판 높이', `${e.seatH}cm`, `${target}cm`, v,
        v === 'good' ? '발이 바닥에 편하게 닿아요.'
          : d > 0 ? `${d}cm 높아서 발끝이 뜨고 허벅지 뒤가 눌릴 수 있어요. 발받침(약 ${d}cm)을 추천해요.`
            : `${-d}cm 낮아서 무릎이 올라가고, 일어날 때 무릎·허리에 힘이 들어가요.`);
    }
    // 좌판 깊이 (등받이에 기댔을 때 무릎 뒤와 좌판 끝 사이 여유)
    const target = p.cat === 'sofa' ? s.buttockPop - 3 : s.buttockPop - 6;
    const d = e.seatD - target;
    const v = d > 0 ? judge(d, p.cat === 'sofa' ? 6 : 3, 12) : judge(d, 8, 14);
    add('좌판 깊이', `${e.seatD}cm`, `${target}cm 안팎`, v,
      v === 'good' ? '등받이에 기대도 무릎 뒤가 눌리지 않아요.'
        : d > 12 ? `${d}cm 깊은 라운지형이에요. 그냥 기대면 무릎 뒤가 좌판 끝에 걸려 엉덩이가 앞으로 미끄러져요. 등쿠션(두께 15cm 이상)을 대면 바르게 앉을 수 있고, 양반다리나 기대어 눕기엔 아주 편해요.` : d > 0 ? `${d}cm 깊어서 기대면 무릎 뒤가 좌판 끝에 걸려요. 허리 쿠션(두께 약 ${d}cm)을 대면 좋아요.`
          : `${-d}cm 얕아서 허벅지를 충분히 받쳐주지 못해요.`);
    // 팔걸이 높이
    if (e.armH) {
      const rel = e.armH - (Array.isArray(e.seatH) ? Math.min(e.seatH[1], Math.max(e.seatH[0], s.popliteal)) : e.seatH);
      const d2 = rel - s.sitElbow;
      const low = p.cat === 'sofa' && rel < 12; // 낮은 팔걸이 디자인
      const v2 = low ? 'warn' : judge(d2, 4, 8);
      add('팔걸이 높이', `좌판 위 ${rel}cm`, `${s.sitElbow}cm`, v2,
        low ? `좌판보다 ${rel}cm만 높은 낮은 팔걸이라 앉아서 팔을 올리기엔 ${-d2}cm 낮아요. 대신 누울 때 머리를 베기 좋은 높이예요.`
        : v2 === 'good' ? '팔꿈치를 올리면 어깨가 편하게 내려가요.' : d2 > 0 ? `${d2}cm 높아 팔을 올리면 어깨가 들려요.` : `${-d2}cm 낮아 팔을 올리면 몸이 기울어요.`);
    }
    // 소파: 누워서 쉴 수 있나
    if (p.cat === 'sofa' && e.seatW) {
      const lie = e.seatW - s.H;
      const v3 = lie >= -5 ? 'good' : lie >= -25 ? 'warn' : 'bad';
      add('누워 쉬기', `좌석 폭 ${e.seatW}cm`, `키 ${s.H}cm`, v3,
        v3 === 'good' ? '쭉 뻗고 누울 수 있어요.' : v3 === 'warn' ? '팔걸이에 머리·발을 걸치면 누울 수 있어요.' : '무릎을 굽혀야 누울 수 있어요.');
      if (e.support === 'pocket-hr') add('쿠션 지지력', '포켓스프링 + 고탄력 폼', '단단한 지지', 'good', '스프링이 하나씩 따로 움직여 체중을 고르게 받쳐요. 오래 앉아도 엉덩이가 덜 꺼져서 허리 부담이 적어요.');
      if (e.legH != null && e.legH < 5) add('바닥 틈', `다리 ${e.legH}cm`, '로봇청소기 약 10cm', 'warn', '바닥에 거의 붙어 있어 로봇청소기가 들어가지 못해요. 대신 흔들림 없이 안정적이에요.');
      const seats = Math.floor(e.seatW / 60);
      add('앉는 인원', `${seats}명 여유`, '1인당 60cm', 'good', `어깨 너비 ${s.shoulderW}cm 기준으로 ${seats}명이 팔이 닿지 않게 앉아요.`);
    }
  }

  if (p.cat === 'desk') {
    const ideal = idealDesk(s);
    const d = e.topH - ideal;
    const v = judge(d, 2, 5);
    add('상판 높이', `${e.topH}cm`, `${ideal}cm`, v,
      v === 'good' ? '타이핑할 때 팔꿈치가 90°로 편해요.'
        : d > 0 ? `${d}cm 높아요. 의자를 ${d}cm 올리고 발받침을 쓰면 어깨 결림을 막아요.` : `${-d}cm 낮아서 목·허리가 숙여져요. 모니터 받침을 추천해요.`);
    const knee = e.topH - (e.thick || 3) - (s.popliteal + s.thigh);
    const v2 = knee >= 4 ? 'good' : knee >= 0 ? 'warn' : 'bad';
    add('다리 공간', `상판 아래 ${e.topH - (e.thick || 3)}cm`, `${s.popliteal + s.thigh + 4}cm 이상`, v2,
      v2 === 'good' ? '다리를 꼬거나 움직여도 허벅지가 닿지 않아요.' : '앉으면 허벅지가 상판 아래에 닿을 수 있어요.');
    if (p.shape === 'table') {
      add('식탁 인원', `지름 ${p.dims.w}cm`, '1인당 60cm', p.dims.w >= 80 ? 'good' : 'warn', `${Math.max(1, Math.round((Math.PI * p.dims.w) / 60))}명까지 둘러앉을 수 있어요.`);
    } else {
      const v3 = p.dims.d >= 60 ? 'good' : p.dims.d >= 50 ? 'warn' : 'bad';
      add('모니터 거리', `깊이 ${p.dims.d}cm`, '60cm 이상', v3, v3 === 'good' ? '모니터를 눈에서 50~70cm 떨어뜨릴 수 있어요.' : '모니터가 눈에 너무 가까워요. 모니터 암을 추천해요.');
    }
  }

  if (p.cat === 'bed') {
    const extra = e.len - s.H;
    const v = extra >= 15 ? 'good' : extra >= 5 ? 'warn' : 'bad';
    add('침대 길이', `${e.len}cm`, `${s.H + 15}cm 이상`, v,
      v === 'good' ? '베개를 베고 쭉 뻗어도 발이 남아요.' : v === 'warn' ? '딱 맞아요. 베개를 베면 발끝이 끝에 닿아요.' : '발이 밖으로 나가요. 더 긴 침대를 추천해요.');
    const per = e.width >= 140 ? e.width / 2 : e.width;
    const need = s.shoulderW + 30;
    const v2 = per >= need ? 'good' : per >= s.shoulderW + 15 ? 'warn' : 'bad';
    add('뒤척일 폭', `${e.width >= 140 ? '1인당 ' : ''}${Math.round(per)}cm`, `${need}cm 이상`, v2,
      v2 === 'good' ? `어깨 너비(${s.shoulderW}cm)보다 넉넉해서 편하게 뒤척여요.` : '돌아누우면 빠듯할 수 있어요.');
    const d3 = e.topH - s.popliteal;
    const v3 = judge(d3, 5, 10);
    add('매트리스 높이', `${e.topH}cm`, `${s.popliteal}cm 안팎`, v3,
      v3 === 'good' ? '걸터앉았다 일어나기 편한 높이예요.' : d3 > 0 ? '걸터앉으면 발이 살짝 떠요.' : '낮아서 일어날 때 무릎에 힘이 들어가요.');
  }

  if (p.cat === 'storage') {
    const top = e.topReach || p.dims.h;
    const v = top <= s.reach ? 'good' : top <= s.reachMax ? 'warn' : 'bad';
    add('맨 위 칸', `${top}cm`, `${s.reach}cm 이하`, v,
      v === 'good' ? '맨 위 칸까지 편하게 손이 닿아요.' : v === 'warn' ? '맨 위 칸은 까치발을 들어야 해요.' : '발판이 있어야 맨 위 칸에 닿아요.');
    const lo = Math.round(s.H * 0.45);
    const hi = Math.round(s.H * 0.8);
    const easy = (e.shelves || []).filter((y) => y >= lo && y <= hi && y < p.dims.h).length + (p.dims.h >= lo && p.dims.h <= hi && e.surface ? 1 : 0);
    add('허리 안 굽히는 칸', `${easy}칸`, `${lo}~${hi}cm 높이`, easy >= 1 ? 'good' : 'warn',
      easy >= 1 ? `자주 쓰거나 무거운 물건은 ${lo}~${hi}cm 높이 칸에 두면 허리를 굽히지 않아요.` : `편한 높이(${lo}~${hi}cm)에 칸이 없어 허리를 굽혀야 해요. 가벼운 물건 위주로 넣으세요.`);
    if (e.surface) {
      const d = p.dims.h - Math.round(s.H * 0.5);
      const v3 = judge(d, 8, 15);
      add('상판 활용', `${p.dims.h}cm`, `${Math.round(s.H * 0.5)}cm 안팎`, v3, v3 === 'good' ? '위에 물건을 올리고 쓰기 좋은 높이예요.' : '상판을 쓰기엔 높이가 조금 어색해요.');
    }
  }

  if (!items.length) return null;
  const score = Math.round(items.reduce((a, it) => a + SCORE[it.v], 0) / items.length);
  const grade = score >= 85 ? 'good' : score >= 65 ? 'warn' : 'bad';
  const bad = items.filter((it) => it.v !== 'good');
  const summary = !bad.length ? `키 ${s.H}cm 체형에 모든 항목이 잘 맞아요.` : `${bad.map((it) => it.label).join(', ')}만 신경 쓰면 돼요.`;
  return { score, grade, summary, items, s };
}

// ── 3. 옆모습 그림: 내 체형의 사람이 가구에 앉거나 눕거나 서 있는 모습 ──
const BODY = '#1f1f1f';
const RED = '#ff3b30';

export function ergoFigure(p, b = S.body) {
  const e = p.ergo;
  const s = bodySeg(b);
  if (!e || !s) return '';
  if (p.cat === 'sofa' || p.cat === 'chair') return seated(p, s, false);
  if (p.cat === 'desk') return seated(p, s, true);
  if (p.cat === 'bed') return lying(p, s);
  if (p.cat === 'storage') return standing(p, s);
  return '';
}

function frame(minX, maxX, maxY, inner, legend) {
  const pad = 12;
  const w = maxX - minX + pad * 2;
  const h = maxY + pad * 2 + 14;
  return `<svg class="ergo-fig" viewBox="${minX - pad} ${-maxY - pad} ${w} ${h}" role="img" aria-label="인체공학 옆모습">
    <line x1="${minX - pad}" y1="0" x2="${maxX + pad}" y2="0" stroke="#bbb" stroke-width="1"/>
    ${inner}
    <text x="${minX}" y="${pad + 8}" font-size="${Math.max(7, w / 42)}" fill="#888">${legend}</text></svg>`;
}

// y는 위로 갈수록 +, SVG는 아래로 +라서 -y로 그려요
const L = (x1, y1, x2, y2, w, c = BODY, extra = '') => `<line x1="${x1}" y1="${-y1}" x2="${x2}" y2="${-y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const dim = (x1, y1, x2, y2, label, c = '#ff6a00') => `${L(x1, y1, x2, y2, 0.8, c, 'stroke-dasharray="3 2"')}<text x="${(x1 + x2) / 2 + 2}" y="${-(y1 + y2) / 2 - 2}" font-size="6" fill="${c}">${label}</text>`;

function seated(p, s, desk) {
  const e = p.ergo;
  // 의자 좌판 높이: 소파/의자는 상품값, 책상은 내 몸에 맞는 의자를 가정
  const seatH = desk ? s.popliteal : Array.isArray(e.seatH) ? Math.min(e.seatH[1], Math.max(e.seatH[0], s.popliteal)) : e.seatH;
  const seatD = desk ? s.buttockPop - 6 : e.seatD;
  const backTop = desk ? seatH + 45 : (e.backH || p.dims.h);
  const color = desk ? '#cfcfcf' : p.color;
  const stroke = '#888';
  // 가구(x: 0=좌판 앞, + 방향=등받이)
  let furn = `<rect x="0" y="${-seatH}" width="${seatD}" height="${desk ? 5 : 14}" rx="3" fill="${color}" stroke="${stroke}"/>
    <rect x="${seatD}" y="${-backTop}" width="${desk ? 5 : 16}" height="${backTop - seatH + (desk ? 5 : 14)}" rx="4" fill="${color}" stroke="${stroke}"/>`;
  if (desk) furn += `<line x1="${seatD / 2}" y1="${-seatH + 5}" x2="${seatD / 2}" y2="0" stroke="#999" stroke-width="3"/><line x1="${seatD / 2 - 18}" y1="-1" x2="${seatD / 2 + 18}" y2="-1" stroke="#999" stroke-width="3"/>`;
  else furn += `<rect x="0" y="${-(seatH - 14)}" width="${seatD + 16}" height="${seatH - 14 - 4}" fill="${color}" stroke="${stroke}" opacity=".85"/><rect x="2" y="-4" width="4" height="4" fill="#7a5c3e"/><rect x="${seatD + 8}" y="-4" width="4" height="4" fill="#7a5c3e"/>`;
  if (!desk && e.armH) furn += `<rect x="4" y="${-e.armH}" width="${seatD - 4}" height="6" rx="3" fill="none" stroke="${stroke}" stroke-dasharray="3 2"/>`;

  // 사람: 엉덩이 위치 — 좌판이 깊으면 등받이에 못 닿고 앞쪽에 앉아요
  const gap = Math.max(0, seatD - s.buttockPop);
  const xb = seatD - gap; // 엉덩이 뒤
  const xKnee = xb - s.buttockKnee + 4;
  const ySeat = seatH;
  const yThigh = ySeat + s.thigh / 2;
  const hipX = xb - 10;
  const lw = s.H * 0.07;
  let footX;
  let footY;
  if (seatH > s.popliteal) { footX = xKnee; footY = seatH - s.popliteal; } else {
    footY = 0;
    footX = xKnee - Math.sqrt(Math.max(0, s.popliteal ** 2 - seatH ** 2));
  }
  const shoulderY = ySeat + s.sitShoulder;
  const shoulderX = hipX + (gap > 4 ? 6 : 2);
  const headR = s.H * 0.062;
  const headY = ySeat + s.sitHeight - headR;
  const elbowY = ySeat + s.sitElbow;
  const elbowX = shoulderX - 4;
  const handX = elbowX - s.H * 0.16;
  let person = L(hipX, yThigh, xKnee, yThigh, lw) + L(xKnee, yThigh, footX, footY + 2, lw * 0.85) + L(footX, footY + 2, footX - 12, footY + 2, lw * 0.6)
    + L(hipX, yThigh, shoulderX, shoulderY, lw * 1.25) + `<circle cx="${shoulderX - 2}" cy="${-headY}" r="${headR}" fill="${BODY}"/>`
    + L(shoulderX, shoulderY - 2, elbowX, elbowY, lw * 0.7) + L(elbowX, elbowY, handX, elbowY + 2, lw * 0.6);
  person = `<g opacity=".88">${person}</g>`;

  let marks = '';
  if (!desk && seatH > s.popliteal + 3) marks += dim(footX - 6, 0, footX - 6, footY, `발 뜸 ${seatH - s.popliteal}cm`, RED);
  if (!desk && gap > 4) marks += dim(xb, ySeat + 20, seatD, ySeat + 20, `등 틈 ${gap}cm`, RED);
  let deskSvg = '';
  let minX = Math.min(footX - 16, handX - 6);
  if (desk) {
    const front = Math.min(xKnee - 6, handX + 8);
    const depth = p.dims.d;
    const top = e.topH;
    deskSvg = `<rect x="${front - depth}" y="${-top}" width="${depth}" height="${e.thick || 3}" fill="${p.color}" stroke="#888"/>
      <line x1="${front - depth + 4}" y1="${-top}" x2="${front - depth + 4}" y2="0" stroke="#666" stroke-width="3"/><line x1="${front - 4}" y1="${-top}" x2="${front - 4}" y2="0" stroke="#666" stroke-width="3"/>`;
    const ideal = idealDesk(s);
    marks += dim(front - depth - 4, ideal, front + 2, ideal, `팔꿈치 맞춤 ${ideal}cm`, '#0a8f4f');
    if (Math.abs(top - ideal) > 2) marks += `<text x="${front - depth}" y="${-top - 4}" font-size="6" fill="${RED}">상판 ${top}cm</text>`;
    minX = Math.min(minX, front - depth - 8);
  }
  const maxY = Math.max(backTop, headY + headR) + 4;
  return frame(minX, seatD + 20, maxY, furn + deskSvg + person + marks, `키 ${s.H}cm 기준 옆모습`);
}

function lying(p, s) {
  const e = p.ergo;
  const len = e.len;
  const top = e.topH;
  const color = '#c9a77c';
  const furn = `<rect x="-10" y="${-(top + 40)}" width="10" height="${top + 40}" rx="2" fill="${color}" stroke="#8a6a45"/>
    <rect x="0" y="${-(top - 18)}" width="${len}" height="${top - 22}" fill="${color}" stroke="#8a6a45"/>
    <rect x="0" y="${-top}" width="${len}" height="18" rx="5" fill="${p.color}" stroke="#999"/>
    <rect x="4" y="${-top - 8}" width="30" height="9" rx="4" fill="#fff" stroke="#999"/>`;
  const y = top + s.H * 0.042;
  const headR = s.H * 0.062;
  const x0 = 8;
  const lw = s.H * 0.07;
  const feet = x0 + s.H;
  const person = `<g opacity=".88"><circle cx="${x0 + headR}" cy="${-(y + 2)}" r="${headR}" fill="${BODY}"/>
    ${L(x0 + headR * 2, y, x0 + s.H * 0.5, y, lw * 1.3)}${L(x0 + s.H * 0.5, y, feet - 6, y, lw * 0.9)}${L(feet - 6, y, feet - 4, y + 10, lw * 0.6)}</g>`;
  const over = feet - len;
  const marks = over > 0 ? dim(len, y + 16, feet, y + 16, `발 나옴 ${Math.round(over)}cm`, RED) : dim(feet, y + 16, len, y + 16, `여유 ${Math.round(-over)}cm`, '#0a8f4f');
  return frame(-14, Math.max(len, feet) + 4, top + 45, furn + person + marks, `키 ${s.H}cm 기준 옆모습`);
}

function standing(p, s) {
  const e = p.ergo;
  const h = p.dims.h;
  const d = p.dims.d;
  const shelves = e.shelves || [0, h];
  const furn = `<rect x="0" y="${-h}" width="${d}" height="${h}" fill="${p.color}" stroke="#999"/>
    ${shelves.map((y) => `<line x1="0" y1="${-y}" x2="${d}" y2="${-y}" stroke="#999"/>`).join('')}`;
  const x = -34;
  const lw = s.H * 0.07;
  const headR = s.H * 0.062;
  const shoulder = s.H * 0.818;
  const hip = s.H * 0.53;
  const top = e.topReach || h;
  const reachTop = Math.min(top, s.reachMax);
  const handY = Math.max(reachTop, shoulder - 10);
  const person = `<g opacity=".88"><circle cx="${x}" cy="${-(s.H - headR)}" r="${headR}" fill="${BODY}"/>
    ${L(x, shoulder, x, hip, lw * 1.25)}${L(x, hip, x - 4, 2, lw * 0.9)}${L(x, hip, x + 4, 2, lw * 0.9)}
    ${L(x + 2, shoulder - 2, 4, handY, lw * 0.6)}</g>`;
  const marks = dim(-60, s.reach, d + 6, s.reach, `편한 손 높이 ${s.reach}cm`, '#0a8f4f')
    + (top > s.reach ? dim(d + 4, s.reach, d + 4, top, `${top - s.reach}cm 더 높음`, RED) : '');
  return frame(-64, d + 40, Math.max(h, s.reach, s.H) + 6, furn + person + marks, `키 ${s.H}cm 기준 옆모습`);
}
