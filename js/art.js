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

// ── 새 탭 아이콘 ────────────────────────────────────────
// 달력 (벼 이삭이 그려진 달력)
ICON.cal = svg('0 0 32 32', `
  <rect x="3" y="6" width="26" height="23" rx="4" fill="${C.cream}" stroke="${C.brown}" stroke-width="1.5"/>
  <path d="M3 10a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v3H3z" fill="${C.orange}"/>
  <path d="M10 3v6M22 3v6" stroke="${C.brown}" stroke-width="2.2" stroke-linecap="round"/>
  <g fill="${C.gold}"><rect x="7" y="16" width="4" height="4" rx="1"/><rect x="14" y="16" width="4" height="4" rx="1"/><rect x="7" y="22" width="4" height="4" rx="1"/></g>
  <path d="M22 27c0-5 1-8 3-9" stroke="${C.deep}" stroke-width="1.4" fill="none"/>${grainsOn([[25, 17.5], [26.5, 19], [27, 21.2], [26.8, 23.4]], 1.5, C.deep)}`);
// 비서 (말풍선 + 새싹)
ICON.chat = svg('0 0 32 32', `
  <path d="M4 7a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H13l-6 5v-5H8a4 4 0 0 1-4-4z" fill="${C.gold}" stroke="${C.brown}" stroke-width="1.4"/>
  <path d="M16 19v-7" stroke="${C.dgreen}" stroke-width="2" stroke-linecap="round"/>
  <path d="M16 13c-1-3-4-4-6-3 1 3 4 4 6 3zM16 12c1-3 4-4 6-3-1 3-4 4-6 3z" fill="${C.green}"/>`);
// 크루 (밀짚모자 쓴 두 사람)
ICON.crew = svg('0 0 32 32', `
  <path d="M2 30c0-6 4-9 9-9s9 3 9 9z" fill="${C.orange}"/><path d="M13 30c0-6 4-9 9-9s9 3 9 9z" fill="${C.green}"/>
  <circle cx="11" cy="15" r="4.5" fill="${C.straw}"/><circle cx="22" cy="15" r="4.5" fill="#f1c48c"/>
  <ellipse cx="11" cy="11.5" rx="7" ry="2" fill="${C.gold}"/><path d="M7.5 11.5c0-3 1.5-5 3.5-5s3.5 2 3.5 5" fill="${C.gold}"/>
  <ellipse cx="22" cy="11.5" rx="7" ry="2" fill="${C.deep}"/><path d="M18.5 11.5c0-3 1.5-5 3.5-5s3.5 2 3.5 5" fill="${C.deep}"/>`);
ICON.bell = svg('0 0 32 32', `
  <path d="M8 22V14a8 8 0 0 1 16 0v8l3 3H5z" fill="${C.gold}" stroke="${C.brown}" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M13 27a3 3 0 0 0 6 0" fill="${C.brown}"/>`);
