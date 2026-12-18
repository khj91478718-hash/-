// 작물 데이터 (규칙 기반 "AI"의 지식 창고)
// fert: 10a(1000㎡, 약 302평)당 성분량 kg — 농촌진흥청 표준시비량을 참고한 근사치예요.
// compost: 10a당 퇴비 kg / days: 심은 날부터 수확까지 걸리는 날 [최소, 최대]
// temp: 잘 자라는 기온 [최저, 최고] / water: 물 주는 간격(일)
// tasks: 심은 뒤 n일째에 할 일

export const CROPS = {
  rice: {
    name: '벼', icon: '🌾', days: [120, 150], temp: [20, 30], water: 1,
    fert: { N: 9, P: 4.5, K: 5.7 }, compost: 1000,
    tip: '벼는 이삭이 고개를 숙이고 누렇게 익으면 거둘 때예요. 수확 2~3주 전엔 논물을 빼 주세요.',
    tasks: [
      { day: 7, text: '모내기 후 활착 확인, 논물 3cm 유지' },
      { day: 15, text: '논 김매기·제초' },
      { day: 25, text: '새끼치기 확인 + 가지거름' },
      { day: 40, text: '중간 물떼기 (논바닥 살짝 말리기)' },
      { day: 60, text: '이삭거름 주기' },
      { day: 75, text: '이삭 패는 시기 — 논물 충분히 대기' },
      { day: 100, text: '물 떼기 준비, 참새 쫓을 허수아비 세우기' },
      { day: 120, text: '이삭이 누렇게 고개 숙이면 벼 베기(추수)!' },
    ],
  },
  pepper: {
    name: '고추', icon: '🌶️', days: [75, 95], temp: [20, 30], water: 3,
    fert: { N: 19, P: 11.2, K: 14.9 }, compost: 2000,
    tip: '고추는 습기에 약해요. 장마 전에 배수로를 꼭 정리해 주세요.',
    tasks: [
      { day: 7, text: '아주심기 후 활착 확인, 시든 포기 보식' },
      { day: 20, text: '지주 세우고 첫 줄 묶기' },
      { day: 30, text: '방아다리 아래 곁순 따기' },
      { day: 35, text: '1차 웃거름 주기' },
      { day: 50, text: '2차 줄 묶기 + 탄저병 예방 살피기' },
      { day: 60, text: '2차 웃거름 주기' },
      { day: 75, text: '붉게 익은 고추부터 첫 수확' },
    ],
  },
  lettuce: {
    name: '상추', icon: '🥬', days: [30, 45], temp: [15, 22], water: 2,
    fert: { N: 20, P: 5.9, K: 12.8 }, compost: 1500,
    tip: '상추는 더위에 약해요. 25℃가 넘으면 그늘막을 쳐 주세요.',
    tasks: [
      { day: 10, text: '촘촘한 곳 솎아주기' },
      { day: 20, text: '웃거름 조금 주기' },
      { day: 30, text: '바깥 잎부터 따서 수확 시작' },
    ],
  },
  cabbage: {
    name: '배추', icon: '🥬', days: [60, 80], temp: [15, 20], water: 3,
    fert: { N: 32, P: 7.8, K: 19.8 }, compost: 3000,
    tip: '배추는 거름을 많이 먹어요. 웃거름을 빼먹지 마세요.',
    tasks: [
      { day: 10, text: '벌레(배추흰나비 애벌레) 살피기' },
      { day: 20, text: '1차 웃거름 주기' },
      { day: 35, text: '2차 웃거름 주기' },
      { day: 50, text: '결구 시작 — 겉잎 묶어주기' },
      { day: 60, text: '속이 단단하면 수확' },
    ],
  },
  tomato: {
    name: '토마토', icon: '🍅', days: [70, 90], temp: [18, 28], water: 3,
    fert: { N: 24, P: 16.4, K: 23.8 }, compost: 3000,
    tip: '곁순은 작을 때 손으로 따는 게 좋아요.',
    tasks: [
      { day: 10, text: '지주 세우기' },
      { day: 20, text: '곁순 따기 시작 (매주 반복)' },
      { day: 30, text: '1화방 꽃 확인, 웃거름 주기' },
      { day: 55, text: '아랫잎 정리해서 바람길 만들기' },
      { day: 70, text: '빨갛게 익은 열매 수확' },
    ],
  },
  potato: {
    name: '감자', icon: '🥔', days: [90, 110], temp: [15, 22], water: 5,
    fert: { N: 10, P: 6.3, K: 12.4 }, compost: 2000,
    tip: '감자가 햇빛을 보면 초록색으로 변해요. 북주기를 해 주세요.',
    tasks: [
      { day: 25, text: '싹 1~2개만 남기고 순 솎기' },
      { day: 35, text: '북주기 + 웃거름' },
      { day: 60, text: '꽃 피면 2차 북주기' },
      { day: 90, text: '잎이 누렇게 되면 맑은 날 수확' },
    ],
  },
  sweetpotato: {
    name: '고구마', icon: '🍠', days: [110, 130], temp: [22, 30], water: 6,
    fert: { N: 5.5, P: 6.3, K: 15.6 }, compost: 1000,
    tip: '고구마는 질소가 많으면 잎만 무성해져요. 거름은 적게!',
    tasks: [
      { day: 30, text: '잡초 뽑기' },
      { day: 60, text: '줄기 뒤집어 주기 (뿌리 내림 방지)' },
      { day: 110, text: '서리 오기 전에 수확' },
    ],
  },
  corn: {
    name: '옥수수', icon: '🌽', days: [80, 100], temp: [20, 30], water: 4,
    fert: { N: 17.4, P: 3, K: 6.9 }, compost: 1500,
    tip: '옥수수는 여러 줄로 모아 심어야 수정이 잘 돼요.',
    tasks: [
      { day: 20, text: '한 구멍에 한 포기만 남기고 솎기' },
      { day: 30, text: '웃거름 + 북주기' },
      { day: 50, text: '곁가지 정리' },
      { day: 80, text: '수염이 갈색으로 마르면 수확' },
    ],
  },
  radish: {
    name: '무', icon: '🥕', days: [60, 80], temp: [15, 20], water: 3,
    fert: { N: 28, P: 9.4, K: 15.6 }, compost: 2000,
    tip: '무는 솎아주기가 생명이에요. 아깝다고 남기면 다 작아져요.',
    tasks: [
      { day: 7, text: '1차 솎기 (3포기 남기기)' },
      { day: 20, text: '2차 솎기 (1포기 남기기) + 웃거름' },
      { day: 40, text: '2차 웃거름' },
      { day: 60, text: '뿌리 굵기 확인 후 수확' },
    ],
  },
  garlic: {
    name: '마늘', icon: '🧄', days: [230, 250], temp: [10, 20], water: 7,
    fert: { N: 25, P: 7.7, K: 13.5 }, compost: 2000,
    tip: '겨울엔 짚이나 비닐로 덮어 얼지 않게 해 주세요.',
    tasks: [
      { day: 20, text: '짚·비닐 멀칭으로 월동 준비' },
      { day: 150, text: '봄 웃거름 주기' },
      { day: 200, text: '마늘종 뽑기' },
      { day: 230, text: '잎이 1/3 마르면 수확' },
    ],
  },
  onion: {
    name: '양파', icon: '🧅', days: [200, 230], temp: [12, 20], water: 7,
    fert: { N: 24, P: 7.7, K: 15.6 }, compost: 2000,
    tip: '줄기가 쓰러지기 시작하면 수확할 때가 된 거예요.',
    tasks: [
      { day: 20, text: '월동 전 멀칭 확인' },
      { day: 140, text: '봄 웃거름 1차' },
      { day: 165, text: '봄 웃거름 2차' },
      { day: 200, text: '줄기가 쓰러지면 수확' },
    ],
  },
  bean: {
    name: '콩', icon: '🫘', days: [100, 120], temp: [20, 28], water: 5,
    fert: { N: 3, P: 3, K: 3.4 }, compost: 1000,
    tip: '콩은 스스로 질소를 만들어요. 비료는 아주 조금만!',
    tasks: [
      { day: 25, text: '순지르기 (웃자람 방지)' },
      { day: 40, text: '북주기 + 잡초 정리' },
      { day: 100, text: '꼬투리가 누렇게 마르면 수확' },
    ],
  },
};

