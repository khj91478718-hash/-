// 🍂 가을 추수 일러스트 (직접 그린 SVG)
// 첨부 그림처럼 납작한(flat) 도형 + 가을 색으로 그렸어요.

export const C = {
  gold: '#e9a93b', deep: '#d4862a', orange: '#d9692a', rust: '#b5482c', brown: '#6b3f22',
  straw: '#f3d48a', cream: '#f7ecd6', green: '#8aa05a', dgreen: '#5f7a3c', mauve: '#c99a8a', purple: '#77729a',
};

const svg = (vb, body, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

// ── 하단 탭 아이콘 ──────────────────────────────────────
export const ICON = {
  // 초가 농가
  home: svg('0 0 32 32', `
    <path d="M1 27c7-4 23-4 30 0v4H1z" fill="${C.gold}"/>
    <path d="M7 15h18v12H7z" fill="${C.cream}" stroke="${C.brown}" stroke-width="1.4"/>
    <path d="M3 17 16 5l13 12z" fill="${C.deep}"/><path d="M6 15 16 6l10 9" fill="none" stroke="${C.straw}" stroke-width="1.2"/>
    <path d="M14 20h4v7h-4z" fill="${C.brown}"/><path d="M9 19h3v3H9z" fill="${C.straw}"/>`),
  // 비료 포대
  calc: svg('0 0 32 32', `
    <path d="M10 10c-4 4-5 10-4 15 1 4 19 4 20 0 1-5 0-11-4-15z" fill="${C.straw}" stroke="${C.brown}" stroke-width="1.4"/>
    <path d="M12 6l4 4 4-4" fill="${C.straw}" stroke="${C.brown}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M11 10h10" stroke="${C.rust}" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="11" y="15" width="10" height="7" rx="1.5" fill="${C.cream}"/><path d="M13 18.5h6" stroke="${C.orange}" stroke-width="1.6"/>`),
  // 해 지는 언덕 (날씨·일정)
  plan: svg('0 0 32 32', `
    <circle cx="20" cy="11" r="6" fill="${C.orange}" opacity=".9"/>
    <path d="M0 24 9 13l7 8 5-4 11 8v7H0z" fill="${C.purple}"/>
    <path d="M0 25c9-4 22-4 32 0v7H0z" fill="${C.gold}"/>
    <path d="M3 28c8-2 17-2 26 0" stroke="${C.deep}" stroke-width="1.3" fill="none"/>`),
  // 고개 숙인 벼 이삭 (일기)
  diary: svg('0 0 32 32', `
    <path d="M12 26c-5-2-8-7-9-12 5 2 8 6 9 12z" fill="${C.green}"/>
    <path d="M13 31C12 20 14 9 20 6c4-2 7 2 7 8" fill="none" stroke="${C.deep}" stroke-width="1.8" stroke-linecap="round"/>
    ${grainsOn([[20, 6], [23, 5.5], [25.5, 7.5], [27, 10.5], [27.2, 14], [26.5, 17]], 2.2, C.gold).replace(/rx="2.2"/g, 'rx="2.6"')}`),
  // 허수아비 (피드)
  feed: svg('0 0 32 32', `
    <path d="M16 18v13" stroke="${C.brown}" stroke-width="2"/>
    <path d="M3 15h26" stroke="${C.brown}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M11 13.5h10l2.5 11h-15z" fill="${C.orange}"/><path d="M14 18h3v3h-3z" fill="${C.straw}"/>
    <circle cx="16" cy="10" r="3.6" fill="${C.straw}"/>
    <path d="M7.5 8.6c3-1.2 14-1.2 17 0-3 1-14 1-17 0z" fill="${C.rust}"/><path d="M12 8c0-3 2-5.5 4-5.5S20 5 20 8z" fill="${C.deep}"/>`),
  // 밀짚모자 (설정)
  settings: svg('0 0 32 32', `
    <ellipse cx="16" cy="20" rx="14" ry="5" fill="${C.straw}" stroke="${C.brown}" stroke-width="1.3"/>
    <path d="M9 19c0-7 3-11 7-11s7 4 7 11c-4 1.5-10 1.5-14 0z" fill="${C.gold}" stroke="${C.brown}" stroke-width="1.3"/>
    <path d="M9.3 16.5c4 1.3 9.4 1.3 13.4 0" stroke="${C.rust}" stroke-width="2.2" fill="none"/>`),
};

// ── 할 일 종류 아이콘 ────────────────────────────────────
export const TODO = {
  // 비구름 (주의)
  warn: svg('0 0 24 24', `
    <path d="M6 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 1.5A3.3 3.3 0 0 1 17 15z" fill="${C.purple}"/>
    <path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" stroke="#4d8ac0" stroke-width="1.8" stroke-linecap="round"/>`),
  // 해 (작업하기 좋은 날)
  good: svg('0 0 24 24', `
    <circle cx="12" cy="12" r="5" fill="${C.orange}"/>
    <g stroke="${C.gold}" stroke-width="2" stroke-linecap="round">
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g>`),
  // 낫 (작물별 할 일)
  task: svg('0 0 24 24', `
    <path d="M5 21 14 9" stroke="${C.brown}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M13 10c-2-4 1-8 6-8 3 0 4 2 3 3-1-1-3-1.5-5 0-2 1.5-3 3.5-4 5z" fill="#9aa0a6"/>`),
};

// ── 벼 이삭 알갱이 그리기 도우미 ──────────────────────────
function grainsOn(points, size, color) {
  return points.map(([x, y], i) => {
    const next = points[i + 1] || points[i - 1];
    const ang = Math.atan2(next[1] - y, next[0] - x) * 180 / Math.PI;
    return `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${size * 0.62}" transform="rotate(${ang.toFixed(0)} ${x} ${y})" fill="${color}"/>`;
  }).join('');
}

// 2차 베지어 곡선 위의 점 구하기
const qpt = (a, b, c, t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]];

