// Biểu đồ có nối dữ liệu: đọc PromQL từ catalog.js, tự làm mới, kèm bảng số, CSV và công thức.

import { queryRange } from '../api.js';
import { splitThreshold } from '../catalog.js';
import { chartTable, lineChart } from '../charts/line.js';
import { mergeBands } from '../charts/data.js';
import { hostColor, shade, slotColor } from '../colors.js';
import { h, render } from '../dom.js';
import { parseTime, tick } from '../format.js';
import { icon } from '../icons.js';
import { live, ruleThreshold } from '../live.js';
import { alertTitle, sharesMachineWith } from '../model.js';
import { isLive, setScope, state } from '../state.js';
import { rateWindow, windowOf } from '../time.js';
import { saveFile } from './files.js';
import { toolUrl } from './tools.js';
import { empty, problem } from './parts.js';

/** Cảnh báo đã lưu ở backend thành vùng tô trên biểu đồ. match(row) chọn cảnh báo liên quan. */
function alertBands(match) {
  return mergeBands((live.history || []).filter(match).map((row) => ({
    from: parseTime(row.starts_at) / 1000,
    to: (parseTime(row.ends_at) ?? parseTime(row.t_resolved) ?? Date.now()) / 1000,
    level: row.severity === 'critical' ? 'critical' : 'warning',
    title: alertTitle(row.labels),
  })));
}

/** Kết quả truy vấn thành các đường có tên và màu cố định. */
function toSeries(queries, results) {
  const series = queries.flatMap((q, qi) => results[qi].map((r) => ({
    key: `${qi}:${JSON.stringify(r.labels)}`,
    name: typeof q.name === 'function' ? q.name(r.labels) : q.name,
    labels: r.labels,
    host: r.labels.host,
    side: q.side,
    order: q.slot === undefined && !q.status ? 0 : qi, // xếp chồng thì giữ thứ tự khai báo
    points: r.points,
    color: q.status ? 'var(--crit)' : q.slot !== undefined ? slotColor(q.slot) : null,
  })));
  colorByHost(series);
  return series.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'vi') || String(a.side).localeCompare(String(b.side)));
}

/** Đường chưa có màu: cùng một máy thì cùng tông, độ đậm theo thứ tự tên để không đổi giữa các lần làm mới. */
export function colorByHost(series) {
  const namesByHost = new Map();
  for (const x of series) if (!x.color) (namesByHost.get(x.host) || namesByHost.set(x.host, new Set()).get(x.host)).add(x.name);
  for (const x of series) {
    if (x.color) continue;
    const names = [...namesByHost.get(x.host)].sort();
    Object.assign(x, shade(x.host ? hostColor(x.host) : slotColor(4), names.indexOf(x.name)));
  }
}

/** Đọc một biểu đồ của danh mục cho phạm vi đang chọn. Dùng chung cho biểu đồ và các ô số. */
export async function loadChart(def, scope, win, signal) {
  const queries = def.queries({ ...scope, w: rateWindow(win.step) });
  const results = await Promise.all(queries.map((q) => queryRange(q.expr, win, { signal })));
  return { queries, series: toSeries(queries, results) };
}

/** Vì sao biểu đồ này không áp dụng cho máy đang chọn; null nếu áp dụng được. */
export function whyNotApplicable(def, host) {
  if (def.needs !== 'node' || !host || !live.topology) return null;
  if (!live.topology.hosts[host]?.monitoring) return null;
  const partner = sharesMachineWith(live.topology, host)[0];
  return partner
    ? `${host} là máy logic, chạy chung máy ảo với ${partner} nên không có số đo riêng. Xem ${partner}.`
    : `${host} không có Node Exporter.`;
}

/**
 * options: { host, service, title, height, span, lazy, window, bands }
 * host/service cố định thì không theo bộ lọc trên thanh công cụ.
 * window(): khoảng xem riêng (trang sự cố), thay cho khoảng đang chọn trên thanh công cụ.
 */
