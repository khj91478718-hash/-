// ① 상품·쇼핑몰·취향 데이터
// ───────────────────────────────────────────────────────────
// ★ 실제 상품 링크를 넣는 곳 ★
//   각 상품의 url: '' 칸에 무신사/이케아 상품 페이지 주소를 붙여 넣으세요.
//   비워 두면 해당 쇼핑몰의 "검색 결과" 페이지(q 값으로 검색)로 연결돼요.
//   (지금 상품들은 시안용 "예시 상품"이에요. 가격·치수도 예시예요.)
// ───────────────────────────────────────────────────────────

export const MALLS = {
  musinsa: {
    name: '무신사',
    short: 'MUSINSA',
    home: 'https://www.musinsa.com/',
    search: (q) => `https://www.musinsa.com/search/goods?keyword=${encodeURIComponent(q)}`,
    ship: '무료배송 · 1~2일',
  },
  ikea: {
    name: '이케아',
    short: 'IKEA',
    home: 'https://www.ikea.com/kr/ko/',
    search: (q) => `https://www.ikea.com/kr/ko/search/?q=${encodeURIComponent(q)}`,
    ship: '배송비 별도 · 3~7일',
  },
};

// 취향(스타일) 태그: 옷·가구 모두 같은 태그를 써서 취향을 한 번에 학습해요
export const STYLES = {
  minimal: { name: '미니멀', desc: '깔끔한 무채색' },
  casual: { name: '캐주얼', desc: '편하고 데일리한' },
  street: { name: '스트릿', desc: '오버핏·그래픽' },
  classic: { name: '클래식', desc: '셔츠·코트·단정한' },
  natural: { name: '내추럴', desc: '우드·린넨·베이지' },
  modern: { name: '모던', desc: '선이 또렷한·도시적' },
};

export const CATS = {
  top: { name: '상의', kind: 'cloth' },
  outer: { name: '아우터', kind: 'cloth' },
  bottom: { name: '바지', kind: 'cloth' },
  sofa: { name: '소파', kind: 'furn' },
  bed: { name: '침대', kind: 'furn' },
  desk: { name: '책상·테이블', kind: 'furn' },
  chair: { name: '의자', kind: 'furn' },
  storage: { name: '수납·선반', kind: 'furn' },
};

// 사이즈표: 상의 = 어깨/가슴단면/총장, 바지 = 허리단면/총장/허벅지단면 (cm)
const TEE = { S: { shoulder: 46, chest: 52, length: 68 }, M: { shoulder: 48, chest: 55, length: 70 }, L: { shoulder: 50, chest: 58, length: 72 }, XL: { shoulder: 52, chest: 61, length: 74 } };
const OVER = { S: { shoulder: 52, chest: 58, length: 70 }, M: { shoulder: 54, chest: 61, length: 72 }, L: { shoulder: 56, chest: 64, length: 74 }, XL: { shoulder: 58, chest: 67, length: 76 } };
const SLIM = { S: { shoulder: 43, chest: 49, length: 66 }, M: { shoulder: 45, chest: 52, length: 68 }, L: { shoulder: 47, chest: 55, length: 70 }, XL: { shoulder: 49, chest: 58, length: 72 } };
const COAT = { S: { shoulder: 47, chest: 56, length: 104 }, M: { shoulder: 49, chest: 59, length: 107 }, L: { shoulder: 51, chest: 62, length: 110 }, XL: { shoulder: 53, chest: 65, length: 113 } };
const JKT = { S: { shoulder: 50, chest: 58, length: 64 }, M: { shoulder: 52, chest: 61, length: 66 }, L: { shoulder: 54, chest: 64, length: 68 }, XL: { shoulder: 56, chest: 67, length: 70 } };
const PANTS = { S: { waist: 37, length: 100, thigh: 30 }, M: { waist: 40, length: 102, thigh: 32 }, L: { waist: 43, length: 104, thigh: 34 }, XL: { waist: 46, length: 106, thigh: 36 } };
const WIDE = { S: { waist: 37, length: 102, thigh: 34 }, M: { waist: 40, length: 104, thigh: 36 }, L: { waist: 43, length: 106, thigh: 38 }, XL: { waist: 46, length: 108, thigh: 40 } };

