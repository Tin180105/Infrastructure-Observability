// Phát hiện bất thường (FC-39 / Prototype T58): đối chiếu số đo thực tế từ Prometheus với baseline (Rolling MAD / Z-score / Static Threshold).

import { queryRange } from '../api.js';
import { chart } from '../catalog.js';
import { latest } from '../charts/data.js';
import { spark } from '../charts/small.js';
import { h, s, render } from '../dom.js';
import { clock, integer, text } from '../format.js';
import { live } from '../live.js';
import { hostOrder } from '../model.js';
import { state } from '../state.js';
import { windowOf } from '../time.js';
import { icon } from '../icons.js';
import { cell, dataTable, pill, tabsBar } from '../ui/parts.js';

const METHODS = [
  { id: 'mad', name: 'Rolling MAD', desc: 'Độ lệch tuyệt đối trung vị (cửa sổ trượt)', threshold: 3.0 },
  { id: 'zscore', name: 'Rolling Z-score', desc: 'Chuẩn hóa theo trung bình & độ lệch chuẩn trượt', threshold: 2.5 },
  { id: 'static', name: 'Static Threshold', desc: 'Ngưỡng cố định cảnh báo CPU/RAM > 80%', threshold: 80 },
];

function demoSeries(win) {
  const pts = [];
  const step = Math.max(60, Math.floor((win.end - win.start) / 60));
  for (let t = win.start, i = 0; t <= win.end; t += step, i++) {
    let val = 32 + Math.sin(i * 0.45) * 4.5 + Math.cos(i * 0.2) * 2.5;
    if (i === 24) val = 76;
    if (i === 48) val = 82;
    pts.push([t, Math.round(val * 10) / 10]);
  }
  return pts;
}

function detectAnomalies(points, methodId) {
  if (!points.length) return { mean: [], upper: [], lower: [], anomalies: [], maxScore: 0 };
  const vals = points.map((p) => p[1]).filter((v) => v !== null && !Number.isNaN(v));
  const sorted = [...vals].sort((a, b) => a - b);
  const med = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const devs = vals.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  const mad = (devs.length ? devs[Math.floor(devs.length / 2)] : 1) || 1;
  const avg = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
  const std = Math.sqrt(vals.reduce((a, b) => a + (b - avg) ** 2, 0) / Math.max(1, vals.length)) || 1;

  const anomalies = [];
  const upper = [];
  const lower = [];
  let maxScore = 0;

  for (const [t, v] of points) {
    if (v === null) {
      upper.push([t, null]);
      lower.push([t, null]);
      continue;
    }
    let score = 0;
    let hi = 80;
    let lo = 0;
    if (methodId === 'mad') {
      score = Math.abs(0.6745 * (v - med)) / mad;
      hi = Math.min(100, med + (3.0 * mad) / 0.6745);
      lo = Math.max(0, med - (3.0 * mad) / 0.6745);
    } else if (methodId === 'zscore') {
      score = Math.abs(v - avg) / std;
      hi = Math.min(100, avg + 2.5 * std);
      lo = Math.max(0, avg - 2.5 * std);
    } else {
      score = v / 80;
      hi = 80;
      lo = 0;
    }
    if (score > maxScore) maxScore = score;
    const isAnom = methodId === 'static' ? v > 80 : score >= (methodId === 'mad' ? 3.0 : 2.5);
    if (isAnom) anomalies.push({ t, v, score });
    upper.push([t, hi]);
    lower.push([t, lo]);
  }
  return { upper, lower, anomalies, maxScore };
}

