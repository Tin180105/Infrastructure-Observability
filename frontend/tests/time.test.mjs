import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RANGES, RETENTION_SECONDS, SCRAPE_SECONDS, checkCustomRange, rateWindow, stepFor, timeTicks, valueTicks, windowOf } from '../public/js/time.js';

test('bước lấy mẫu là bội của chu kỳ scrape và không vẽ quá 240 điểm', () => {
  for (const [code, seconds] of RANGES) {
    const step = stepFor(seconds);
    assert.equal(step % SCRAPE_SECONDS, 0, code);
    assert.ok(seconds / step <= 240, code);
  }
  assert.equal(stepFor(900), 15);
});

test('cửa sổ rate() đủ 4 mẫu và phủ kín khoảng giữa hai điểm vẽ', () => {
  assert.equal(rateWindow(15), 60); // bằng [1m] trong alerts.yml
  for (const step of [15, 60, 360, 2520]) assert.ok(rateWindow(step) >= step);
});

test('cửa sổ trực tiếp canh theo bước, khoảng cố định giữ nguyên hai đầu', () => {
  const live = windowOf({ range: '15m', from: null, to: null }, 1_000_007_000);
  assert.equal(live.end % live.step, 0);
  assert.equal(live.end - live.start, 900);
  assert.ok(live.end <= 1_000_007);
  assert.deepEqual(windowOf({ range: '15m', from: 100, to: 700 }, 1_000_007_000), { start: 100, end: 700, step: 15 });
});

test('khoảng tự chọn: bắt đầu trước kết thúc, nằm trong thời gian lưu (FC-16)', () => {
  const now = 2_000_000_000;
  assert.equal(checkCustomRange(now - 600, now, now), null);
  assert.match(checkCustomRange(now, now - 600, now), /trước/);
  assert.match(checkCustomRange(NaN, now, now), /đủ/);
  assert.match(checkCustomRange(now - 30, now, now), /tối thiểu/);
  assert.match(checkCustomRange(now + 60, now + 600, now), /tương lai/);
  assert.match(checkCustomRange(now - RETENTION_SECONDS - 7200, now - RETENTION_SECONDS - 3600, now), /15 ngày/);
});

test('vạch trục thời gian nằm ở mốc tròn', () => {
  const { step, ticks } = timeTicks(1_000_000_007, 1_000_000_907, 6);
  assert.ok(ticks.length <= 7 && ticks.length >= 2);
  for (const t of ticks) assert.equal(t % step, 0);
  // Lệch múi giờ: mốc phải tròn theo giờ địa phương
  const day = timeTicks(1_000_000_000, 1_000_000_000 + 3 * 86400, 4, 7 * 3600);
  for (const t of day.ticks) assert.equal((t + 7 * 3600) % day.step, 0);
});

test('vạch trục giá trị tròn, bắt đầu từ 0 và phủ hết giá trị lớn nhất', () => {
  assert.deepEqual(valueTicks(100), [0, 25, 50, 75, 100]);
  for (const max of [0.07, 3, 12.5, 722, 9_400_000]) {
    const ticks = valueTicks(max);
    assert.equal(ticks[0], 0);
    assert.ok(ticks.at(-1) >= max && ticks.length <= 6, String(max));
  }
  assert.deepEqual(valueTicks(8 * 1024 ** 3, 4, 1024).map((v) => v / 1024 ** 3), [0, 2, 4, 6, 8]);
  assert.deepEqual(valueTicks(0), [0, 1]);
});
