// Truy vấn: gõ PromQL tự do, xem dạng biểu đồ hoặc bảng. Có câu mẫu và tra tên metric.

import { metricNames, query, queryRange } from '../api.js';
import { lineChart } from '../charts/line.js';
import { h, render } from '../dom.js';
import { dateTime, integer, text } from '../format.js';
import { icon } from '../icons.js';
import { isLive, setScope, state } from '../state.js';
import { windowOf } from '../time.js';
import { saveFile } from '../ui/files.js';
import { colorByHost } from '../ui/metric.js';
import { plain } from '../ui/palette.js';
import { whenReady } from '../ui/block.js';
import { dataTable, empty, pageHead } from '../ui/parts.js';
import { toolUrl } from '../ui/tools.js';

/** [nhóm, [tên, câu PromQL, đơn vị]]. Bốn câu đầu lấy từ docs/promql-cheatsheet.md của nhóm. */
const SAMPLES = [
  ['Máy', [
    ['CPU đang dùng', '100 * (1 - avg by (host) (rate(node_cpu_seconds_total{mode="idle"}[5m])))', 'percent'],
    ['RAM đang dùng', '100 * (1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)', 'percent'],
    ['Mạng nhận theo card', 'rate(node_network_receive_bytes_total{device!~"lo|veth.*|docker.*|br-.*"}[5m])', 'Bps'],
    ['Dung lượng đĩa còn trống', 'node_filesystem_avail_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"}', 'bytes'],
    ['Đĩa trống dự kiến sau 24 giờ', 'predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[1h], 24 * 3600)', 'bytes'],
  ]],
  ['Container', [
    ['Năm container dùng CPU nhiều nhất', 'topk(5, 100 * sum by (host, name) (rate(container_cpu_usage_seconds_total{name!=""}[1m])))', 'percent'],
    ['RAM theo container', 'sum by (host, name) (container_memory_working_set_bytes{name!=""})', 'bytes'],
  ]],
  ['Endpoint', [
    ['Endpoint không phản hồi', 'probe_success == 0', 'count'],
    ['Lần thử chậm nhất trong 15 phút', 'max by (service) (max_over_time(probe_duration_seconds[15m]))', 'seconds'],
    ['Tỉ lệ phản hồi trong 1 giờ', '100 * avg by (service) (avg_over_time(probe_success[1h]))', 'percent'],
  ]],
  ['Cảnh báo và target', [
    ['Cảnh báo đang kích hoạt', 'ALERTS{alertstate="firing"}', 'count'],
    ['Target mất số đo', 'up == 0', 'count'],
    ['Metric nào sinh nhiều chuỗi nhất', 'topk(10, count by (__name__) ({__name__=~".+"}))', 'count'],
  ]],
];
const UNITS = [['count', 'Số thường'], ['percent', 'Phần trăm'], ['bytes', 'Dung lượng'], ['Bps', 'Tốc độ (B/s)'], ['seconds', 'Thời gian']];
const MAX_LINES = 24;
const MAX_METRICS = 60;

const unitFor = (expr) => SAMPLES.flatMap(([, items]) => items).find(([, e]) => e === expr)?.[2]
  || (/^\s*100\s*\*/.test(expr) ? 'percent' : /rate\([^)]*_bytes/.test(expr) ? 'Bps' : /_bytes/.test(expr) ? 'bytes' : /_seconds(?!_total)/.test(expr) ? 'seconds' : 'count');

/** Tên đường: chỉ giữ nhãn khác nhau giữa các đường, bớt phần lặp lại. */
function seriesNames(all) {
  const keys = [...new Set(all.flatMap((labels) => Object.keys(labels)))];
  const varying = keys.filter((key) => new Set(all.map((labels) => labels[key])).size > 1);
  return all.map((labels) => {
    const shown = varying.length ? varying.filter((key) => labels[key] !== undefined) : ['host', 'service', '__name__'].filter((key) => labels[key]).slice(0, 1);
    return shown.map((key) => (varying.length > 1 && !['host', 'service', 'name', '__name__'].includes(key) ? `${key}=${labels[key]}` : labels[key])).join(', ') || 'Kết quả';
  });
}