// 비료 제품 (성분 함량 %, 1포대 kg). 가격은 예시라서 앱에서 직접 바꿀 수 있어요.
export const PRODUCTS = {
  urea:    { name: '요소', part: 'N', pct: 46, bag: 20, price: 30000 },
  phos:    { name: '용과린', part: 'P', pct: 20, bag: 20, price: 22000 },
  potash:  { name: '염화칼리', part: 'K', pct: 60, bag: 20, price: 35000 },
  compost: { name: '퇴비', part: null, pct: 100, bag: 20, price: 5000 },
  soil:    { name: '상토/흙(50L)', part: null, pct: 100, bag: 50, price: 9000 },
};

// 위치 권한을 못 쓸 때 고르는 지역 목록
export const CITIES = [
  { name: '서울', lat: 37.57, lon: 126.98 },
  { name: '인천', lat: 37.46, lon: 126.71 },
  { name: '수원', lat: 37.26, lon: 127.03 },
  { name: '춘천', lat: 37.88, lon: 127.73 },
  { name: '강릉', lat: 37.75, lon: 128.88 },
  { name: '청주', lat: 36.64, lon: 127.49 },
  { name: '대전', lat: 36.35, lon: 127.38 },
  { name: '전주', lat: 35.82, lon: 127.15 },
  { name: '광주', lat: 35.16, lon: 126.85 },
  { name: '대구', lat: 35.87, lon: 128.6 },
  { name: '안동', lat: 36.57, lon: 128.73 },
  { name: '부산', lat: 35.18, lon: 129.08 },
  { name: '제주', lat: 33.5, lon: 126.53 },
];

export const PYEONG_M2 = 3.3058; // 1평 = 3.3058㎡
