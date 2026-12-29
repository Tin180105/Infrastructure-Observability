// Biểu đồ theo thời gian: đường, xếp chồng, hoặc hai chiều (nhận ở trên, gửi ở dưới).
// Tự vẽ bằng SVG, không dùng thư viện ngoài.
//
// Đoạn thiếu dữ liệu để TRỐNG, không nối đường qua (BRL-16-01).

import { h, render, s } from '../dom.js';
import { clock, dateTime, split, text, tick } from '../format.js';
import { timeTicks, valueTicks } from '../time.js';
import { onCrosshair, setCrosshair } from './crosshair.js';
import { latest, layoutSeries, nearestIndex, segments, toCsv } from './data.js';

const MARGIN = { top: 10, right: 14, bottom: 22, left: 44 };
const LEGEND_LIMIT = 6;
const TOOLTIP_LIMIT = 9;

let tooltip = null;
function tooltipElement() {
  if (!tooltip) {
    tooltip = h('div', { class: 'tooltip', role: 'presentation', hidden: true });
    document.body.append(tooltip);
  }
  return tooltip;
}

export function placeTooltip(x, y, ...content) {
  const el = tooltipElement();
  render(el, content);
  el.hidden = false;
  const { width, height } = el.getBoundingClientRect();
  const left = x + 16 + width > innerWidth ? x - width - 16 : x + 16;
  const top = Math.min(Math.max(8, y - height / 2), innerHeight - height - 8);
  el.style.transform = `translate(${Math.max(8, left)}px, ${top}px)`;
}
export function hideTooltip() {
  if (tooltip) tooltip.hidden = true;
}

/** Khóa màu: nét ngắn cùng màu với đường, đặt cạnh chữ. Chữ không bao giờ mang màu của đường. */
export const swatch = ({ color, dashed }) => h('i', { class: `swatch${dashed ? ' dashed' : ''}`, style: { '--c': color } });

/**
 * options: { unit, mode, max, height, label, directions, compact, onZoom(from, to) }
 * Trả { el, update(data), csv(), rows() }.
 * data: { series: [{ key, name, color, dashed, points, side }], start, end, step, refs, bands, utc }
 */
