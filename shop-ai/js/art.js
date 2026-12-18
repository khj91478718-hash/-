// ④ 그림: 상품 이미지(SVG로 직접 그림)와 아이콘
//   실제 상품 사진을 쓰려면 data.js 상품에 img: '사진주소' 를 넣으면 그걸 보여줘요.

const dark = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * 0.78));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

const SHAPES = {
  tee: (c, s) => `<path d="M34 22 L22 28 L12 42 L22 48 L28 42 L28 82 L72 82 L72 42 L78 48 L88 42 L78 28 L66 22 Q50 32 34 22Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M40 23 Q50 29 60 23" fill="none" stroke="${s}" stroke-width="1.2"/>`,
  shirt: (c, s) => `<path d="M36 20 L22 27 L14 60 L23 62 L28 44 L28 84 L72 84 L72 44 L77 62 L86 60 L78 27 L64 20 L50 30Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 20 L44 32 L50 30 L56 32 L64 20" fill="none" stroke="${s}" stroke-width="1.2"/><line x1="50" y1="31" x2="50" y2="84" stroke="${s}" stroke-width="1"/>
    ${[40, 50, 60, 70].map((y) => `<circle cx="52.5" cy="${y}" r="1" fill="${s}"/>`).join('')}`,
  hoodie: (c, s) => `<path d="M36 26 L20 32 L10 70 L20 72 L28 50 L28 84 L72 84 L72 50 L80 72 L90 70 L80 32 L64 26Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 26 Q36 12 50 12 Q64 12 64 26 Q57 36 50 36 Q43 36 36 26Z" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    <path d="M38 62 H62 L60 74 H40Z" fill="none" stroke="${s}" stroke-width="1"/><line x1="46" y1="34" x2="45" y2="46" stroke="${s}"/><line x1="54" y1="34" x2="55" y2="46" stroke="${s}"/>`,
  knit: (c, s) => `<path d="M36 22 L20 28 L12 72 L22 74 L28 46 L28 84 L72 84 L72 46 L78 74 L88 72 L80 28 L64 22 Q50 30 36 22Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M38 22 Q50 32 62 22" fill="none" stroke="${s}" stroke-width="3"/><rect x="28" y="79" width="44" height="5" fill="${s}" opacity=".35"/>
    ${[36, 44, 52, 60, 68].map((x) => `<line x1="${x}" y1="36" x2="${x}" y2="78" stroke="${s}" stroke-width=".6" opacity=".5"/>`).join('')}`,
  jacket: (c, s) => `<path d="M36 22 L20 28 L12 70 L22 72 L28 46 L28 80 L72 80 L72 46 L78 72 L88 70 L80 28 L64 22 L50 26Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 22 L42 18 L50 26 L58 18 L64 22" fill="${c}" stroke="${s}" stroke-width="1.2"/><line x1="50" y1="26" x2="50" y2="80" stroke="${s}" stroke-width="1.4"/>
    <rect x="28" y="76" width="44" height="5" fill="${s}" opacity=".4"/><path d="M33 52 h10 M57 52 h10" stroke="${s}"/>`,
  coat: (c, s) => `<path d="M37 14 L22 20 L14 70 L23 72 L27 44 L25 92 L75 92 L73 44 L77 72 L86 70 L78 20 L63 14 L50 22Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M37 14 L42 34 L50 22 L58 34 L63 14" fill="none" stroke="${s}" stroke-width="1.2"/><line x1="50" y1="22" x2="52" y2="92" stroke="${s}"/>
    <circle cx="55" cy="46" r="1.4" fill="${s}"/><circle cx="55" cy="60" r="1.4" fill="${s}"/><path d="M31 62 h9 M60 62 h9" stroke="${s}"/>`,
  pants: (c, s) => `<path d="M30 14 H70 L74 88 H55 L50 38 L45 88 H26Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <line x1="30" y1="20" x2="70" y2="20" stroke="${s}"/><line x1="50" y1="20" x2="50" y2="38" stroke="${s}"/><path d="M34 22 Q38 30 42 22 M58 22 Q62 30 66 22" fill="none" stroke="${s}" stroke-width=".8"/>`,
  jeans: (c, s) => `<path d="M30 14 H70 L72 88 H54 L50 40 L46 88 H28Z" fill="${c}" stroke="${s}" stroke-width="1.2" stroke-linejoin="round"/>
    <line x1="30" y1="20" x2="70" y2="20" stroke="#d8a04a" stroke-dasharray="2 1.5"/><path d="M50 20 V40" stroke="#d8a04a" stroke-dasharray="2 1.5"/>
    <path d="M33 22 Q37 32 43 23 M57 23 Q63 32 67 22" fill="none" stroke="#d8a04a" stroke-width=".8" stroke-dasharray="2 1.5"/><circle cx="50" cy="17" r="1.3" fill="#d8a04a"/>`,
  sofa: (c, s) => `<rect x="12" y="34" width="76" height="30" rx="6" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    <rect x="8" y="46" width="14" height="28" rx="5" fill="${c}" stroke="${s}" stroke-width="1.2"/><rect x="78" y="46" width="14" height="28" rx="5" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    <rect x="22" y="54" width="56" height="18" rx="3" fill="${c}" stroke="${s}" stroke-width="1.2"/><line x1="40.5" y1="54" x2="40.5" y2="72" stroke="${s}"/><line x1="59.5" y1="54" x2="59.5" y2="72" stroke="${s}"/>
    <rect x="13" y="74" width="4" height="6" fill="#7a5c3e"/><rect x="83" y="74" width="4" height="6" fill="#7a5c3e"/>`,
  bed: (c, s) => `<rect x="10" y="30" width="16" height="50" rx="2" fill="#c9a77c" stroke="#8a6a45" stroke-width="1.2"/>
    <rect x="22" y="50" width="70" height="20" rx="2" fill="#c9a77c" stroke="#8a6a45" stroke-width="1.2"/><rect x="24" y="42" width="66" height="12" rx="4" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    <rect x="28" y="36" width="18" height="9" rx="4" fill="#fff" stroke="${s}"/><rect x="40" y="44" width="50" height="10" rx="3" fill="#9fb4c7" opacity=".8"/>
    <rect x="22" y="70" width="4" height="10" fill="#8a6a45"/><rect x="88" y="70" width="4" height="10" fill="#8a6a45"/>`,
  desk: (c, s) => `<rect x="10" y="40" width="80" height="6" rx="1" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    <rect x="14" y="46" width="4" height="36" fill="#555"/><rect x="82" y="46" width="4" height="36" fill="#555"/><rect x="58" y="46" width="22" height="16" fill="${c}" stroke="${s}"/>
    <line x1="64" y1="54" x2="74" y2="54" stroke="${s}"/><rect x="28" y="22" width="26" height="17" rx="1" fill="#222"/><rect x="39" y="39" width="4" height="2" fill="#222"/>`,
  table: (c, s) => `<ellipse cx="50" cy="40" rx="38" ry="10" fill="${c}" stroke="${s}" stroke-width="1.2"/><path d="M12 40 v3 a38 10 0 0 0 76 0 v-3" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    <rect x="47" y="50" width="6" height="30" fill="#555"/><ellipse cx="50" cy="82" rx="16" ry="4" fill="#555"/>`,
  chair: (c, s) => `<rect x="30" y="12" width="40" height="36" rx="10" fill="${c}" stroke="${s}" stroke-width="1.2"/>
    ${[38, 46, 54, 62].map((x) => `<line x1="${x}" y1="16" x2="${x}" y2="44" stroke="#666" stroke-width=".6"/>`).join('')}
    <rect x="26" y="52" width="48" height="10" rx="5" fill="${c}" stroke="${s}" stroke-width="1.2"/><rect x="48" y="62" width="4" height="14" fill="#444"/>
    <path d="M30 82 L50 76 L70 82 M50 76 L50 84" stroke="#444" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 50 h8 v-10 M78 50 h-8 v-10" stroke="#444" stroke-width="3" fill="none"/>`,
  shelf: (c, s) => `<rect x="30" y="8" width="40" height="80" fill="${c}" stroke="${s}" stroke-width="1.6"/>
    ${[28, 48, 68].map((y) => `<line x1="30" y1="${y}" x2="70" y2="${y}" stroke="${s}" stroke-width="1.6"/>`).join('')}<line x1="50" y1="8" x2="50" y2="88" stroke="${s}" stroke-width="1.6"/>
    <rect x="34" y="14" width="12" height="13" fill="#d7c3a5"/><rect x="54" y="52" width="12" height="15" fill="#9fb4c7"/><rect x="36" y="72" width="3" height="15" fill="#a55"/><rect x="40" y="70" width="3" height="17" fill="#557"/>`,
  drawer: (c, s) => `<rect x="12" y="26" width="76" height="50" fill="${c}" stroke="${s}" stroke-width="1.4"/>
    ${[42, 58].map((y) => `<line x1="12" y1="${y}" x2="88" y2="${y}" stroke="${s}"/>`).join('')}<line x1="50" y1="26" x2="50" y2="76" stroke="${s}"/>
    ${[34, 50, 66].map((y) => `<rect x="27" y="${y - 1}" width="8" height="2" fill="#555"/><rect x="65" y="${y - 1}" width="8" height="2" fill="#555"/>`).join('')}
    <rect x="14" y="76" width="4" height="6" fill="#555"/><rect x="82" y="76" width="4" height="6" fill="#555"/>`,
};