export default function queryPage(ctx) {
  let unit = unitFor(state.q || SAMPLES[0][1][0][1]);
  let view = 'chart';
  let last = null; // { expr, series, rows, win }
  let request = null;

  const input = h('textarea', { rows: 3, spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Câu PromQL', value: state.q || SAMPLES[0][1][0][1] });
  const units = h('select', { 'aria-label': 'Đơn vị hiển thị', onchange: () => { unit = units.value; draw(); } }, UNITS.map(([id, label]) => h('option', { value: id }, label)));
  const views = h('div', { class: 'segments', role: 'group', 'aria-label': 'Cách xem' });
  const summary = h('p', { class: 'note', role: 'status' });
  const result = h('div', { class: 'query-result' });
  let chart = null;

  const submit = () => {
    const expr = input.value.trim();
    if (!expr) return;
    if (expr === state.q) run();
    else setScope({ q: expr }); // ghi vào URL để gửi link được; onScope bên dưới sẽ chạy
  };
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); submit(); } });

  async function run() {
    const expr = (state.q || input.value).trim();
    request?.abort();
    const mine = new AbortController();
    request = mine;
    const signal = AbortSignal.any([ctx.signal, mine.signal]);
    const win = windowOf(state, Date.now());
    if (!last || last.expr !== expr) summary.textContent = 'Đang chạy.';
    try {
      const [ranges, now] = await Promise.all([queryRange(expr, win, { signal }), query(expr, { signal, time: win.end })]);
      if (request !== mine) return;
      const names = seriesNames(ranges.map((r) => r.labels));
      const series = ranges.map((r, i) => ({ key: JSON.stringify(r.labels), name: names[i], labels: r.labels, host: r.labels.host, points: r.points, color: null }));
      colorByHost(series);
      last = { expr, series, rows: now, win };
      result.classList.remove('stale');
      draw();
    } catch (error) {
      if (mine.signal.aborted || ctx.signal.aborted) return;
      last = null;
      dropChart();
      summary.textContent = '';
      render(result, error.unreachable ? empty(error.message, 'Kiểm bằng: docker compose ps prometheus')
        : h('div', { class: 'empty' }, h('strong', null, 'Prometheus không chạy được câu này'), h('pre', { class: 'query-error' }, error.message)));
    }
  }

  function dropChart() { chart?.destroy(); chart = null; }

  function draw() {
    units.value = unit;
    render(views, [['chart', 'Biểu đồ'], ['table', 'Bảng']].map(([id, label]) => h('button', { type: 'button', 'data-key': `v-${id}`, 'aria-pressed': String(view === id), onclick: () => { view = id; draw(); } }, label)));
    if (!last) return;
    const { series, rows, win } = last;
    if (!series.length && !rows.length) {
      dropChart();
      summary.textContent = '';
      render(result, empty('Câu này chạy được nhưng không có kết quả', 'Với câu dạng "== 0" thì đây là tin tốt: không có mục nào như vậy. Còn lại, kiểm tên metric và nhãn ở khung bên cạnh.'));
      return;
    }
    if (view === 'table') {
      dropChart();
      summary.textContent = `${integer(rows.length)} kết quả tại ${dateTime(win.end * 1000, state.utc)}.`;
      // Nhãn giống nhau ở mọi dòng thì ghi một lần ở trên, bảng chỉ giữ phần khác nhau.
      const all = [...new Set(rows.flatMap((r) => Object.keys(r.labels)))];
      const keys = rows.length > 1 ? all.filter((key) => new Set(rows.map((r) => r.labels[key])).size > 1) : all;
      const common = all.filter((key) => !keys.includes(key)).map((key) => `${key}=${rows[0].labels[key]}`);
      if (common.length) summary.textContent += ` Nhãn chung: ${common.join(', ')}.`;
      const table = dataTable([
        ...keys.map((key) => ({ key, label: key, sort: (r) => r.labels[key], cell: (r) => r.labels[key] ?? '' })),
        { key: 'value()', label: 'Giá trị', num: true, sort: (r) => r.value, cell: (r) => h('b', { title: String(r.value) }, text(unit, r.value)) },
      ], { sortKey: 'value()', emptyState: empty('Không có kết quả tại thời điểm cuối', 'Xem dạng biểu đồ để thấy các thời điểm trước.') });
      table.update(rows);
      render(result, table.el);
      return;
    }
    const shown = [...series].sort((a, b) => (b.points.at(-1)?.[1] ?? 0) - (a.points.at(-1)?.[1] ?? 0)).slice(0, MAX_LINES);
    summary.textContent = series.length > MAX_LINES ? `Vẽ ${MAX_LINES} đường lớn nhất trên ${integer(series.length)}. Thêm bộ lọc nhãn hoặc topk() để thu hẹp.` : `${integer(series.length)} đường.`;
    if (!chart || chart.unit !== unit) {
      dropChart();
      chart = lineChart({ unit, height: 340, label: last.expr, onZoom: (from, to) => setScope({ from, to }) });
      chart.unit = unit;
      render(result, chart.el);
    }
    chart.update({ series: shown, ...win, utc: state.utc });
  }

  const pick = (expr, nextUnit) => { input.value = expr; unit = nextUnit; submit(); input.focus(); };
  ctx.cleanup(dropChart);
  ctx.onScope((changed) => {
    if (changed.has('path')) return;
    if (changed.has('q') && state.q) {
      if (input.value.trim() !== state.q) input.value = state.q; // nút Quay lại của trình duyệt
      unit = unitFor(state.q);
    }
    if (['q', 'range', 'from', 'to'].some((k) => changed.has(k)) || (changed.has('paused') && !state.paused)) run();
    else draw();
  });
  draw();
  whenReady(ctx, () => ctx.every(30, async () => { if (!last || isLive()) await run(); })); // chờ topology để biết màu của từng máy

  return h('div', { class: 'page' }, pageHead('Truy vấn PromQL', 'Đọc thẳng từ Prometheus. Câu và khoảng thời gian nằm trên URL nên gửi link là mở lại đúng kết quả.'),
    h('div', { class: 'query-page' },
      h('div', { class: 'board' }, h('div', { class: 'cell span-12' }, h('div', { class: 'query-box' }, input),
        h('div', { class: 'toolbar' }, h('button', { type: 'button', class: 'btn primary', onclick: submit }, icon('play', 14), 'Chạy', h('kbd', null, 'Ctrl Enter')), views, units,
          h('button', { type: 'button', class: 'btn', onclick: () => {
            if (!last) return;
            if (chart) saveFile('ims-truy-van.csv', chart.csv(), 'text/csv');
            else saveFile('ims-truy-van.json', JSON.stringify({ query: last.expr, time: last.win.end, result: last.rows }, null, 2), 'application/json');
          } }, icon('download', 15), 'Tải kết quả'),
          h('a', { class: 'btn', target: '_blank', rel: 'noopener noreferrer', href: toolUrl('prometheus', '/graph'), onclick: (event) => { event.currentTarget.href = toolUrl('prometheus', `/graph?g0.expr=${encodeURIComponent(input.value)}&g0.tab=0`); } }, 'Mở trong Prometheus', icon('external', 14))),
        summary, result)),
      library(ctx, pick, input)));
}

