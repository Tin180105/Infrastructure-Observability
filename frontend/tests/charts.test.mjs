import assert from 'node:assert/strict';
import { test } from 'node:test';
import { latest, layoutSeries, mergeBands, nearestIndex, segments, toCsv } from '../public/js/charts/data.js';

test('đoạn thiếu mẫu để trống, không nối đường qua (BRL-16-01)', () => {
  const points = [[0, 1], [15, 1], [30, 1], [90, 2], [105, 2]];
  assert.deepEqual(segments(points, 15).map((s) => s.length), [3, 2]);
  assert.deepEqual(segments([], 15), []);
  assert.equal(segments([[0, 1], [15, 1]], 15).length, 1);
});

test('chuỗi đã ngừng thì không còn giá trị hiện tại (FC-11)', () => {
  const win = { end: 300, step: 15 };
  assert.equal(latest([[285, 5], [300, 7]], win), 7);
  assert.equal(latest([[285, 5], [300, null]], win), 5);
  assert.equal(latest([[200, 5], [215, 6]], win), null);
  assert.equal(latest([], win), null);
});

test('xếp chồng chỉ ở thời điểm mọi phần đều có số, nếu không tổng sẽ sai', () => {
  const { series, max } = layoutSeries([
    { key: 'a', points: [[0, 1], [15, 2]] },
    { key: 'b', points: [[0, 10]] },
  ], 'stack');
  assert.deepEqual(series.map((s) => s.points), [[[0, 0, 1, 1]], [[0, 1, 11, 10]]]);
  assert.equal(max, 11);
});

test('hai chiều: chiều gửi vẽ xuống dưới nhưng giữ giá trị gốc', () => {
  const { series, max, min } = layoutSeries([
    { key: 'rx', side: 'up', points: [[0, 5]] },
    { key: 'tx', side: 'down', points: [[0, 9]] },
  ], 'mirror');
  assert.deepEqual([max, min], [5, 9]);
  assert.deepEqual(series[1].points[0], [0, 0, -9, 9]);
});

test('cảnh báo trùng giờ gộp thành một vùng, khác mức thì tách', () => {
  const bands = mergeBands([
    { from: 0, to: 60, level: 'critical', title: 'a' },
    { from: 30, to: 90, level: 'critical', title: 'b' },
    { from: 200, to: 210, level: 'critical', title: 'c' },
    { from: 10, to: 20, level: 'warning', title: 'd' },
  ]);
  assert.deepEqual(bands.map((b) => [b.level, b.from, b.to, b.titles.join('')]), [['warning', 10, 20, 'd'], ['critical', 0, 90, 'ab'], ['critical', 200, 210, 'c']]);
});

test('tìm điểm gần con trỏ nhất', () => {
  const points = [[0, 1], [15, 1], [30, 1]];
  assert.equal(nearestIndex(points, -5), 0);
  assert.equal(nearestIndex(points, 8), 1);
  assert.equal(nearestIndex(points, 99), 2);
});

test('CSV: giờ UTC, ô trống khi không có số đo, bọc ngoặc khi có dấu phẩy', () => {
  const csv = toCsv([
    { name: 'host-01', points: [[0, 1.25], [15, 2]] },
    { name: 'node, exporter', side: 'down', points: [[15, 3]] },
  ], 'Bps', ['Nhận', 'Gửi']);
  assert.deepEqual(csv.split('\n'), [
    'time_utc,host-01 (Bps),"node, exporter Gửi (Bps)"',
    '1970-01-01T00:00:00.000Z,1.25,',
    '1970-01-01T00:00:15.000Z,2,3',
  ]);
});
