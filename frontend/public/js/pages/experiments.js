// Thực nghiệm & Đánh giá (Kịch bản S1..S8, KPI E2E & Recovery theo README mục 5-6).

import { h, s, render } from '../dom.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { integer } from '../format.js';
import { saveFile } from '../ui/files.js';
import { cell, dataTable, kpiCard, pill, tabsBar } from '../ui/parts.js';

const SCENARIOS = [
  { code: 'S1', name: 'CPU cao', rule: 'HostHighCpu', status: 'warn', statusText: 'Có firing', note: 'Cảnh báo CPU > 80% (for 2m) qua stress-ng trên ubuntu-target.', cmd: 'stress-ng --cpu 0 --timeout 300s' },
  { code: 'S2', name: 'Disk đầy', rule: 'HostDiskAlmostFull', status: 'warn', statusText: 'Đang theo dõi', note: 'Kiểm ngưỡng đĩa > 85% trên các điểm gắn hợp lệ.', cmd: 'Kiểm tra disk usage >= 85%' },
  { code: 'S3', name: 'Dừng demo-app', rule: 'EndpointDown', status: 'ok', statusText: 'Có số đo', note: 'Ghi nhận E2E và thời gian recovery qua ./scenarios/s3_service_down.sh.', cmd: './scenarios/s3_service_down.sh' },
  { code: 'S4', name: 'CPU tăng ngắn', rule: 'HostHighCpu', status: 'neutral', statusText: 'Chống giật giả', note: 'Spike < 2m không kích hoạt cảnh báo giả.', cmd: 'stress-ng --cpu 0 --timeout 45s' },
  { code: 'S6', name: 'Dừng DB (VM2)', rule: 'EndpointDown', status: 'ok', statusText: 'Chuỗi 3 tầng', note: '3 cảnh báo gom 1 sự cố: gốc demo-db, ảnh hưởng demo-app, demo-web.', cmd: 'docker stop n47-demo-db' },
  { code: 'S8', name: 'Stack lỗi (Watchdog)', rule: 'Watchdog', status: 'ok', statusText: 'Có log watchdog', note: 'VM2 ghi STACK_DOWN khi Prometheus/Alertmanager dừng.', cmd: 'docker compose stop prometheus' },
];

const RUNS = [
  { date: '23/12/2026', scenario: 'S3 (demo-app)', e2e: 51.3, recovery: 32.0, result: 'Đạt', evidence: 'docs/evidence/t55-*' },
  { date: '24/12/2026', scenario: 'S3 (demo-app)', e2e: 45.4, recovery: 28.9, result: 'Đạt', evidence: 'docs/evidence/t56-s3-*' },
  { date: '24/12/2026', scenario: 'S8 (Prometheus)', e2e: 226.8, recovery: null, result: 'Đạt', evidence: 'docs/evidence/t57-*' },
  { date: '24/12/2026', scenario: 'S8 (Alertmanager)', e2e: 115.9, recovery: null, result: 'Đạt', evidence: 'docs/evidence/t57-*' },
];

function kpiChartSvg() {
  const W = 320;
  const H = 120;
  const pts = [[70, 51.3], [240, 45.4]];
  const yOf = (v) => 18 + (60 - v) * 3.2;
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'flow-svg' },
    [40, 45, 50, 55, 60].map((v) => [
      s('line', { x1: 36, x2: W - 12, y1: yOf(v), y2: yOf(v), stroke: 'var(--line)', 'stroke-width': 1 }),
      s('text', { x: 30, y: yOf(v) + 4, 'text-anchor': 'end', fill: 'var(--ink-3)', 'font-size': 10 }, String(v)),
    ]).flat(),
    s('polygon', { points: `70,${yOf(40)} 70,${yOf(51.3)} 240,${yOf(45.4)} 240,${yOf(40)}`, fill: 'var(--accent)', 'fill-opacity': 0.16 }),
    s('line', { x1: 70, y1: yOf(51.3), x2: 240, y2: yOf(45.4), stroke: 'var(--accent)', 'stroke-width': 2.5 }),
    ...pts.map(([x, v]) => [
      s('circle', { cx: x, cy: yOf(v), r: 4.5, fill: 'var(--panel)', stroke: 'var(--accent)', 'stroke-width': 2.2 }),
      s('text', { x, y: yOf(v) - 10, 'text-anchor': 'middle', fill: 'var(--ink)', 'font-size': 11, 'font-weight': 700 }, String(v).replace('.', ',')),
    ]).flat(),
    s('text', { x: 70, y: H - 4, 'text-anchor': 'middle', fill: 'var(--ink-3)', 'font-size': 11 }, '23/12'),
    s('text', { x: 240, y: H - 4, 'text-anchor': 'middle', fill: 'var(--ink-3)', 'font-size': 11 }, '24/12'));
}