// 벼 한 포기: h=키, bow=고개 숙인 정도(0~1), ripe=익은 정도(0~1)
function stalk(x, h, bow, ripe, lean) {
  const base = [x, 86];
  const top = [x + lean * 6, 86 - h];
  const stem = ripe > 0.5 ? C.deep : C.dgreen;
  const grain = ripe > 0.8 ? C.gold : ripe > 0.4 ? '#c9b24a' : '#a8b85a';
  let s = `<path d="M${base} Q${x + lean * 2},${86 - h * 0.5} ${top}" fill="none" stroke="${stem}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (bow > 0) {
    // 이삭: 꼭대기에서 아래로 휘어져요 (익을수록 더 많이 숙여요)
    const len = 22 + ripe * 10;
    const dir = lean >= 0 ? 1 : -1;
    const ctrl = [top[0] + dir * len * 0.7, top[1] - 6 + bow * 2];
    const end = [top[0] + dir * len * (1 - bow * 0.35), top[1] + bow * len * 0.95];
    s += `<path d="M${top} Q${ctrl} ${end}" fill="none" stroke="${stem}" stroke-width="1.4"/>`;
    const pts = [];
    for (let i = 1; i <= 9; i++) pts.push(qpt(top, ctrl, end, i / 9.3).map((v) => +v.toFixed(1)));
    s += grainsOn(pts.slice(1).map(([a, b]) => [a + dir * 2.2, b + 2.4]), 2.8 + ripe * 0.6, grain);
    s += grainsOn(pts, 3.1 + ripe * 0.7, grain);
  }
  return s;
}

function blade(x, h, dx, color) {
  return `<path d="M${x},86 Q${x + dx * 0.2},${86 - h * 0.6} ${x + dx},${86 - h}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`;
}

// ── 성장 단계 그림 (0 씨앗 → 4 수확) ──────────────────────
export function growth(level) {
  const soil = `<ellipse cx="50" cy="90" rx="40" ry="9" fill="#8a5a34"/><ellipse cx="50" cy="87" rx="34" ry="5" fill="#a8703f"/>`;
  let plant = '';
  if (level === 0) {
    plant = `<ellipse cx="50" cy="83" rx="6" ry="4" fill="${C.gold}"/><path d="M50 80q1-6 5-8" stroke="${C.green}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  } else if (level === 1) {
    plant = blade(50, 22, -10, C.green) + blade(50, 26, 9, C.green) + blade(50, 16, 2, C.dgreen);
  } else if (level === 2) {
    plant = [-14, -7, 0, 7, 14].map((d, i) => blade(50 + d * 0.4, 44 + (i % 2) * 10, d * 1.1, i % 2 ? C.dgreen : C.green)).join('');
  } else {
    const ripe = level === 3 ? 0.5 : 1;
    const bow = level === 3 ? 0.45 : 1;
    plant = [-16, 14].map((d) => blade(50 + d * 0.3, 34, d, level === 4 ? '#c9a24a' : C.green)).join('')
      + stalk(38, 48, bow, ripe, -1) + stalk(47, 58, bow, ripe, -0.4) + stalk(54, 62, bow, ripe, 0.5) + stalk(62, 50, bow, ripe, 1);
  }
  return svg('0 0 100 100', `${soil}<g class="sway">${plant}</g>`, 'growth');
}

// 빈 화면용 허수아비 (큰 그림)
export const SCARECROW = svg('0 0 120 120', `
  <ellipse cx="60" cy="112" rx="40" ry="6" fill="${C.gold}" opacity=".6"/>
  <path d="M60 62v50" stroke="${C.brown}" stroke-width="5"/>
  <path d="M14 54h92" stroke="${C.brown}" stroke-width="6" stroke-linecap="round"/>
  <path d="M14 54l-6 6M14 54l-7-2M106 54l6 6M106 54l7-2" stroke="${C.straw}" stroke-width="3" stroke-linecap="round"/>
  <path d="M44 50h32l8 40H36z" fill="${C.orange}"/><path d="M52 64h10v10H52z" fill="${C.straw}"/><path d="M70 72h7v7h-7z" fill="${C.rust}"/>
  <circle cx="60" cy="38" r="13" fill="${C.straw}"/>
  <circle cx="55" cy="37" r="1.8" fill="${C.brown}"/><circle cx="65" cy="37" r="1.8" fill="${C.brown}"/>
  <path d="M55 43q5 4 10 0" stroke="${C.brown}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M30 30c10-4 50-4 60 0-10 4-50 4-60 0z" fill="${C.rust}"/>
  <path d="M45 30c0-12 7-20 15-20s15 8 15 20z" fill="${C.deep}"/><path d="M45 25h30" stroke="${C.rust}" stroke-width="4"/>`, 'scarecrow');

// 하늘을 나는 새 떼
export const BIRDS = svg('0 0 60 20', `
  <g fill="none" stroke="${C.brown}" stroke-width="1.6" stroke-linecap="round">
    <path d="M2 8q4-4 7 0q3-4 7 0"/><path d="M22 4q3-3 5.5 0q2.5-3 5.5 0"/><path d="M40 10q4-4 7 0q3-4 7 0"/></g>`, 'birds');