// fit: slim(슬림) / regular(레귤러) / over(오버핏)
// returnRate: 비슷한 체형 고객 반품률(예시) — "반품 고민 줄이기" 계산에 써요
export const PRODUCTS = [
  // ── 무신사 · 의류 ──
  { id: 'm1', mall: 'musinsa', cat: 'top', shape: 'tee', color: '#ffffff', brand: 'BASIC LAB', name: '헤비웨이트 오버핏 반팔 티셔츠', price: 29000, sale: 19900, fit: 'over', styles: ['street', 'casual', 'minimal'], sizes: OVER, rating: 4.8, reviews: 12840, returnRate: 4, q: '오버핏 반팔 티셔츠', url: '' },
  { id: 'm2', mall: 'musinsa', cat: 'top', shape: 'tee', color: '#1b1b1b', brand: 'BASIC LAB', name: '레귤러핏 크루넥 반팔 티셔츠 블랙', price: 19900, sale: 15900, fit: 'regular', styles: ['minimal', 'casual'], sizes: TEE, rating: 4.7, reviews: 9321, returnRate: 3, q: '크루넥 반팔 티셔츠', url: '' },
  { id: 'm3', mall: 'musinsa', cat: 'top', shape: 'shirt', color: '#dfe8f3', brand: 'OFFICE MOOD', name: '옥스포드 레귤러 셔츠 스카이블루', price: 49000, sale: 39200, fit: 'regular', styles: ['classic', 'minimal'], sizes: TEE, rating: 4.6, reviews: 4410, returnRate: 6, q: '옥스포드 셔츠', url: '' },
  { id: 'm4', mall: 'musinsa', cat: 'top', shape: 'shirt', color: '#f4efe6', brand: 'LINEN DAY', name: '린넨 오버 셔츠 아이보리', price: 59000, sale: 47200, fit: 'over', styles: ['natural', 'casual'], sizes: OVER, rating: 4.5, reviews: 2120, returnRate: 7, q: '린넨 오버 셔츠', url: '' },
  { id: 'm5', mall: 'musinsa', cat: 'top', shape: 'hoodie', color: '#9aa0a6', brand: 'URBAN CREW', name: '스웨트 오버핏 후드 멜란지 그레이', price: 69000, sale: 48300, fit: 'over', styles: ['street', 'casual'], sizes: OVER, rating: 4.8, reviews: 15302, returnRate: 5, q: '오버핏 후드티', url: '' },
  { id: 'm6', mall: 'musinsa', cat: 'top', shape: 'knit', color: '#c8b49a', brand: 'KNIT ROOM', name: '울 블렌드 크루넥 니트 오트밀', price: 79000, sale: 55300, fit: 'regular', styles: ['classic', 'natural', 'minimal'], sizes: TEE, rating: 4.7, reviews: 3890, returnRate: 6, q: '크루넥 니트', url: '' },
  { id: 'm7', mall: 'musinsa', cat: 'top', shape: 'knit', color: '#2f3b4c', brand: 'KNIT ROOM', name: '슬림핏 터틀넥 니트 네이비', price: 59000, sale: 47200, fit: 'slim', styles: ['classic', 'modern'], sizes: SLIM, rating: 4.4, reviews: 1650, returnRate: 11, q: '터틀넥 니트', url: '' },
  { id: 'm8', mall: 'musinsa', cat: 'outer', shape: 'coat', color: '#3a3a3a', brand: 'CITY TAILOR', name: '캐시미어 블렌드 싱글 코트 차콜', price: 289000, sale: 199000, fit: 'regular', styles: ['classic', 'modern', 'minimal'], sizes: COAT, rating: 4.8, reviews: 2980, returnRate: 8, q: '싱글 코트', url: '' },
  { id: 'm9', mall: 'musinsa', cat: 'outer', shape: 'jacket', color: '#556b4e', brand: 'URBAN CREW', name: '나일론 오버핏 블루종 카키', price: 129000, sale: 89000, fit: 'over', styles: ['street', 'casual'], sizes: JKT, rating: 4.6, reviews: 5120, returnRate: 7, q: '오버핏 블루종', url: '' },
  { id: 'm10', mall: 'musinsa', cat: 'outer', shape: 'jacket', color: '#2b4a6f', brand: 'DENIM WORKS', name: '레귤러 데님 트러커 자켓', price: 99000, sale: 79200, fit: 'regular', styles: ['casual', 'street'], sizes: JKT, rating: 4.5, reviews: 3310, returnRate: 9, q: '데님 자켓', url: '' },
  { id: 'm11', mall: 'musinsa', cat: 'bottom', shape: 'pants', color: '#2a2a2a', brand: 'OFFICE MOOD', name: '테이퍼드 슬랙스 블랙', price: 59000, sale: 44900, fit: 'regular', styles: ['classic', 'minimal', 'modern'], sizes: PANTS, rating: 4.7, reviews: 21003, returnRate: 6, q: '테이퍼드 슬랙스', url: '' },
  { id: 'm12', mall: 'musinsa', cat: 'bottom', shape: 'pants', color: '#cdbb9a', brand: 'LINEN DAY', name: '와이드 치노 팬츠 베이지', price: 55000, sale: 41300, fit: 'over', styles: ['natural', 'casual'], sizes: WIDE, rating: 4.6, reviews: 6720, returnRate: 7, q: '와이드 치노 팬츠', url: '' },
  { id: 'm13', mall: 'musinsa', cat: 'bottom', shape: 'jeans', color: '#4a6c96', brand: 'DENIM WORKS', name: '스트레이트 데님 팬츠 미드블루', price: 69000, sale: 55200, fit: 'regular', styles: ['casual', 'street'], sizes: PANTS, rating: 4.6, reviews: 11240, returnRate: 10, q: '스트레이트 데님', url: '' },
  { id: 'm14', mall: 'musinsa', cat: 'bottom', shape: 'jeans', color: '#22324a', brand: 'DENIM WORKS', name: '슬림 테이퍼드 생지 데님', price: 79000, sale: 63200, fit: 'slim', styles: ['modern', 'classic'], sizes: PANTS, rating: 4.3, reviews: 2210, returnRate: 14, q: '슬림 데님', url: '' },

  // ── 이케아 · 가구 (치수 w=가로, d=깊이, h=높이 cm) ──
  // ergo = 인체공학 분석용 치수(cm). 상품 페이지의 "치수" 탭에 나와 있어요.
  //   소파·의자: seatH 좌판 높이(조절식은 [최소, 최대]), seatD 좌판 깊이, backH 등받이 높이, armH 팔걸이 높이, seatW 좌석 폭
  //   책상: topH 상판 높이, thick 상판 두께 / 침대: len 길이, width 폭, topH 매트리스 윗면 높이
  //   수납: shelves 칸 높이들, topReach 맨 위 칸 높이, surface 상판으로 쓸 수 있으면 true
  // ✅ 실제 상품: 가격·치수·소재는 이케아 상품 페이지 기준 / 평점·후기 수는 아직 예시 값
  { id: 'i1', mall: 'ikea', cat: 'sofa', shape: 'sofa', color: '#ece8df', brand: 'IKEA', name: 'LILLESÄTER 릴레세테르 소파 악스발 오프화이트', price: 1249000, fit: null, styles: ['natural', 'minimal', 'modern'],
    dims: { w: 269, d: 90, h: 69 },
    ergo: { seatH: 44, seatD: 65, backH: 69, armH: 51, armW: 16, seatW: 234, legH: 2, support: 'pocket-hr' },
    spec: [['상품번호', '206.210.46'], ['크기', '폭 269 × 깊이 90 × 높이 69cm'], ['시트', '높이 44cm · 깊이 65cm · 폭 234cm'], ['팔걸이', '높이 51cm · 너비 16cm'], ['가구 밑 여유공간', '2cm'], ['쿠션', '포켓스프링 + 고탄력 폼 55kg/m³'], ['패브릭', '폴리에스테르 100% (90% 이상 재활용)']],
    real: true, rating: 4.6, reviews: 1820, returnRate: 5, q: 'LILLESÄTER', url: 'https://www.ikea.com/kr/ko/p/lillesaeter-4-seat-sofa-axvall-off-white-s69614266/' },
  { id: 'i2', mall: 'ikea', cat: 'sofa', shape: 'sofa', color: '#56606b', brand: 'IKEA', name: '컴팩트 2인용 소파 다크그레이', price: 299000, fit: null, styles: ['modern', 'minimal'], dims: { w: 160, d: 82, h: 80 }, ergo: { seatH: 44, seatD: 54, backH: 80, armH: 62, seatW: 140 }, rating: 4.4, reviews: 960, returnRate: 4, q: '2인용 소파', url: '' },
  { id: 'i3', mall: 'ikea', cat: 'bed', shape: 'bed', color: '#e9e2d3', brand: 'IKEA', name: '원목 퀸 침대 프레임', price: 349000, fit: null, styles: ['natural', 'minimal'], dims: { w: 160, d: 209, h: 90 }, ergo: { len: 200, width: 160, topH: 50 }, rating: 4.7, reviews: 2410, returnRate: 3, q: '퀸 침대 프레임', url: '' },
  { id: 'i4', mall: 'ikea', cat: 'bed', shape: 'bed', color: '#f2f2f2', brand: 'IKEA', name: '수납형 싱글 침대 화이트', price: 259000, fit: null, styles: ['minimal', 'modern'], dims: { w: 97, d: 206, h: 66 }, ergo: { len: 200, width: 90, topH: 45 }, rating: 4.5, reviews: 1330, returnRate: 4, q: '수납 싱글 침대', url: '' },
  { id: 'i5', mall: 'ikea', cat: 'desk', shape: 'desk', color: '#d9c4a3', brand: 'IKEA', name: '자작나무 책상 120', price: 129000, fit: null, styles: ['natural', 'minimal'], dims: { w: 120, d: 60, h: 75 }, ergo: { topH: 75, thick: 3 }, rating: 4.6, reviews: 3120, returnRate: 3, q: '책상 120', url: '' },
  { id: 'i6', mall: 'ikea', cat: 'desk', shape: 'table', color: '#ffffff', brand: 'IKEA', name: '원형 식탁 2인용 화이트', price: 99000, fit: null, styles: ['minimal', 'modern'], dims: { w: 80, d: 80, h: 74 }, ergo: { topH: 74, thick: 3 }, rating: 4.3, reviews: 740, returnRate: 5, q: '원형 식탁', url: '' },
  { id: 'i7', mall: 'ikea', cat: 'chair', shape: 'chair', color: '#2b2b2b', brand: 'IKEA', name: '메쉬 사무용 의자 블랙', price: 149000, fit: null, styles: ['modern', 'minimal'], dims: { w: 68, d: 68, h: 110 }, ergo: { seatH: [42, 53], seatD: 47, backH: 110, armH: 66 }, rating: 4.4, reviews: 2890, returnRate: 6, q: '사무용 의자', url: '' },
  { id: 'i8', mall: 'ikea', cat: 'storage', shape: 'shelf', color: '#ffffff', brand: 'IKEA', name: '4x2 큐브 수납 선반 화이트', price: 109000, fit: null, styles: ['minimal', 'modern'], dims: { w: 77, d: 39, h: 147 }, ergo: { shelves: [0, 37, 74, 110, 147], topReach: 147 }, rating: 4.8, reviews: 8710, returnRate: 2, q: '큐브 선반', url: '' },
  { id: 'i9', mall: 'ikea', cat: 'storage', shape: 'drawer', color: '#d9c4a3', brand: 'IKEA', name: '6칸 서랍장 오크무늬', price: 239000, fit: null, styles: ['natural', 'classic'], dims: { w: 160, d: 48, h: 78 }, ergo: { shelves: [0, 26, 52, 78], topReach: 78, surface: true }, rating: 4.5, reviews: 2050, returnRate: 4, q: '6칸 서랍장', url: '' },
];

// 실제 구매 링크: url 칸이 비어 있으면 쇼핑몰 검색 페이지로
// (제휴 수수료를 받으려면 여기서 제휴 파라미터를 붙이면 돼요)
export function buyUrl(p) {
  return p.url || MALLS[p.mall].search(p.q || p.name);
}

export const byId = (id) => PRODUCTS.find((p) => p.id === id);
export const isFurn = (p) => CATS[p.cat].kind === 'furn';
