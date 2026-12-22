// 상영관 치수와 좌석별 시야 계산 (화면 그리기와 무관한 순수 계산)
// 좌표: 스크린 한가운데 바닥이 (0,0,0), x는 오른쪽, y는 위, z는 객석 뒤쪽. 단위 m.

export const ROWS = 'ABCDEFGHIJKLM'.split('');
export const COLS = 24;
export const BLOCK = [7, 18];      // 가운데 블록의 첫 번호와 끝 번호
// 예매 화면의 좌석표 그대로: 앞 세 열만 양옆이 짧다. 합계 290석
const SPAN = { A: [6, 19], B: [5, 20], C: [3, 22] };
export const span = (r) => SPAN[ROWS[r]] || [1, COLS];
export const SEATS = ROWS.flatMap((_, r) => {
  const [a, b] = span(r);
  return Array.from({ length: b - a + 1 }, (_, i) => ({ r, c: a + i, id: ROWS[r] + (a + i) }));
});
export const EYE = 1.15;           // 앉은 눈높이

// known: 후기·비교표에 반복해서 나오는 값 / 나머지는 추정값이라 앱에서 조절 가능
// first, pitch, rise, sag는 관람객 사진으로 맞췄다는 공개 시뮬레이션 값, base는 거기 나온 A열 각도(33°)에서 계산
export const DIMS = [
  { id: 'w',     name: '스크린 폭',              v: 20.5, min: 16,  max: 24,  step: 0.1, known: true },
  { id: 'h',     name: '스크린 높이',            v: 11.7, min: 8,   max: 14,  step: 0.1, known: true },
  { id: 'base',  name: '바닥에서 스크린 아래까지', v: 0.2,  min: 0,   max: 3,   step: 0.1 },
  { id: 'sag',   name: '스크린이 휜 깊이',        v: 0.9,  min: 0,   max: 3,   step: 0.1 },
  { id: 'first', name: '스크린 가운데에서 A열까지', v: 7.5,  min: 3,   max: 12,  step: 0.1 },
  { id: 'pitch', name: '앞뒤 열 간격',            v: 1.36, min: 0.9, max: 1.8, step: 0.02 },
  { id: 'rise',  name: '한 열마다 높아지는 단차',  v: 0.38, min: 0.1, max: 0.8, step: 0.02 },
  { id: 'seat',  name: '좌석 한 칸 폭',           v: 0.72, min: 0.5, max: 0.9, step: 0.01 },
  { id: 'aisle', name: '통로 폭',                v: 1.1,  min: 0,   max: 2,   step: 0.1 },
];
export const defaults = () => Object.fromEntries(DIMS.map((d) => [d.id, d.v]));

export const seatId = (r, c) => ROWS[r] + c;
export const parseSeat = (id) => ({ r: ROWS.indexOf(id[0]), c: Number(id.slice(1)) });

export function seatPos(d, r, c) {
  const side = c < BLOCK[0] ? -1 : c > BLOCK[1] ? 1 : 0;
  return {
    x: (c - (COLS + 1) / 2) * d.seat + side * d.aisle,
    floor: r * d.rise,
    y: r * d.rise + EYE,
    z: d.first + r * d.pitch,
  };
}

const deg = (rad) => (rad * 180) / Math.PI;

export function metrics(d, r, c) {
  const p = seatPos(d, r, c);
  const cy = d.base + d.h / 2;
  const flat = Math.hypot(p.x, p.z);
  const left = Math.atan2(-d.w / 2 - p.x, p.z - d.sag);
  const right = Math.atan2(d.w / 2 - p.x, p.z - d.sag);
  return {
    dist: Math.hypot(p.x, cy - p.y, p.z),                // 화면 중앙까지 거리
    wide: deg(right - left),                             // 화면이 차지하는 좌우 각도
    up: deg(Math.atan2(cy - p.y, flat)),                 // 화면 중앙을 볼 때 올려보는 각도
    top: deg(Math.atan2(d.base + d.h - p.y, flat)),      // 화면 맨 위를 볼 때
    skew: Math.abs(deg(Math.atan2(p.x, p.z))),           // 정면에서 벗어난 각도
  };
}

// 각도를 쉬운 말로. 기준: 화면 맨 위까지 35° 이하 권장(상영관 설계에서 흔히 쓰는 값)
export function describe(m) {
  const neck = m.top > 45 ? '고개를 많이 들어야 해요'
    : m.top > 35 ? '위쪽 장면에서 고개를 들게 돼요' : '목이 편한 높이예요';
  const size = m.wide > 85 ? '화면이 시야보다 커서 좌우로 훑어보게 돼요'
    : m.wide > 65 ? '화면이 시야를 꽉 채워요'
    : m.wide > 55 ? '화면이 크면서 한눈에 들어와요' : '화면 전체가 여유 있게 보여요';
  const side = m.skew > 25 ? '옆에서 비스듬히 보여요'
    : m.skew > 12 ? '살짝 옆에서 보여요' : '거의 정면이에요';
  return { neck, size, side };
}