export default function experimentsPage(ctx) {
  const root = h('div', { class: 'page' });
  let tab = 'scenarios';
  let selected = SCENARIOS[2];

  const renderPage = () => {
    const openIncidents = (live.incidents || []).filter((i) => i.state === 'open').length;
    const ruleCount = live.rules.reduce((sum, g) => sum + g.rules.length, 0) || 10;

    const kpis = h('div', { class: 'kpi-grid' },
      kpiCard({ title: 'Backend pytest', sub: 'Unit, API, SQLite & Correlation', value: 'Đạt', iconName: 'query', tone: 'ok' }),
      kpiCard({ title: 'Watchdog pytest', sub: 'Kiểm logic STACK_DOWN / UP', value: 'Đạt', iconName: 'stack', tone: 'ok' }),
      kpiCard({ title: 'Promtool Rules', sub: `${integer(ruleCount)} luật đã nạp`, value: 'Đạt', iconName: 'metric', tone: 'teal' }),
      kpiCard({ title: 'Sự cố thực tế', sub: 'Đang ghi nhận trên backend', value: `${integer(openIncidents)} mở`, iconName: 'experiment', tone: openIncidents ? 'warn' : 'ok' }));

    const tabs = tabsBar([
      ['scenarios', () => { tab = 'scenarios'; renderPage(); }, 'Kịch bản', SCENARIOS.length],
      ['runs', () => { tab = 'runs'; renderPage(); }, 'Lần chạy', RUNS.length],
      ['kpi', () => { tab = 'kpi'; renderPage(); }, 'KPI'],
      ['report', () => { tab = 'report'; renderPage(); }, 'Báo cáo'],
    ], tab);

    const table = dataTable([
      { key: 'code', label: 'Mã', cell: (r) => h('strong', null, r.code), width: '54px' },
      { key: 'name', label: 'Kịch bản thử nghiệm', cell: (r) => r.name },
      { key: 'status', label: 'Trạng thái', cell: (r) => pill(r.status, r.statusText) },
      { key: 'note', label: 'Ghi chú', cell: (r) => r.note },
      { key: 'act', label: '', cell: (r) => h('button', { type: 'button', class: 'btn', onclick: () => { selected = r; renderPage(); } }, 'Xem chi tiết') },
    ], { rowKey: (r) => r.code, rowClass: (r) => (selected.code === r.code ? 'is-selected' : null), onRowClick: (r) => { selected = r; renderPage(); } });
    table.update(SCENARIOS);

    const runsTable = dataTable([
      { key: 'date', label: 'Ngày chạy', cell: (r) => r.date },
      { key: 'scenario', label: 'Kịch bản', cell: (r) => r.scenario },
      { key: 'e2e', label: 'E2E (giây)', num: true, cell: (r) => String(r.e2e).replace('.', ',') },
      { key: 'recovery', label: 'Recovery (giây)', num: true, cell: (r) => (r.recovery === null ? '–' : String(r.recovery).replace('.', ',')) },
      { key: 'evidence', label: 'Minh chứng', cell: (r) => h('code', { class: 'small' }, r.evidence) },
    ], { rowKey: (r) => `${r.date}-${r.scenario}` });
    runsTable.update(RUNS);

    const mainLeft = tab === 'runs'
      ? cell('Lịch sử các lần đo thực nghiệm', { span: 8 }, runsTable.el)
      : tab === 'kpi'
        ? cell('Tổng hợp KPI độ trễ phát hiện & phục hồi', { span: 8 }, runsTable.el)
        : tab === 'report'
          ? cell('Xuất báo cáo nghiệm thu', { span: 8 },
            h('p', { class: 'note' }, 'Xuất toàn bộ danh sách kịch bản S1..S8, kết quả đo thực nghiệm và số sự cố backend hiện tại sang tệp JSON.'),
            h('div', { style: { marginTop: '12px' } },
              h('button', {
                type: 'button', class: 'btn teal',
                onclick: () => saveFile('ims-bao-cao-thuc-nghiem.json', JSON.stringify({ exported_at: new Date().toISOString(), scenarios: SCENARIOS, runs: RUNS, incidents: live.incidents || [] }, null, 2), 'application/json'),
              }, icon('download', 15), 'Xuất báo cáo JSON')))
          : cell('Danh sách kịch bản kiểm thử (S1 – S8)', { span: 8 }, table.el);

    const rightKpi = cell(`KPI S3 · ${selected.code}: ${selected.name}`, { span: 4, iconName: 'experiment' },
      h('div', { class: 'form-stack' },
        h('div', { class: 'kv-list' },
          h('div', { class: 'kv-row' }, h('dt', null, 'Ngày 23/12'), h('dd', null, '51,3s → Recovery 32,0s')),
          h('div', { class: 'kv-row' }, h('dt', null, 'Ngày 24/12'), h('dd', null, '45,4s → Recovery 28,9s'))),
        h('strong', { class: 'small' }, 'E2E to Backend (giây)'),
        kpiChartSvg(),
        h('div', { class: 'code-preview' }, selected.cmd),
        h('button', {
          type: 'button', class: 'btn teal',
          onclick: () => saveFile('ims-kpi-s3.json', JSON.stringify({ exported_at: new Date().toISOString(), scenario: selected, runs: RUNS }, null, 2), 'application/json'),
        }, icon('download', 15), 'Xuất báo cáo')));

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Kiểm thử và đánh giá'), h('p', null, 'Tổng hợp kết quả CI (pytest/promtool) và các lần đo kịch bản thực tế trên Lab N4.7.')),
        pill('teal', 'LAB N4.7 · README MỤC 6')),
      kpis,
      tabs,
      h('div', { class: 'board' }, mainLeft, rightKpi));
  };

  renderPage();
  ctx.onLive(renderPage);
  return root;
}
