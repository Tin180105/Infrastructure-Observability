// Giám sát hệ thống IMS (Ảnh 7): 4 thẻ Prometheus/Grafana/Alertmanager/Backend + Trạng thái target + Watchdog VM2 + Dòng sự kiện + Nguồn dữ liệu + Blackbox logs.

import * as api from '../api.js';
import { chart } from '../catalog.js';
import { spark } from '../charts/small.js';
import { h, render, renderIfChanged } from '../dom.js';
import { ago, clock, dateTime, duration, integer, parseTime, text } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { alertTitle, serviceWord } from '../model.js';
import { state } from '../state.js';
import { windowOf } from '../time.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { loadChart } from '../ui/metric.js';
import { cell, dataTable, empty, hostTag, pill } from '../ui/parts.js';

const EVENT_WORDS = {
  START: ['neutral', 'STACK_START'],
  STACK_UP: ['ok', 'STACK_UP'],
  STACK_DOWN: ['crit', 'STACK_DOWN'],
};

function eventMeta({ event, detail }) {
  const alert = event === 'ALERT' && /^(\S+) (firing|resolved) \((.*)\)$/.exec(detail);
  if (alert) {
    return [alert[2] === 'firing' ? 'warn' : 'ok', alert[1], alertTitle({ alertname: alert[1], service: alert[3] })];
  }
  return [...(EVENT_WORDS[event] || ['neutral', event]), detail];
}

