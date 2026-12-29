// Hình nhỏ đặt trong ô số và bảng: đồng hồ cung, đường mảnh, dải lên/xuống, thanh mức.

import { h, s } from '../dom.js';
import { clock, dateTime, integer, split, text } from '../format.js';
import { hideTooltip, placeTooltip } from './line.js';
import { segments } from './data.js';

// ---------- Đồng hồ cung ----------

const START = -210; // độ, bắt đầu từ góc dưới trái
const SWEEP = 240;
const polar = (r, deg) => [100 + r * Math.cos((deg * Math.PI) / 180), 100 + r * Math.sin((deg * Math.PI) / 180)];

function arc(r, from, to) {
  const [x1, y1] = polar(r, from);
  const [x2, y2] = polar(r, to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/**
 * Mỗi máy một cung riêng, vì trung bình các máy che mất máy đang quá tải (BRL-02-01).
 * Số ở giữa là máy cao nhất. Vạch trên cung ngoài là ngưỡng trong luật cảnh báo.
 * items: [{ name, value (0..100 hoặc null), color }]
 */
export function gauge({ items, threshold, label }) {
  const known = items.filter((i) => i.value !== null);
  const top = known.length ? known.reduce((a, b) => (b.value > a.value ? b : a)) : null;
  const thick = items.length > 2 ? 7 : 9;
  const radius = (i) => 88 - i * (thick + 4);
  const over = top && threshold !== null && top.value > threshold;
  const [value, unit] = split('percent', top?.value);
  const at = (v) => START + (Math.min(100, Math.max(0, v)) / 100) * SWEEP;

  const svg = s('svg', { class: 'gauge', viewBox: '0 0 200 158', role: 'img',
    'aria-label': `${label}: ${items.map((i) => `${i.name} ${i.value === null ? 'không có số đo' : text('percent', i.value)}`).join(', ')}` },
  items.map((item, i) => [
    s('path', { class: 'track', d: arc(radius(i), START, START + SWEEP), 'stroke-width': thick }),
    item.value !== null && item.value > 0.2
      ? s('path', { class: 'fill', d: arc(radius(i), START, at(item.value)), 'stroke-width': thick, style: { '--c': item.color } })
      : null,
  ]),
  threshold !== null ? (() => {
    const [x1, y1] = polar(88 - thick / 2 - 1, at(threshold));
    const [x2, y2] = polar(88 + thick / 2 + 4, at(threshold));
    const [tx, ty] = polar(88 + thick / 2 + 13, at(threshold));
    return s('g', { class: 'limit' }, s('line', { x1, y1, x2, y2 }), s('text', { x: tx, y: ty, dy: '0.32em', 'text-anchor': 'middle' }, integer(threshold)));
  })() : null);

  return h('div', { class: `gauge-box${over ? ' over' : ''}` }, svg,
    h('div', { class: 'gauge-value' },
      h('div', { class: 'figure' }, value, unit ? h('small', null, unit) : null),
      h('div', { class: 'muted' }, top ? (items.length > 1 ? `${top.name}, cao nhất` : top.name) : 'Không có số đo')));
}

// ---------- Đường mảnh ----------

/** points: [[giây, số|null]]; đoạn thiếu để trống. max cố định để các dòng trong bảng so được với nhau. */
export function spark({ points, start, end, step, color, max = null, width = 120, height = 28, label }) {
  const real = points.filter(([, v]) => v !== null);
  if (!real.length) return h('span', { class: 'spark-empty muted' }, 'Không có số đo');
  const top = max ?? Math.max(...real.map(([, v]) => v), 1e-9) * 1.08;
  const x = (t) => ((t - start) / (end - start)) * width;
  const y = (v) => height - 1.5 - (Math.min(v, top) / top) * (height - 4);
  return s('svg', { class: 'spark', viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': label || 'Diễn biến gần đây', style: { '--c': color } },
    segments(real, step).map((seg) => {
      const line = seg.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('L');
      return [
        s('path', { class: 'area', d: `M${x(seg[0][0]).toFixed(1)},${height}L${line}L${x(seg[seg.length - 1][0]).toFixed(1)},${height}Z` }),
        s('path', { class: 'stroke', d: `M${line}` }),
      ];
    }));
}

/** Hai chiều: up vẽ lên, down vẽ xuống, cùng tỉ lệ. */
export function mirrorSpark({ up, down, start, end, step, color, width = 240, height = 46, label }) {
  const real = (points) => points.filter(([, v]) => v !== null);
  const [u, d] = [real(up), real(down)];
  if (!u.length && !d.length) return h('span', { class: 'spark-empty muted' }, 'Không có số đo');
  const top = Math.max(1e-9, ...u.map(([, v]) => v), ...d.map(([, v]) => v));
  const mid = height / 2;
  const x = (t) => ((t - start) / (end - start)) * width;
  const half = (points, sign) => segments(points, step).map((seg) => {
    const line = seg.map(([t, v]) => `${x(t).toFixed(1)},${(mid - sign * (v / top) * (mid - 2)).toFixed(1)}`).join('L');
    return [
      s('path', { class: sign > 0 ? 'area' : 'area low', d: `M${x(seg[0][0]).toFixed(1)},${mid}L${line}L${x(seg[seg.length - 1][0]).toFixed(1)},${mid}Z` }),
      s('path', { class: 'stroke', d: `M${line}` }),
    ];
  });
  return s('svg', { class: 'spark mirror', viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': label, style: { '--c': color } },
    s('line', { class: 'axis', x1: 0, x2: width, y1: mid, y2: mid }), half(u, 1), half(d, -1));
}

// ---------- Dải lên/xuống ----------

/** Mỗi ô là một khoảng thời gian: xanh nhạt = luôn phản hồi, đỏ = có lúc hỏng, gạch chéo = không có số đo. */
export function strip({ points, start, end, step, utc, label }) {
  const byTime = new Map(points);
  const cells = [];
  for (let t = start + step; t <= end + 0.001; t += step) cells.push([t, byTime.has(t) ? byTime.get(t) : null]);
  const word = (v) => (v === null ? 'Không có số đo' : v >= 1 ? 'Phản hồi' : 'Có lúc không phản hồi');
  const bad = cells.filter(([, v]) => v !== null && v < 1).length;
  const none = cells.filter(([, v]) => v === null).length;
  return h('div', {
    class: 'strip', role: 'img',
    'aria-label': `${label}: ${bad} trên ${cells.length} khoảng có lúc không phản hồi${none ? `, ${none} khoảng không có số đo` : ''}`,
    onpointermove: (event) => {
      const cell = event.target.closest('[data-i]');
      if (!cell) return;
      const [t, v] = cells[Number(cell.dataset.i)];
      const format = end - start > 86400 ? dateTime : clock;
      placeTooltip(event.clientX, event.clientY, h('div', { class: 'tooltip-time' }, `${format((t - step) * 1000, utc)} đến ${clock(t * 1000, utc)}`), h('div', null, word(v)));
    },
    onpointerleave: hideTooltip,
  }, cells.map(([, v], i) => h('i', { 'data-i': i, class: v === null ? 'none' : v >= 1 ? 'up' : 'down' })));
}

// ---------- Thanh mức ----------

/** Thanh ngang so với giới hạn. threshold: vạch ngưỡng (cùng thang 0..max). */
export function meter({ value, max = 100, color, threshold = null }) {
  const percent = (v) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  return h('div', { class: `meter${threshold !== null && value > threshold ? ' over' : ''}`, 'aria-hidden': 'true' },
    value === null ? null : h('i', { style: { width: percent(value), '--c': color } }),
    threshold === null ? null : h('b', { style: { left: percent(threshold) } }));
}
