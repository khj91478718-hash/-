// 실행: node --test dolby-view/geometry.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, metrics, seatPos, ROWS, SEATS } from './geometry.js';
const d = defaults();
test('12번과 13번은 좌우 대칭', () => {
  assert.ok(Math.abs(seatPos(d, 7, 12).x + seatPos(d, 7, 13).x) < 1e-9);
  assert.ok(Math.abs(metrics(d, 7, 1).wide - metrics(d, 7, 24).wide) < 1e-9);
});
test('뒤로 갈수록 화면이 작아지고 덜 올려본다', () => {
  for (let r = 1; r < ROWS.length; r++) {
    const a = metrics(d, r - 1, 12), b = metrics(d, r, 12);
    assert.ok(b.wide < a.wide && b.top < a.top && b.dist > a.dist);
  }
});
test('평면 스크린의 가로 각도는 손계산과 같다', () => {
  const f = { ...d, sag: 0, seat: 0, aisle: 0 };
  const want = (2 * Math.atan(20.5 / 2 / d.first) * 180) / Math.PI;
  assert.ok(Math.abs(metrics(f, 0, 12).wide - want) < 1e-9);
});
test('예매 화면과 같은 290석', () => {
  assert.equal(SEATS.length, 290);
  assert.equal(new Set(SEATS.map((s) => s.id)).size, 290);
});
test('공개 추정값과 맞는다: A열 33°, H열은 스크린 양끝 면에서 16.1m', () => {
  assert.ok(Math.abs(metrics(d, 0, 12).up - 33) < 1);
  assert.ok(Math.abs(seatPos(d, 7, 12).z - d.sag - 16.1) < 0.1);
});
