// Dòng thời gian của một sự cố: kết quả thử endpoint, cảnh báo và lúc backend nhận tin, trên cùng một trục.

import { h } from '../dom.js';
import { clock, preciseTime } from '../format.js';
import { timeTicks } from '../time.js';
import { hideTooltip, placeTooltip } from './line.js';

const hover = (build) => ({
  onpointermove: (event) => placeTooltip(event.clientX, event.clientY, build()),
  onpointerleave: hideTooltip,
});

/**
 * rows: [{ label, cells: [[giây, số|null]], cellSeconds, bars: [{ from, to, level, title, open, marks: [{ t, label }] }] }]
 * start, end: giây epoch.
 */
export function timeline({ rows, start, end, utc }) {
  const left = (t) => `${Math.min(100, Math.max(0, ((t - start) / (end - start)) * 100))}%`;
  const width = (from, to) => `${((Math.min(end, to) - Math.max(start, from)) / (end - start)) * 100}%`;
  const { step, ticks } = timeTicks(start, end, 8, utc ? 0 : -new Date(end * 1000).getTimezoneOffset() * 60);
  const time = (t) => preciseTime(t * 1000, utc);

  return h('div', { class: 'timeline' }, rows.map((row) => h('div', { class: 'timeline-row' },
    h('div', { class: 'timeline-label' }, row.label),
    h('div', { class: 'timeline-tracks' },
      row.cells ? h('div', { class: 'timeline-probes' }, row.cells.filter(([t]) => t > start && t - row.cellSeconds < end).map(([t, v]) => h('i', {
        class: v === null ? 'none' : v >= 1 ? 'up' : 'down', style: { left: left(t - row.cellSeconds), width: width(t - row.cellSeconds, t) },
        ...hover(() => [h('div', { class: 'tooltip-time' }, `Lần thử lúc ${clock(t * 1000, utc)}`), h('div', null, v === null ? 'Không có số đo' : v >= 1 ? 'Phản hồi' : 'Không phản hồi')]),
      }))) : null,
      h('div', { class: 'timeline-bars' }, row.bars.map((bar) => [
        h('div', {
          class: `timeline-bar ${bar.level}${bar.open ? ' open' : ''}`, style: { left: left(bar.from), width: width(bar.from, bar.to) },
          ...hover(() => [h('div', null, h('b', null, bar.title)), h('div', null, `Kích hoạt ${time(bar.from)}`), h('div', null, bar.open ? 'Chưa hết' : `Hết ${time(bar.to)}`)]),
        }),
        bar.marks.filter((m) => m.t).map((m) => h('div', { class: 'timeline-mark', style: { left: left(m.t) }, ...hover(() => [h('div', { class: 'tooltip-time' }, time(m.t)), h('div', null, m.label)]) })),
      ]))))),
  h('div', { class: 'timeline-row axis' }, h('div', { class: 'timeline-label' }), h('div', { class: 'timeline-tracks' }, ticks.map((t) => h('span', { style: { left: left(t) } }, clock(t * 1000, utc, step < 60))))));
}