export function metricChart(ctx, def, options = {}) {
  const title = options.title || def.title;
  const max = def.max ?? null;
  const chart = lineChart({
    unit: def.unit, mode: def.mode, max, height: options.height, label: title, directions: def.directions,
    onZoom: options.window ? null : (from, to) => setScope({ from, to }),
  });
  ctx.cleanup(chart.destroy);

  const message = h('div', { class: 'chart-message' }, h('span', { class: 'muted' }, 'Đang đọc số đo'));
  const extra = h('div', { class: 'chart-extra' });
  let view = 'chart';        // 'chart' | 'table'
  let showFormula = false;
  let last = null;           // { queries, series, win }
  let fetchedAt = 0;
  let request = null;
  let visible = !options.lazy;
  let drawn = '';            // ngưỡng và vùng cảnh báo của lần vẽ gần nhất

  const button = (name, label, onclick, props) => h('button', { type: 'button', class: 'icon-btn', title: label, 'aria-label': `${label}: ${title}`, onclick, ...props }, icon(name, 16));
  const formulaButton = button('query', 'Xem công thức PromQL', () => { showFormula = !showFormula; formulaButton.setAttribute('aria-pressed', String(showFormula)); drawExtra(); }, { 'aria-pressed': 'false' });
  const tableButton = button('table', 'Xem dạng bảng', () => { view = view === 'chart' ? 'table' : 'chart'; tableButton.setAttribute('aria-pressed', String(view === 'table')); drawExtra(); }, { 'aria-pressed': 'false' });
  const csvButton = button('download', 'Tải CSV', download);

  const body = h('div', { class: 'chart-body' }, chart.el, message);
  const el = h('section', { class: `cell span-${options.span || 6} metric`, id: options.anchor || null },
    h('header', { class: 'cell-head' }, h('h3', null, title), h('div', { class: 'cell-actions' }, formulaButton, tableButton, csvButton)),
    h('p', { class: 'note' }, def.note), body, extra);

  function download() {
    const csv = chart.csv();
    if (!csv) return;
    const stamp = new Date(last.win.end * 1000).toISOString().slice(0, 16).replace(/[:T]/g, '-');
    saveFile(`ims-${def.id}${options.host ? `-${options.host}` : ''}-${stamp}.csv`, csv, 'text/csv');
  }

  function drawExtra() {
    chart.el.hidden = view === 'table';
    const queries = last?.queries || def.queries({ host: options.host ?? state.host, service: options.service, w: 60 });
    render(extra,
      view === 'table' && last?.series.length ? chartTable({ series: last.series, utc: state.utc }, { unit: def.unit, directions: def.directions, mode: def.mode }) : null,
      showFormula ? h('div', { class: 'formula' }, queries.map((q) => h('div', null,
        h('code', null, q.expr),
        h('a', { href: toolUrl('prometheus', `/graph?g0.expr=${encodeURIComponent(q.expr)}&g0.tab=0`), target: '_blank', rel: 'noopener noreferrer', class: 'external' }, 'Mở trong Prometheus', icon('external', 13))))) : null);
  }

  function show(content) {
    message.hidden = !content;
    if (content) render(message, content);
  }

  /** Đường ngưỡng và vùng cảnh báo: đổi theo luật và sự cố, không theo nhịp đọc số đo. */
  function overlays() {
    const threshold = def.rule ? ruleThreshold(def.rule, splitThreshold) : null;
    const host = options.host ?? state.host;
    return {
      refs: threshold === null ? [] : [{ value: threshold, label: `ngưỡng cảnh báo ${tick(def.unit, threshold)}` }],
      bands: options.bands ? options.bands() : alertBands((row) => row.labels.scope !== 'stack'
        && (!host || row.host === host) && (!options.service || row.service === options.service)),
    };
  }

  function draw(over = overlays()) {
    drawn = JSON.stringify(over);
    chart.update({ series: last.series, ...last.win, utc: state.utc, ...over });
    drawExtra();
  }

  async function load() {
    const host = options.host ?? state.host;
    const reason = whyNotApplicable(def, host);
    chart.el.classList.toggle('blank', Boolean(reason));
    if (reason) { last = null; show(empty('Không áp dụng cho máy này', reason)); return; }
    request?.abort();
    const mine = new AbortController();
    request = mine;
    const win = options.window ? options.window() : windowOf(state, Date.now());
    fetchedAt = Date.now();
    try {
      const result = await loadChart(def, { host: def.global ? '' : host, service: options.service }, win, AbortSignal.any([ctx.signal, mine.signal]));
      if (request !== mine) return;
      last = { ...result, win };
      el.classList.remove('stale');
      const hasData = result.series.some((x) => x.points.some(([, v]) => v !== null));
      chart.el.classList.toggle('blank', !hasData);
      show(hasData ? null : empty('Không có số đo trong khoảng này', options.service
        ? `Prometheus chưa có dữ liệu loại này cho ${options.service}.` : 'Thử chọn khoảng thời gian khác, hoặc xem trang Tự giám sát để biết target nào mất kết nối.'));
      draw();
    } catch (error) {
      if (mine.signal.aborted || ctx.signal.aborted) return;
      // Giữ hình cũ nhưng làm mờ, và nói rõ là số cũ.
      el.classList.add('stale');
      if (!last) chart.el.classList.add('blank');
      show(problem(last ? `${error.message}. Hình bên dưới là số cũ.` : error.message));
    }
  }

  const due = () => Date.now() - fetchedAt >= Math.min(60, Math.max(15, last?.win.step || 15)) * 1000 - 500;

  ctx.onScope((changed) => {
    if (changed.has('path')) return;
    if (['host', 'range', 'from', 'to', 'paused'].some((k) => changed.has(k))) {
      if (changed.has('paused') && state.paused) return;
      if (visible) { if (last) el.classList.add('loading'); load().finally(() => el.classList.remove('loading')); } else fetchedAt = 0;
    } else if (last) draw();
  });

  if (options.lazy) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && (!last || due())) load();
    }, { rootMargin: '240px' });
    observer.observe(el);
    ctx.cleanup(() => observer.disconnect());
  }
  ctx.every(5, async () => {
    if (visible && (!last || (isLive() && due()))) await load();
    else if (last && visible) {
      const over = overlays();
      if (JSON.stringify(over) !== drawn) draw(over);
    }
  });

  return el;
}

/** Danh mục có mục "mỗi máy một biểu đồ": trả danh sách máy cần vẽ cho phạm vi hiện tại. */
export function hostsFor(def, host) {
  if (def.per !== 'host') return [null];
  const names = live.topology ? Object.keys(live.topology.hosts).filter((name) => !live.topology.hosts[name].monitoring).sort() : [];
  return host ? names.filter((name) => name === host) : names;
}