function renderBaselineSvg(points, analysis) {
  const W = 820;
  const H = 220;
  const pad = { l: 44, r: 16, t: 16, b: 28 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;
  const valid = points.filter((p) => p[1] !== null);
  if (!valid.length) {
    return h('div', { class: 'empty' }, h('strong', null, 'Chưa có chuỗi dữ liệu'), h('p', null, 'Chọn "Dữ liệu mô phỏng" hoặc bật host để xem biểu đồ baseline.'));
  }
  const tMin = points[0][0];
  const tMax = points[points.length - 1][0] || tMin + 1;
  const xOf = (t) => pad.l + ((t - tMin) / Math.max(1, tMax - tMin)) * pw;
  const yOf = (v) => pad.t + ph - (Math.max(0, Math.min(100, v)) / 100) * ph;

  const gridLines = [0, 20, 40, 60, 80, 100].map((v) => {
    const y = yOf(v);
    return [
      s('line', { x1: pad.l, x2: W - pad.r, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1 }),
      s('text', { x: pad.l - 8, y: y + 4, 'text-anchor': 'end', fill: 'var(--ink-3)', 'font-size': 11 }, `${v}%`),
    ];
  }).flat();

  const xLabels = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
    const t = Math.round(tMin + (tMax - tMin) * frac);
    return s('text', { x: xOf(t), y: H - 6, 'text-anchor': 'middle', fill: 'var(--ink-3)', 'font-size': 11 }, clock(t * 1000, state.utc).slice(0, 5));
  });

  const bandPts = [
    ...analysis.upper.filter((p) => p[1] !== null).map((p) => `${xOf(p[0]).toFixed(1)},${yOf(p[1]).toFixed(1)}`),
    ...analysis.lower.slice().reverse().filter((p) => p[1] !== null).map((p) => `${xOf(p[0]).toFixed(1)},${yOf(p[1]).toFixed(1)}`),
  ];

  const lineD = valid.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${xOf(p[0]).toFixed(1)} ${yOf(p[1]).toFixed(1)}`).join(' ');

  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'flow-svg' },
    ...gridLines,
    ...xLabels,
    bandPts.length > 2 ? s('polygon', { points: bandPts.join(' '), fill: 'var(--accent)', 'fill-opacity': 0.14 }) : null,
    s('path', { d: lineD, fill: 'none', stroke: 'var(--accent-strong)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }),
    ...analysis.anomalies.map((a) => s('circle', { cx: xOf(a.t), cy: yOf(a.v), r: 4.5, fill: '#f97316', stroke: '#ffffff', 'stroke-width': 1.5 })));
}

export default function anomaliesPage(ctx) {
  const root = h('div', { class: 'page' });
  let source = 'live';
  let host = state.host || 'host-01';
  let metricId = 'cpu';
  let methodId = 'mad';
  let tab = 'compare';
  let loadedPoints = [];

  const body = h('div', { class: 'page' });

  async function loadAndDraw() {
    const hosts = live.topology ? hostOrder(live.topology).filter((x) => !live.topology.hosts[x].monitoring) : ['host-01', 'host-02'];
    if (!hosts.includes(host)) host = hosts[0] || 'host-01';
    const win = windowOf(state, Date.now());
    let pts = [];
    let isDemo = source === 'demo';
    if (!isDemo) {
      try {
        const c = chart(metricId);
        const q = c.queries({ host, w: Math.max(60, win.step * 4) })[0];
        const rows = await queryRange(q.expr, win, { signal: ctx.signal });
        pts = rows[0]?.points || [];
        if (!pts.length) isDemo = true;
      } catch {
        isDemo = true;
      }
    }
    if (isDemo && source === 'demo') pts = demoSeries(win);
    loadedPoints = pts;
    draw(hosts, win, isDemo);
  }

  function draw(hosts, win, usedFallback) {
    const analysis = detectAnomalies(loadedPoints, methodId);
    const currentVal = loadedPoints.length ? latest(loadedPoints, win) : null;
    const isMock = source === 'demo' || usedFallback;

    const sourceSel = h('select', { 'aria-label': 'Nguồn dữ liệu', onchange: (e) => { source = e.target.value; loadAndDraw(); } },
      h('option', { value: 'live', selected: source === 'live' }, 'Prometheus trực tiếp (Lab)'),
      h('option', { value: 'demo', selected: source === 'demo' }, 'Dữ liệu mô phỏng (T58)'));
    const hostSel = h('select', { 'aria-label': 'Máy chủ', onchange: (e) => { host = e.target.value; loadAndDraw(); } },
      hosts.map((hn) => h('option', { value: hn, selected: host === hn }, hn)));
    const metricSel = h('select', { 'aria-label': 'Chỉ số', onchange: (e) => { metricId = e.target.value; loadAndDraw(); } },
      h('option', { value: 'cpu', selected: metricId === 'cpu' }, 'CPU (%)'),
      h('option', { value: 'memory', selected: metricId === 'memory' }, 'RAM (%)'));
    const methodSel = h('select', { 'aria-label': 'Phương pháp', onchange: (e) => { methodId = e.target.value; draw(hosts, win, usedFallback); } },
      METHODS.map((m) => h('option', { value: m.id, selected: methodId === m.id }, m.name)));

    const filters = h('div', { class: 'filter-bar' },
      h('div', { class: 'filter-field' }, h('label', null, 'Nguồn dữ liệu'), sourceSel),
      h('div', { class: 'filter-field' }, h('label', null, 'Máy chủ'), hostSel),
      h('div', { class: 'filter-field' }, h('label', null, 'Chỉ số'), metricSel),
      h('div', { class: 'filter-field' }, h('label', null, 'Phương pháp'), methodSel),
      h('button', { type: 'button', class: 'btn teal', onclick: () => { source = 'demo'; loadAndDraw(); } }, icon('play', 14), 'Chạy demo'));

    const kpis = h('div', { class: 'kpi-grid' },
      miniCard(`${metricId === 'cpu' ? 'CPU' : 'RAM'} hiện tại`, text('percent', currentVal), loadedPoints, win, 'metric'),
      miniCard('Anomaly score cao nhất', analysis.maxScore ? analysis.maxScore.toFixed(2) : '–', loadedPoints, win, 'anomaly'),
      miniCard('3 phương pháp', 'MAD · Z-score · Static', [], win, 'service'),
      miniCard('Điểm bất thường', integer(analysis.anomalies.length), [], win, 'experiment'));

    const methodTable = dataTable([
      { key: 'name', label: 'Phương pháp', cell: (r) => h('strong', null, r.name) },
      { key: 'status', label: 'Trạng thái', cell: (r) => pill(r.id === methodId ? 'ok' : 'neutral', r.id === methodId ? 'Đang chạy' : 'Sẵn sàng') },
      { key: 'desc', label: 'Mô tả', cell: (r) => r.desc },
      { key: 'count', label: 'Bất thường phát hiện', num: true, cell: (r) => integer(detectAnomalies(loadedPoints, r.id).anomalies.length) },
    ], {
      rowKey: (r) => r.id,
      rowClass: (r) => (r.id === methodId ? 'is-selected' : null),
      onRowClick: (r) => { methodId = r.id; draw(hosts, win, usedFallback); },
    });
    methodTable.update(METHODS);

    const tabs = tabsBar([
      ['baseline', () => { tab = 'baseline'; draw(hosts, win, usedFallback); }, 'Baseline'],
      ['detect', () => { tab = 'detect'; draw(hosts, win, usedFallback); }, 'Phát hiện', analysis.anomalies.length],
      ['compare', () => { tab = 'compare'; draw(hosts, win, usedFallback); }, 'So sánh'],
      ['alert', () => { tab = 'alert'; draw(hosts, win, usedFallback); }, 'Tích hợp cảnh báo'],
    ], tab);

    const rightPanel = cell('Tích hợp cảnh báo', { span: 4, iconName: 'alert' },
      h('div', { class: 'form-stack' },
        h('div', { class: 'kv-row' }, h('dt', null, 'Mã yêu cầu'), h('dd', null, pill('warn', 'FC-39 · Đang phát triển'))),
        h('p', { class: 'note' }, 'Kênh: Hệ thống cảnh báo IMS. Phát hiện bất thường hỗ trợ nhận diện spike sớm; không đồng nghĩa sự cố nếu dịch vụ vẫn khỏe.'),
        h('div', { class: 'callout' }, icon('anomaly', 16), h('span', null, 'Giám sát dự báo: P1 (không thay thế luật Prometheus P0).'))));

    const leftBody = tab === 'detect'
      ? cell('Danh sách mốc bất thường', { span: 8 }, analysis.anomalies.length
        ? h('ul', { class: 'kv-list' }, analysis.anomalies.slice(0, 8).map((a) => h('li', { class: 'kv-row' },
          h('span', null, clock(a.t * 1000, state.utc)), h('strong', null, `${a.v.toFixed(1)}% (score ${a.score.toFixed(2)})`))))
        : h('p', { class: 'note' }, 'Không có điểm vượt ngưỡng trong khoảng đang xem.'))
      : cell('So sánh phương pháp', { span: 8 }, methodTable.el);

    render(body,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Phát hiện bất thường'), h('p', null, 'Đối chiếu số đo thực tế với dải baseline để phát hiện biến động sớm.')),
        pill(isMock ? 'warn' : 'teal', isMock ? 'DỮ LIỆU MÔ PHỎNG T58' : 'DỮ LIỆU THẬT LAB')),
      h('div', { class: 'callout' }, icon('experiment', 16),
        h('span', null, isMock ? 'Đang hiển thị chuỗi mô phỏng (hoặc host chưa gửi metric). Chuyển sang "Prometheus trực tiếp" khi host đang chạy.' : `Đang chạy ${METHODS.find((m) => m.id === methodId).name} trực tiếp trên chuỗi số đo của ${host}.`)),
      filters,
      kpis,
      cell(`${metricId === 'cpu' ? 'CPU' : 'RAM'} so với baseline`, {
        span: 12,
        action: h('span', { class: 'tag-badge' }, 'Bất thường không đồng nghĩa sự cố'),
      }, renderBaselineSvg(loadedPoints, analysis)),
      tabs,
      h('div', { class: 'board' }, leftBody, rightPanel));
  }

  function miniCard(title, value, pts, win, ic) {
    return h('div', { class: 'mini-kpi' },
      h('div', { class: 'mini-kpi-top' }, h('span', { class: 'mini-kpi-title' }, icon(ic, 16), title)),
      h('div', { class: 'mini-kpi-main' },
        h('span', { class: 'mini-kpi-num' }, String(value)),
        pts.length ? h('div', { class: 'mini-kpi-spark' }, spark({ ...win, points: pts, color: 'var(--accent)', max: 100, label: title })) : null));
  }

  render(root, body);
  loadAndDraw();
  ctx.onScope(() => loadAndDraw());
  return root;
}
