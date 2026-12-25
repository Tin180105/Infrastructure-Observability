import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ago, clock, dateTime, dayTime, duration, integer, list, parseTime, preciseSeconds, preciseTime, split, text, tick } from '../public/js/format.js';

/** Bỏ khoảng trắng không ngắt để so chuỗi cho dễ đọc. */
const plain = (value) => value.replace(/\u00a0/g, ' ');

test('thiếu dữ liệu hiện gạch ngang, không bao giờ hiện 0 (BRL-03-01, BRL-11-01)', () => {
  for (const missing of [null, undefined, NaN, Infinity]) {
    for (const unit of ['percent', 'bytes', 'Bps', 'seconds', 'ops', 'count']) {
      assert.equal(text(unit, missing), '–');
      assert.equal(tick(unit, missing), '–');
    }
    assert.deepEqual(split('percent', missing), ['–', '']);
  }
  assert.equal(integer(undefined), '–');
  assert.equal(duration(NaN), '–');
  assert.equal(ago(NaN), '–');
  assert.equal(clock(null), '–');
  assert.equal(preciseTime(NaN), '–');
  assert.equal(text('percent', 0), '0%'); // số 0 thật thì vẫn là 0
});

test('đơn vị: dung lượng bội 1024, tốc độ bội 1000, giống dashboard Grafana (BRL-06-01)', () => {
  assert.equal(plain(text('bytes', 1536)), '1,50 KiB');
  assert.equal(plain(text('bytes', 171 * 1024 ** 2)), '171 MiB');
  assert.equal(plain(text('Bps', 7500)), '7,50 kB/s');
  assert.equal(plain(text('Bps', 37)), '37 B/s');
  assert.equal(text('percent', 11.24), '11,2%');
  assert.equal(text('percent', 0.274), '0,27%');
  assert.equal(text('percent', 0.0031), '<0,01%'); // có dùng nhưng quá nhỏ, không ghi thành 0
  assert.equal(plain(text('seconds', 0.000312)), '312 µs');
  assert.equal(plain(text('seconds', 0.0086)), '8,6 ms');
  assert.equal(plain(text('seconds', 0.3)), '300 ms');
  assert.equal(plain(text('seconds', 1.5)), '1,50 giây');
});

test('nhãn trục ghi đúng vạch chia, không làm tròn 0,025 thành 0,03', () => {
  assert.equal(tick('percent', 80), '80%');
  assert.equal(tick('percent', 0.025), '0,025%');
  assert.equal(plain(tick('Bps', 2500)), '2,5 kB/s');
  assert.equal(plain(tick('bytes', 2 * 1024 ** 3)), '2 GiB');
  assert.equal(tick('ops', 10000), '10.000/s');
});

test('khoảng thời gian giữ hai bậc lớn nhất', () => {
  assert.equal(duration(0), '0 giây');
  assert.equal(duration(84), '1 phút 24 giây');
  assert.equal(duration(3600), '1 giờ');
  assert.equal(duration(90061), '1 ngày 1 giờ');
  assert.equal(ago(1), 'vừa xong');
  assert.equal(ago(75), '1 phút 15 giây trước');
  assert.equal(preciseSeconds(10.004), '10,0 giây');
});

test('mốc thời gian theo UTC, giữ mili giây để đối chiếu với log', () => {
  const ms = parseTime('2026-12-25T07:44:08.731Z');
  assert.equal(clock(ms, true), '07:44:08');
  assert.equal(dateTime(ms, true), '25/12 07:44:08');
  assert.equal(preciseTime(ms, true), '07:44:08.731');
  assert.equal(dayTime(ms, ms + 3600e3, true), '07:44:08');
  assert.equal(dayTime(ms, ms + 86400e3, true), '25/12 07:44'); // hôm khác thì phải có ngày
  assert.equal(parseTime(''), null);
  assert.equal(parseTime('khong phai ngay'), null);
});

test('nối tên thành câu', () => {
  assert.equal(list([]), '');
  assert.equal(list(['a']), 'a');
  assert.equal(list(['a', 'b', 'c']), 'a, b và c');
});