// ---------- Câu mẫu và tên metric ----------

function library(ctx, pick, input) {
  let names = null;
  const search = h('input', { type: 'search', placeholder: 'Tìm câu mẫu hoặc tên metric', 'aria-label': 'Tìm câu mẫu hoặc tên metric' });
  const body = h('div', { class: 'library-list' });

  const insert = (name) => {
    const { selectionStart: from, selectionEnd: to, value } = input;
    input.value = value.slice(0, from) + name + value.slice(to);
    input.focus();
    input.setSelectionRange(from + name.length, from + name.length);
  };
  const draw = () => {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    const match = (value) => words.every((w) => plain(value).includes(w));
    const groups = SAMPLES.map(([group, items]) => [group, items.filter(([label, expr]) => match(`${group} ${label} ${expr}`))]).filter(([, items]) => items.length);
    const metrics = words.length && names ? names.filter((m) => match(`${m.name} ${m.help}`)) : [];
    render(body,
      groups.map(([group, items]) => h('section', null, h('h4', null, group), items.map(([label, expr, unit]) => h('button', { type: 'button', title: expr, onclick: () => pick(expr, unit) }, label)))),
      metrics.length ? h('section', null, h('h4', null, `Metric (${integer(metrics.length)})`), metrics.slice(0, MAX_METRICS).map((m) => h('button', { type: 'button', class: 'metric-name', title: 'Bấm để chèn vào chỗ con trỏ', onclick: () => insert(m.name) },
        h('code', null, m.name), h('span', { class: 'muted small' }, m.help)))) : null,
      metrics.length > MAX_METRICS ? h('p', { class: 'muted small' }, `Còn ${integer(metrics.length - MAX_METRICS)} metric nữa, gõ thêm để thu hẹp.`) : null,
      !groups.length && !metrics.length ? empty('Không tìm thấy', 'Thử "cpu", "memory", "probe" hoặc "container".') : null,
      !words.length ? h('p', { class: 'muted small' }, names ? `Gõ để tìm trong ${integer(names.length)} metric đang có.` : 'Gõ để tìm theo tên metric.') : null);
  };
  search.addEventListener('input', draw);
  draw();
  metricNames({ signal: ctx.signal }).then((list) => { names = list; draw(); }, () => { /* không có danh sách thì vẫn dùng được câu mẫu */ });
  return h('aside', { class: 'cell library', 'aria-label': 'Câu mẫu và tên metric' }, search, body);
}