export default function stackPage(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const cardsWrap = h('div', { class: 'kpi-grid' });
    const watchdogWrap = h('div');
    const eventsWrap = h('div');
    const sourcesWrap = h('div');
    const targetWrap = h('div');
    const logsWrap = h('div');

    let ratios = new Map();
    let scrapeSeries = [];
    let backend = null;

    const key = (labels) => `${labels.job}/${labels.instance}`;

    const table = dataTable([
      { key: 'job', label: 'Target (job)', sort: (r) => r.labels.job, cell: (r) => h('span', null, h('strong', null, r.labels.job), h('span', { class: 'muted small' }, ` (${r.labels.service || r.labels.host || ''})`)) },
      { key: 'health', label: 'Trạng thái', sort: (r) => r.health, cell: (r) => pill(r.health === 'up' ? 'ok' : r.health === 'down' ? 'crit' : 'neutral', r.health === 'up' ? 'UP' : r.health === 'down' ? 'DOWN' : 'No Data') },
      { key: 'last', label: 'Lần scrape gần nhất', num: true, sort: (r) => r.lastScrape, cell: (r) => clock(parseTime(r.lastScrape), state.utc) },
      { key: 'took', label: 'Scrape time', num: true, sort: (r) => r.lastScrapeDuration, cell: (r) => text('seconds', r.lastScrapeDuration) },
      { key: 'ratio', label: 'Tỉ lệ thành công', num: true, sort: (r) => r.ratio, cell: (r) => text('percent', r.ratio === null ? null : r.ratio * 100) },
    ], { sortKey: 'job', descending: false, rowKey: (r) => key(r.labels), emptyState: empty('Chưa đọc được danh sách target', 'Kiểm Prometheus.') });

    const bbTable = dataTable([
      { key: 'svc', label: 'Target', cell: (r) => h('strong', null, r.service) },
      { key: 'proto', label: 'Prober', cell: (r) => (r.instance?.startsWith('http') ? 'http' : 'tcp') },
      { key: 'st', label: 'Kết quả', cell: (r) => pill(r.up ? 'ok' : r.up === false ? 'crit' : 'neutral', r.up ? 'UP' : r.up === false ? 'DOWN' : 'No Data') },
      { key: 'lat', label: 'Thời gian phản hồi', num: true, cell: (r) => (r.up ? text('seconds', r.latency) : '–') },
    ], { rowKey: (r) => r.service });

    function draw() {
      const { targets, watchdog } = live;
      const upCount = (targets || []).filter((t) => t.health === 'up').length;
      const totalCount = (targets || []).length;
      const grafanaTarget = (targets || []).find((t) => t.labels.job === 'grafana' || t.labels.service === 'grafana');
      const win = windowOf(state, Date.now());
      const promPts = scrapeSeries[0]?.points || [];

      const compCard = (name, okFlag, metricLabel, metricVal, ic, pts = []) => h('div', { class: 'mini-kpi' },
        h('div', { class: 'mini-kpi-top' },
          h('span', { class: 'mini-kpi-title' }, icon(ic, 17), h('strong', { style: { color: 'var(--ink)' } }, name)),
          pill(okFlag === true ? 'ok' : okFlag === false ? 'crit' : 'neutral', okFlag === true ? 'UP' : okFlag === false ? 'DOWN' : 'No Data')),
        h('div', { class: 'mini-kpi-main' },
          h('div', null, h('div', { class: 'muted small' }, metricLabel), h('span', { class: 'mini-kpi-num' }, metricVal)),
          pts.length ? h('div', { class: 'mini-kpi-spark' }, spark({ ...win, points: pts, color: 'var(--accent)', max: null, label: name })) : null));

      render(cardsWrap,
        compCard('Prometheus', api.health.prometheus.ok, 'Targets UP', `${upCount}/${totalCount}`, 'target', promPts),
        compCard('Grafana', grafanaTarget ? grafanaTarget.health === 'up' : null, 'Endpoint', grafanaTarget?.lastScrapeDuration ? text('seconds', grafanaTarget.lastScrapeDuration) : '–', 'overview'),
        compCard('Alertmanager', api.health.alertmanager.ok, 'Cảnh báo giữ', integer(live.alerts.length), 'alert'),
        compCard('Backend API', api.health.backend.ok === true && backend?.db === 'up', 'DB SQLite', backend?.db === 'up' ? 'UP' : '–', 'stack'));

      const rows = (targets || []).map((t) => ({ ...t, ratio: ratios.get(key(t.labels)) ?? null }));
      table.update(rows);
      render(targetWrap, cell(`Trạng thái target (Prometheus) · ${upCount}/${totalCount} UP`, { span: 12, iconName: 'target' }, table.el));

      bbTable.update([...live.services.values()].filter((s) => s.host));
      render(logsWrap, h('div', { class: 'board' },
        cell('Blackbox / Health Probes', { span: 6, iconName: 'service' }, bbTable.el),
        cell('Tóm tắt đường cảnh báo', { span: 6, iconName: 'stack' },
          h('dl', { class: 'kv-list' },
            h('div', { class: 'kv-row' }, h('dt', null, 'Prometheus'), h('dd', null, pill(api.health.prometheus.ok ? 'ok' : 'crit', api.health.prometheus.ok ? 'Đang chạy' : 'Mất kết nối'))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Alertmanager'), h('dd', null, pill(api.health.alertmanager.ok ? 'ok' : 'crit', api.health.alertmanager.ok ? 'Đang chạy' : 'Mất kết nối'))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Backend SQLite'), h('dd', null, pill(api.health.backend.ok && backend?.db === 'up' ? 'ok' : 'crit', backend?.db === 'up' ? 'Đang ghi nhận' : 'Lỗi'))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Tổng đợt cảnh báo đã lưu'), h('dd', null, live.history ? integer(live.history.length) : '–'))))));

      const wdTone = !watchdog ? 'crit' : watchdog.state === 'up' ? 'ok' : watchdog.state === 'waiting' ? 'warn' : 'crit';
      const wdLabel = !watchdog ? 'DOWN' : watchdog.state === 'up' ? 'UP' : watchdog.state === 'waiting' ? 'Chờ tín hiệu' : 'Mất tín hiệu';
      render(watchdogWrap, cell('Watchdog — VM2', { iconName: 'host' },
        h('div', { class: 'form-stack' },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            pill(wdTone, wdLabel),
            watchdog ? h('span', { class: 'muted small' }, `Timeout ${integer(watchdog.timeout)}s`) : null),
          watchdog
            ? h('p', { class: 'note' }, `Heartbeat gần nhất cách đây ${ago(watchdog.seconds_since_last)}.`)
            : h('p', { class: 'note' }, 'Không đọc được host-02:9099. Khi VM2 chưa bật, Watchdog báo mất kết nối.'))));

      const evs = live.watchdog?.events ? [...live.watchdog.events].reverse().slice(0, 6) : [];
      render(eventsWrap, cell('Dòng sự kiện (Stack & Watchdog)', { iconName: 'clock' },
        evs.length ? h('div', { class: 'v-timeline' }, evs.map((e) => {
          const [tone, code, det] = eventMeta(e);
          return h('div', { class: 'v-tl-item' },
            h('span', { class: `v-tl-dot ${tone}` }),
            h('div', null, h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px' } }, pill(tone, code), h('span', { class: 'muted small' }, dateTime(parseTime(e.time), state.utc))),
              h('p', { class: 'small muted', style: { marginTop: '2px' } }, det)));
        })) : h('p', { class: 'note' }, 'Chưa có sự kiện Watchdog từ VM2.')));

      render(sourcesWrap, cell('Nguồn dữ liệu', { iconName: 'query' },
        h('dl', { class: 'kv-list' },
          Object.entries(api.SOURCES).map(([k, src]) => h('div', { class: 'kv-row' },
            h('dt', null, src.name),
            h('dd', null, pill(api.health[k].ok === true ? 'ok' : api.health[k].ok === false ? 'crit' : 'neutral',
              api.health[k].ok === true ? 'Đang kết nối' : api.health[k].ok === false ? 'Mất kết nối' : 'Đang kiểm')))))));
    }

    ctx.onLive(draw);
    ctx.every(10, async () => { try { backend = await api.backendHealth({ signal: ctx.signal }); } catch { backend = null; } if (!ctx.signal.aborted) draw(); });
    liveBlock(ctx, h('div'), {
      async load(win, signal) {
        const [r, sc] = await Promise.all([
          api.query(`avg_over_time(up[${win.end - win.start}s])`, { signal, time: win.end }).catch(() => []),
          loadChart(chart('scrape-duration'), { host: '' }, win, signal).catch(() => ({ series: [] })),
        ]);
        return { r, sc: sc.series };
      },
      draw({ r, sc }) {
        ratios.clear();
        for (const row of r) ratios.set(key(row.labels), row.value);
        scrapeSeries = sc;
        draw();
      },
    });

    draw();
    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Giám sát hệ thống IMS'), h('p', null, 'Theo dõi sức khỏe Prometheus, Alertmanager, Grafana, Backend API và Watchdog trên VM2.')),
        pill('teal', 'TỰ GIÁM SÁT STACK')),
      cardsWrap,
      h('div', { class: 'split-grid' },
        h('div', { class: 'side-panel' }, targetWrap, logsWrap),
        h('div', { class: 'side-panel' }, watchdogWrap, eventsWrap, sourcesWrap)));
  });
  return root;
}
