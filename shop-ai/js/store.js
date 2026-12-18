// ② 앱 상태: 내 체형·취향·방·좋아요·비교함 (폰에만 저장, localStorage)
import { STYLES } from './data.js';

const KEY = 'fitpick-v1';

const blank = () => ({
  body: null, // { gender, height, weight, pref: 'slim'|'regular'|'loose', chest?, waist? }
  taste: Object.fromEntries(Object.keys(STYLES).map((k) => [k, 0])), // 취향 점수(학습)
  room: null, // { name, w, d }  cm
  placed: [], // 내 방에 이미 놓은(놓을) 가구 id
  likes: [],
  compare: [],
  viewed: [],
  stats: { checks: 0, saved: 0 }, // 사이즈 확인 횟수, 반품 위험 피한 횟수
  premium: false,
  chat: [],
});

export const S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}'));

export function save() {
  localStorage.setItem(KEY, JSON.stringify(S));
}

export function reset() {
  localStorage.removeItem(KEY);
  Object.assign(S, blank());
}

// 취향 학습: 행동마다 스타일 점수를 올리고 내려요
const W = { pick: 3, like: 1.5, unlike: -1.5, view: 0.3, buy: 1, dislike: -1 };
export function learn(product, action) {
  const w = W[action] || 0;
  for (const s of product.styles) S.taste[s] = Math.max(0, Math.round((S.taste[s] + w) * 10) / 10);
  save();
}