export function lineChart(options) {
  const { unit, mode = 'line', max = null, height = 176, label, directions, compact = false, onZoom } = options;
  const margin = { ...MARGIN, ...(compact ? { bottom: 18 } : null) };

  const svg = s('svg', { class: 'plot', role: 'img', 'aria-label': label, tabindex: 0 });
  const legend = h('div', { class: 'legend' });
  const el = h('div', { class: 'chart' }, svg, legend);

  let data = null;
  let layout = null;        // toạ độ đã tính cho lần vẽ hiện tại
  let width = 0;
  let isolated = null;      // key của đường đang được xem riêng
  let emphasized = null;    // key của đường đang được rê ở chú giải
  let expanded = false;     // chú giải đang hiện đủ mọi đường
  let brush = null;         // { from, to } khi đang kéo để phóng to
  let hover = null;         // { time, pointer } khi đang rê chuột, để vẽ lại sau khi có số mới

  // ---------- Vẽ ----------

  function draw() {
    if (!data || width < 60) return;
    const visible = isolated ? data.series.filter((x) => x.key === isolated) : data.series;
    const base = unit === 'bytes' ? 1024 : 10;
    const laid = layoutSeries(visible, mode);
    const refMax = Math.max(0, ...(data.refs || []).map((r) => r.value));
    const top = max ?? Math.max(laid.max, refMax && laid.max > refMax * 0.6 ? refMax : 0);
    const plotH = height - margin.top - margin.bottom;

    const upTicks = valueTicks(top || 1, mode === 'mirror' ? 2 : 4, base);
    let upMax = max ?? upTicks[upTicks.length - 1];
    let downMax = 0;
    let ticks = upTicks;
    if (mode === 'mirror') {
      // Hai nửa dùng CÙNG tỉ lệ; nửa nhỏ vẫn giữ tối thiểu 20% chiều cao để còn nhìn thấy.
      const both = valueTicks(Math.max(laid.max, laid.min, 1e-9), 2, base);
      const stepSize = both[1];
      upMax = Math.max(Math.ceil(laid.max / stepSize) * stepSize, stepSize);
      downMax = Math.max(Math.ceil(laid.min / stepSize) * stepSize, stepSize);
      ticks = [];
      for (let v = -downMax; v <= upMax + stepSize / 1e6; v += stepSize) ticks.push(Math.abs(v) < stepSize / 1e6 ? 0 : v);
    }

    // Lề trái theo nhãn dài nhất, để nhãn như "10.000/s" không bị cắt
    margin.left = Math.max(44, 14 + 6.6 * Math.max(...ticks.map((v) => tick(unit, Math.abs(v)).length)));
    const plotW = width - margin.left - margin.right;
    const x = (t) => margin.left + ((t - data.start) / (data.end - data.start)) * plotW;
    const y = (v) => margin.top + ((upMax - v) / (upMax + downMax)) * plotH;
    layout = { x, y, plotW, plotH, laid, visible };

    const offset = data.utc ? 0 : -new Date(data.end * 1000).getTimezoneOffset() * 60;
    const time = timeTicks(data.start, data.end, Math.max(2, Math.floor(plotW / (compact ? 64 : 84))), offset);
    const longSpan = data.end - data.start > 86400;

    render(svg,
      // Vùng có cảnh báo, để đối chiếu số đo với sự cố (FC-16)
      s('g', { class: 'bands' }, (data.bands || []).map((b) => {
        const from = Math.max(b.from, data.start);
        const to = Math.min(b.to, data.end);
        if (to <= from) return null;
        const w = Math.max(2, x(to) - x(from));
        return s('g', { class: `band ${b.level}` },
          s('rect', { x: x(from), y: margin.top, width: w, height: plotH }),
          s('rect', { class: 'cap', x: x(from), y: margin.top - 3, width: w, height: 3 }));
      })),
      s('g', { class: 'grid' }, ticks.map((v) => s('line', { x1: margin.left, x2: width - margin.right, y1: y(v), y2: y(v), class: v === 0 ? 'zero' : null }))),
      s('g', { class: 'ticks' },
        ticks.map((v) => s('text', { x: margin.left - 8, y: y(v), dy: '0.32em', 'text-anchor': 'end' }, tick(unit, Math.abs(v)))),
        time.ticks.map((t) => {
          const px = x(t);
          if (px > width - margin.right - 10) return null;
          const anchor = px < margin.left + 14 ? 'start' : 'middle';
          return s('text', { x: px, y: height - 6, 'text-anchor': anchor },
            longSpan ? dateTime(t * 1000, data.utc, false) : clock(t * 1000, data.utc, time.step < 60));
        })),
      s('g', { class: 'marks' }, laid.series.map((line) => drawLine(line, x, y))),
      (data.refs || []).filter((r) => r.value <= upMax).map((r) => s('g', { class: 'ref' },
        s('line', { x1: margin.left, x2: width - margin.right, y1: y(r.value), y2: y(r.value) }),
        s('text', { x: width - margin.right, y: y(r.value) - 5, 'text-anchor': 'end' }, r.label))),
      s('g', { class: 'cross' }),
      s('rect', { class: 'brush', y: margin.top, height: plotH, width: 0 }),
      s('rect', { class: 'hit', x: margin.left, y: 0, width: plotW, height: height - margin.bottom }));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.style.setProperty('height', `${height}px`);
    if (hover) showAt(hover.time, hover.pointer); else drawLegend(null);
  }

  function drawLine(line, x, y) {
    const dim = emphasized && line.key !== emphasized;
    const group = s('g', { class: `line${dim ? ' dim' : ''}${line.dashed ? ' dashed' : ''}`, 'data-series': line.key, style: { '--c': line.color } });
    const filled = mode !== 'line' || data.series.length === 1;
    for (const seg of segments(line.points, data.step)) {
      const path = seg.map(([t, , v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`);
      if (seg.length === 1) {
        group.append(s('circle', { class: 'dot', cx: x(seg[0][0]), cy: y(seg[0][2]), r: 2 }));
        continue;
      }
      if (filled) {
        const floor = [...seg].reverse().map(([t, base]) => `${x(t).toFixed(1)},${y(base).toFixed(1)}`);
        group.append(s('path', { class: mode === 'stack' ? 'area solid' : 'area', d: `M${path.join('L')}L${floor.join('L')}Z` }));
      }
      group.append(s('path', { class: 'stroke', d: `M${path.join('L')}` }));
    }
    const last = line.points[line.points.length - 1];
    if (last && mode === 'line' && data.end - last[0] <= data.step * 2) {
      group.append(s('circle', { class: 'end', cx: x(last[0]), cy: y(last[2]), r: 3.5 }));
    }
    return group;
  }

  // ---------- Chú giải: tên và giá trị (lúc cuối, hoặc lúc đang rê chuột) ----------

  function valueAt({ points }, time) {
    if (time === null) return latest(points, data);
    if (!points.length) return null;
    const point = points[nearestIndex(points, time)];
    return Math.abs(point[0] - time) <= data.step * 0.75 ? point[1] : null;
  }

  const directionOf = (line) => directions[line.side === 'down' ? 1 : 0];

  function drawLegend(time) {
    if (compact) return;
    const entries = data.series.map((line) => ({ line, value: valueAt(line, time) }));
    // Hai chiều: gộp nhận và gửi của cùng một máy vào một mục.
    const groups = new Map();
    for (const { line, value } of entries) {
      const id = mode === 'mirror' ? line.name : line.key;
      if (!groups.has(id)) groups.set(id, { line, values: [] });
      const { values } = groups.get(id);
      if (line.side === 'up') values.unshift({ line, value }); else values.push({ line, value });
    }
    let items = [...groups.values()];
    if (items.length > LEGEND_LIMIT && !expanded) {
      items = [...items].sort((a, b) => (b.values[0].value ?? -1) - (a.values[0].value ?? -1)).slice(0, LEGEND_LIMIT);
    }
    const hidden = groups.size - items.length;
    render(legend,
      items.map(({ line, values }) => h('button', {
        type: 'button', class: `legend-item${isolated && isolated !== line.key ? ' off' : ''}`, 'data-key': line.key,
        'aria-pressed': isolated === line.key ? 'true' : 'false',
        title: mode === 'mirror' ? null : 'Bấm để xem riêng đường này',
        onclick: () => {
          if (mode === 'mirror') return;
          isolated = isolated === line.key ? null : line.key;
          draw();
        },
        onpointerenter: () => emphasize(line.key),
        onpointerleave: () => emphasize(null),
      }, swatch(line), h('span', { class: 'name' }, line.name),
      values.map((v) => h('b', null, mode === 'mirror' ? h('small', null, `${directionOf(v.line).toLowerCase()} `) : null, text(unit, v.value))))),
      hidden > 0 || (expanded && groups.size > LEGEND_LIMIT)
        ? h('button', { type: 'button', class: 'legend-item more', 'data-key': 'more', onclick: () => { expanded = !expanded; drawLegend(null); } },
          expanded ? 'Thu gọn' : `và ${hidden} đường nữa`)
        : null,
      bandKey());
  }

  function bandKey() {
    const shown = (data.bands || []).filter((b) => b.to > data.start && b.from < data.end);
    if (!shown.length) return null;
    return h('span', { class: `legend-item band-key ${shown.some((b) => b.level === 'critical') ? 'critical' : 'warning'}` }, h('i'), 'lúc có cảnh báo');
  }

  function emphasize(key) {
    emphasized = key;
    for (const node of svg.querySelectorAll('.line')) node.classList.toggle('dim', Boolean(key) && node.getAttribute('data-series') !== key);
  }

  // ---------- Vạch dọc và khung thông tin ----------

  function showAt(time, pointer) {
    if (!layout) return;
    const cross = svg.querySelector('.cross');
    if (!cross) return;
    if (time === null || time < data.start || time > data.end) {
      cross.replaceChildren();
      drawLegend(null);
      return;
    }
    const { x, y, laid } = layout;
    const hits = laid.series.flatMap((line) => {
      if (!line.points.length) return [];
      const p = line.points[nearestIndex(line.points, time)];
      return Math.abs(p[0] - time) <= data.step * 0.75 ? [{ line, t: p[0], top: p[2], value: p[3] }] : [];
    });
    const at = hits.length ? hits[0].t : time;
    cross.replaceChildren(
      s('line', { x1: x(at), x2: x(at), y1: margin.top, y2: height - margin.bottom }),
      ...hits.map((hit) => s('circle', { cx: x(hit.t), cy: y(hit.top), r: 4, style: { '--c': hit.line.color } })));
    drawLegend(at);
    if (pointer) showTooltip(at, hits, pointer);
  }

  function showTooltip(time, hits, pointer) {
    const sorted = [...hits].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
    const shown = sorted.slice(0, TOOLTIP_LIMIT);
    const active = (data.bands || []).filter((b) => b.from <= time && time <= b.to);
    placeTooltip(pointer.x, pointer.y,
      h('div', { class: 'tooltip-time' }, dateTime(time * 1000, data.utc)),
      shown.length
        ? h('table', null, h('tbody', null, shown.map(({ line, value }) => h('tr', null,
          h('td', null, swatch(line)),
          h('td', { class: 'num' }, text(unit, value)),
          h('td', null, line.name, mode === 'mirror' ? ` (${directionOf(line).toLowerCase()})` : null)))))
        : h('div', null, 'Không có số đo ở thời điểm này'),
      sorted.length > shown.length ? h('div', { class: 'muted' }, `và ${sorted.length - shown.length} đường nữa`) : null,
      [...new Set(active.flatMap((b) => b.titles))].slice(0, 3).map((title) => h('div', { class: 'tooltip-alert' }, title)));
  }

  const timeOf = (clientX) => {
    const box = svg.getBoundingClientRect();
    const px = ((clientX - box.left) / box.width) * width;
    const t = data.start + ((px - margin.left) / layout.plotW) * (data.end - data.start);
    return Math.min(data.end, Math.max(data.start, t));
  };

  svg.addEventListener('pointermove', (event) => {
    if (!layout) return;
    if (brush) {
      brush.to = timeOf(event.clientX);
      const [a, b] = [Math.min(brush.from, brush.to), Math.max(brush.from, brush.to)];
      const rect = svg.querySelector('.brush');
      rect.setAttribute('x', layout.x(a));
      rect.setAttribute('width', layout.x(b) - layout.x(a));
      hideTooltip();
      return;
    }
    const t = timeOf(event.clientX);
    hover = { time: t, pointer: { x: event.clientX, y: event.clientY } };
    showAt(t, hover.pointer);
    setCrosshair(t, svg);
  });
  svg.addEventListener('pointerleave', () => {
    if (brush) return;
    hover = null;
    hideTooltip();
    showAt(null);
    setCrosshair(null, svg);
  });

  // Kéo ngang để phóng to một đoạn
  if (onZoom) {
    svg.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.pointerType === 'touch' || !layout) return;
      const from = timeOf(event.clientX);
      brush = { from, to: from };
      svg.setPointerCapture(event.pointerId);
    });
    const finish = (commit) => () => {
      if (!brush) return;
      const [a, b] = [Math.min(brush.from, brush.to), Math.max(brush.from, brush.to)];
      brush = null;
      hover = null;
      svg.querySelector('.brush')?.setAttribute('width', 0);
      if (commit && layout.x(b) - layout.x(a) > 8) onZoom(Math.floor(a), Math.max(Math.floor(a) + 60, Math.ceil(b)));
    };
    svg.addEventListener('pointerup', finish(true));
    svg.addEventListener('pointercancel', finish(false));
  }

  // Bàn phím: mũi tên trái/phải di chuyển vạch, giống rê chuột
  let keyTime = null;
  svg.addEventListener('keydown', (event) => {
    if (!layout || !['ArrowLeft', 'ArrowRight', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Escape') keyTime = null;
    else keyTime = Math.min(data.end, Math.max(data.start, (keyTime ?? data.end) + (event.key === 'ArrowLeft' ? -1 : 1) * data.step));
    const box = svg.getBoundingClientRect();
    if (keyTime === null) hideTooltip();
    showAt(keyTime, keyTime === null ? null : { x: box.left + (layout.x(keyTime) / width) * box.width, y: box.top + box.height / 2 });
    setCrosshair(keyTime, svg);
  });
  svg.addEventListener('blur', () => {
    if (keyTime === null) return; // không vẽ lại vô cớ: chú giải bị thay đúng lúc đang bấm thì mất cú bấm
    keyTime = null;
    hideTooltip();
    showAt(null);
    setCrosshair(null, svg);
  });

  const stopCrosshair = onCrosshair((time, source) => { if (source !== svg && data) showAt(time, null); });
  const observer = new ResizeObserver(([entry]) => {
    const next = Math.round(entry.contentRect.width);
    if (next && next !== width) { width = next; draw(); }
  });
  observer.observe(el);

  return {
    el,
    update(next) {
      data = next;
      if (isolated && !data.series.some((x) => x.key === isolated)) isolated = null;
      if (!brush) draw(); // đang kéo thì chờ, vẽ lại lúc này sẽ làm mất vùng đang chọn
    },
    csv: () => (data ? toCsv(data.series, unit, directions) : ''),
    data: () => data,
    destroy() { stopCrosshair(); observer.disconnect(); hideTooltip(); },
  };
}

/** Bảng số thay cho biểu đồ: cùng dữ liệu, đọc được bằng trình đọc màn hình. */
export function chartTable({ series, utc }, { unit, directions, mode }) {
  const times = [...new Set(series.flatMap((x) => x.points.map(([t]) => t)))].sort((a, b) => b - a);
  const lookup = series.map((x) => new Map(x.points));
  return h('div', { class: 'table-scroll chart-table', tabindex: 0 }, h('table', { class: 'grid-table' },
    h('thead', null, h('tr', null, h('th', null, 'Thời điểm'),
      series.map((x) => h('th', { class: 'num' }, x.name, mode === 'mirror' ? ` (${directions[x.side === 'down' ? 1 : 0].toLowerCase()})` : null)))),
    h('tbody', null, times.map((t) => h('tr', null, h('td', null, dateTime(t * 1000, utc)),
      lookup.map((m) => h('td', { class: 'num' }, split(unit, m.get(t)).filter(Boolean).join(' '))))))));
}