ICON.mic = svg('0 0 32 32', `
  <rect x="11" y="3" width="10" height="17" rx="5" fill="currentColor"/>
  <path d="M7 15a9 9 0 0 0 18 0M16 24v5M11 29h10" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
ICON.camera = svg('0 0 32 32', `
  <path d="M4 10a3 3 0 0 1 3-3h4l2-3h6l2 3h4a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="currentColor"/>
  <circle cx="16" cy="17" r="6" fill="${C.cream}"/><circle cx="16" cy="17" r="3.5" fill="currentColor"/>`);

// 농지 종류 그림: 논 / 밭 / 하우스
export const FIELD_ICON = {
  paddy: svg('0 0 32 32', `<rect x="2" y="14" width="28" height="15" rx="3" fill="#9cc3d6"/>
    <g stroke="${C.green}" stroke-width="2" stroke-linecap="round"><path d="M7 25v-6M7 21l-2-3M7 21l2-3M16 25v-6M16 21l-2-3M16 21l2-3M25 25v-6M25 21l-2-3M25 21l2-3"/></g>
    <path d="M2 14c5-3 23-3 28 0" stroke="${C.brown}" stroke-width="2" fill="none"/>`),
  field: svg('0 0 32 32', `<path d="M2 16c8-4 20-4 28 0v13H2z" fill="#a8703f"/>
    <g stroke="#7b4a26" stroke-width="2" fill="none"><path d="M3 21c8-2 18-2 26 0M3 26c8-2 18-2 26 0"/></g>
    <g fill="${C.green}"><circle cx="8" cy="17" r="2.5"/><circle cx="16" cy="16" r="2.5"/><circle cx="24" cy="17" r="2.5"/></g>`),
  house: svg('0 0 32 32', `<path d="M3 28V16a13 11 0 0 1 26 0v12z" fill="#dfe9ee" stroke="#7f98a6" stroke-width="1.5"/>
    <path d="M9 28V12M16 28V6M23 28V12" stroke="#9fb4bf" stroke-width="1.2"/>
    <g fill="${C.green}"><circle cx="9" cy="25" r="2.5"/><circle cx="16" cy="24" r="3"/><circle cx="23" cy="25" r="2.5"/></g>`),
};

// ── 일기 "오늘 한 일" 아이콘 (달력에도 작게 표시돼요) ──────────
export const ACT_ICON = {
  // 분무기 + 물방울
  water: svg('0 0 32 32', `
    <path d="M10 13h8v14a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" fill="#5aa0d8"/><path d="M10 18h8" stroke="#3d7fb5" stroke-width="1.5"/>
    <path d="M11 9h6l1 4h-8z" fill="${C.cream}" stroke="${C.brown}" stroke-width="1.2"/><path d="M17 10h5l1 2h-6" fill="${C.cream}" stroke="${C.brown}" stroke-width="1.2"/>
    <g fill="#5aa0d8"><path d="M26 9c1 2 2 3 2 4a2 2 0 0 1-4 0c0-1 1-2 2-4z"/><path d="M28 17c.8 1.5 1.5 2.3 1.5 3a1.5 1.5 0 0 1-3 0c0-.7.7-1.5 1.5-3z"/><path d="M23 15c.8 1.5 1.5 2.3 1.5 3a1.5 1.5 0 0 1-3 0c0-.7.7-1.5 1.5-3z"/></g>`),
  // 비료 포대
  fert: ICON.calc,
  // 등에 메는 약통 + 분사
  spray: svg('0 0 32 32', `
    <rect x="4" y="10" width="11" height="17" rx="3" fill="${C.green}" stroke="${C.dgreen}" stroke-width="1.4"/><rect x="6.5" y="7" width="6" height="4" rx="1" fill="${C.dgreen}"/>
    <path d="M13 24c4 0 6-2 8-6l4-5" stroke="${C.brown}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g fill="#9cc3d6"><circle cx="27" cy="9" r="1.4"/><circle cx="29" cy="12" r="1.2"/><circle cx="26" cy="6" r="1"/><circle cx="29.5" cy="7.5" r="1"/></g>`),
  // 햇빛이 비닐을 못 뚫어요 (멀칭)
  mulch: svg('0 0 32 32', `
    <circle cx="16" cy="6" r="4" fill="${C.orange}"/>
    <g stroke="${C.gold}" stroke-width="2" stroke-linecap="round"><path d="M9 9l2.5 6M16 12v5M23 9l-2.5 6"/></g>
    <path d="M2 20c5-3 9-3 14 0s9 3 14 0v3c-5 3-9 3-14 0s-9-3-14 0z" fill="#3b3a40"/>
    <path d="M2 24c5-3 9-3 14 0s9 3 14 0v6H2z" fill="#a8703f"/>
    <path d="M7 16l2 2M9 16l-2 2M23 16l2 2M25 16l-2 2" stroke="${C.rust}" stroke-width="1.6" stroke-linecap="round"/>`),
  // 뽑은 풀 (뿌리째)
  weed: svg('0 0 32 32', `
    <path d="M16 16V6M16 10c-3-3-7-3-8-1 3 2 6 2 8 1zM16 8c3-3 7-3 8-1-3 2-6 2-8 1z" fill="${C.green}" stroke="${C.dgreen}" stroke-width="1.3"/>
    <path d="M16 16c-1 4-4 6-6 8M16 16c1 4 3 7 6 8M16 16v10" stroke="#a8703f" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M4 22l4-4 4 4M20 22l4-4 4 4" stroke="${C.rust}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  // 모종 + 모종삽
  plant: svg('0 0 32 32', `
    <path d="M2 24c7-3 21-3 28 0v6H2z" fill="#a8703f"/>
    <path d="M11 24v-8M11 18c-3-1-5-4-5-6 3 0 5 3 5 6zM11 17c2-3 5-4 7-3-1 3-4 4-7 3z" fill="${C.green}" stroke="${C.dgreen}" stroke-width="1.2"/>
    <path d="M27 4l-5 9" stroke="${C.brown}" stroke-width="2.4" stroke-linecap="round"/><path d="M22 12l-3 7 6-3z" fill="#9aa0a6"/>`),
  // 가위 (순 따기)
  prune: svg('0 0 32 32', `
    <circle cx="8" cy="24" r="4" fill="none" stroke="${C.rust}" stroke-width="2.4"/><circle cx="18" cy="26" r="4" fill="none" stroke="${C.rust}" stroke-width="2.4"/>
    <path d="M11 21 26 5M15 23 27 9" stroke="#9aa0a6" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M24 18c2-3 5-3 6-2-1 3-4 4-6 2z" fill="${C.green}"/>`),
  // 지주 + 묶은 줄기
  stake: svg('0 0 32 32', `
    <path d="M9 30V5M23 30V5" stroke="${C.brown}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M16 30V8" stroke="${C.dgreen}" stroke-width="2"/><path d="M16 14c-3-2-5-1-6 0M16 20c3-2 5-1 6 0M16 10c2-2 4-2 5-1" stroke="${C.green}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M9 12h14M9 22h14" stroke="${C.straw}" stroke-width="1.6"/>`),
  // 낫 + 벼 이삭 (수확)
  harvest: svg('0 0 32 32', `
    <path d="M6 29 17 14" stroke="${C.brown}" stroke-width="3" stroke-linecap="round"/>
    <path d="M16 15c-3-6 1-12 9-12 4 0 6 3 5 4-2-1-5-2-8 0-3 2-4 5-6 8z" fill="#9aa0a6"/>
    <path d="M24 30c0-6 0-9 2-12" stroke="${C.deep}" stroke-width="1.4" fill="none"/>${grainsOn([[26.5, 17], [28, 18.6], [28.6, 21], [28.4, 23.4]], 1.7, C.gold)}`),
  // 돋보기 (살펴봤어요)
  look: svg('0 0 32 32', `
    <path d="M10 22c-4-4-3-12 4-14 1 7-1 11-4 14z" fill="${C.green}"/>
    <circle cx="17" cy="14" r="7" fill="rgba(255,255,255,.5)" stroke="${C.brown}" stroke-width="2.4"/><path d="M22 19l7 7" stroke="${C.brown}" stroke-width="3.4" stroke-linecap="round"/>`),
  // 벌레
  bug: svg('0 0 32 32', `
    <ellipse cx="16" cy="19" rx="7" ry="9" fill="${C.rust}"/><path d="M16 10v18" stroke="#3b2a1e" stroke-width="1.5"/>
    <circle cx="16" cy="9" r="4" fill="#3b2a1e"/><g fill="#3b2a1e"><circle cx="12.5" cy="17" r="1.5"/><circle cx="19.5" cy="21" r="1.5"/><circle cx="12.5" cy="23" r="1.2"/></g>
    <path d="M9 15l-4-2M9 20H4M9 25l-4 2M23 15l4-2M23 20h5M23 25l4 2M14 6l-2-3M18 6l2-3" stroke="#3b2a1e" stroke-width="1.5" stroke-linecap="round"/>`),
  // 장바구니 (농자재 샀어요)
  buy: svg('0 0 32 32', `
    <path d="M3 7h4l3 15h15l3-11H9" fill="none" stroke="${C.brown}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M10 11h17l-2.4 9H11.6z" fill="${C.gold}"/><circle cx="12" cy="27" r="2" fill="${C.brown}"/><circle cx="23" cy="27" r="2" fill="${C.brown}"/>`),
};

// 트랙터 (농기구 대여)
export const TRACTOR = svg('0 0 32 32', `
  <path d="M6 20V12h9l3 8z" fill="${C.orange}"/><path d="M15 12V6h-6v6" fill="none" stroke="${C.brown}" stroke-width="2"/>
  <rect x="18" y="16" width="10" height="6" rx="1.5" fill="${C.orange}"/><path d="M25 16v-4" stroke="${C.brown}" stroke-width="2"/>
  <circle cx="10" cy="23" r="6" fill="#3b2a1e"/><circle cx="10" cy="23" r="2.4" fill="${C.straw}"/>
  <circle cx="25" cy="25" r="4" fill="#3b2a1e"/><circle cx="25" cy="25" r="1.6" fill="${C.straw}"/>`);
// 방패 (날씨 대비 보호 작업)
export const SHIELD = svg('0 0 32 32', `
  <path d="M16 3 27 7v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" fill="${C.purple}"/>
  <path d="M11 16l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