export function productArt(p) {
  if (p.img) return `<img src="${p.img}" alt="${p.name}" loading="lazy">`;
  const light = p.color.toLowerCase() === '#ffffff' || p.color.toLowerCase() === '#f2f2f2';
  const stroke = light ? '#b5b5b5' : dark(p.color);
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${p.name}">
    <rect width="100" height="100" fill="#f3f3f3"/><ellipse cx="50" cy="92" rx="34" ry="3" fill="#000" opacity=".06"/>
    ${SHAPES[p.shape](p.color, stroke)}</svg>`;
}

// UI 아이콘 (얇은 선, 무채색)
const ic = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ICON = {
  home: ic('<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>'),
  grid: ic('<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/>'),
  ai: ic('<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>'),
  heart: ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  heartFill: ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor"/>'),
  user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>'),
  search: ic('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  scale: ic('<path d="M12 4v16M5 8h14M5 8l-3 7h6zM19 8l-3 7h6zM8 20h8"/>'),
  back: ic('<path d="M15 5 8 12l7 7"/>'),
  close: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
  send: ic('<path d="M4 12 20 4l-6 16-3-7z"/>'),
  ruler: ic('<path d="M3 17 17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>'),
  sofa: ic('<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 12a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z"/><path d="M5 17v2M19 17v2"/>'),
  ext: ic('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  check: ic('<path d="m5 12 5 5 9-10"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  bag: ic('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
};
