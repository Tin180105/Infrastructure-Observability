// Tổng quan hạ tầng (Ảnh 1): 4 thẻ KPI, 2 biểu đồ CPU/RAM & Disk/Network, 3 bảng Trạng thái máy chủ / Dịch vụ / Incident gần đây + tóm tắt sự cố trực tiếp.

import { health, query } from '../api.js';
import { NOW, chart } from '../catalog.js';
import { lineChart } from '../charts/line.js';
import { h, render, renderIfChanged } from '../dom.js';
import { dateTime, duration, text } from '../format.js';
import { levelMark } from '../icons.js';
import { live } from '../live.js';
import { hostOrder, serviceWord, WORD_LEVEL } from '../model.js';
import { href, state } from '../state.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { loadChart } from '../ui/metric.js';
import { cell, dataTable, hostTag, kpiCard, pill } from '../ui/parts.js';

export default function overview(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const headBadge = h('div');
    const kpis = h('div', { class: 'kpi-grid' });
    const alertBanner = h('div');

    const cpuRamChart = lineChart({ unit: 'percent', max: 100, height: 215, label: 'CPU và RAM theo máy' });
    const diskChart = lineChart({ unit: 'percent', max: 100, height: 215, label: 'Dung lượng đĩa đã dùng (%)' });
    const cpuRamEmpty = h('p', { class: 'note', hidden: true }, 'Chưa có số đo CPU / RAM từ Node Exporter.');
    const diskEmpty = h('p', { class: 'note', hidden: true }, 'Chưa có số đo ổ đĩa từ Node Exporter.');

    const chartsBoard = h('div', { class: 'board' },
      cell('CPU / RAM', { span: 6, iconName: 'metric', action: h('a', { class: 'more-link', href: href('/so-do') }, 'Chi tiết') }, cpuRamEmpty, cpuRamChart.el),
      cell('Disk (%)', { span: 6, iconName: 'host', action: h('a', { class: 'more-link', href: href('/may-chu') }, 'Xem máy chủ') }, diskEmpty, diskChart.el));

    const hostTable = dataTable([
      { key: 'host', label: 'Máy chủ', cell: (r) => hostTag(r.host) },
      { key: 'status', label: 'Trạng thái', cell: (r) => pill(r.tone, r.label) },
      { key: 'uptime', label: 'Uptime', num: true, cell: (r) => (r.uptime === null ? '–' : duration(r.uptime)) },
    ], { rowKey: (r) => r.host });

    const serviceTable = dataTable([
      { key: 'service', label: 'Dịch vụ', cell: (r) => h('a', { href: href(`/dich-vu/${r.service}`) }, h('strong', null, r.service)) },
      { key: 'status', label: 'Trạng thái', cell: (r) => pill(r.tone, r.label) },
      { key: 'latency', label: 'Độ trễ', num: true, cell: (r) => (r.up ? text('seconds', r.latency) : '–') },
    ], { rowKey: (r) => r.service });

    const incidentTable = dataTable([
      { key: 'id', label: '#', cell: (r) => h('a', { href: href(`/su-co/${r.incident_id}`) }, `#${r.incident_id}`), width: '42px' },
      { key: 'title', label: 'Đối tượng', cell: (r) => h('a', { href: href(`/su-co/${r.incident_id}`) }, r.roots?.[0]?.entity?.split(':')[1] || r.title) },
      { key: 'state', label: 'Trạng thái', cell: (r) => pill(r.state === 'open' ? (r.severity === 'critical' ? 'crit' : 'warn') : 'ok', r.state === 'open' ? 'Đang mở' : 'Phục hồi') },
      { key: 'time', label: 'Ngày', num: true, cell: (r) => dateTime(r.openedAt, state.utc).slice(0, 5) },
    ], { rowKey: (r) => r.incident_id });

    const tablesBoard = h('div', { class: 'board' },
      cell('Trạng thái máy chủ', { span: 4, iconName: 'host', action: h('a', { class: 'more-link', href: href('/may-chu') }, 'Tất cả') }, hostTable.el),
      cell('Dịch vụ', { span: 4, iconName: 'service', action: h('a', { class: 'more-link', href: href('/dich-vu') }, 'Tất cả') }, serviceTable.el),
      cell('Incident gần đây', { span: 4, iconName: 'incident', action: h('a', { class: 'more-link', href: href('/su-co') }, 'Xem sự cố') }, incidentTable.el));

    let uptimes = [];
    const drawLive = () => {
      const { topology, hosts, targets, rules, alerts, incidents, summary } = live;
      const realHosts = topology ? hostOrder(topology).filter((name) => !topology.hosts[name].monitoring) : [];
      const liveHosts = realHosts.filter((name) => hosts.get(name)?.reachable).length;
      const targetsUp = (targets || []).filter((t) => t.health === 'up').length;
      const totalTargets = (targets || []).length;
      const ruleCount = rules.reduce((n, g) => n + g.rules.length, 0);
      const firingCount = alerts.filter((a) => a.state === 'firing' && a.labels.alertname !== 'Watchdog').length;

      renderIfChanged(headBadge, [summary.level, health.prometheus.ok], () =>
        pill(health.prometheus.ok === false ? 'crit' : summary.level === 'ok' ? 'ok' : summary.level === 'critical' ? 'crit' : 'warn',
          health.prometheus.ok === false ? 'MẤT PROMETHEUS' : firingCount ? `${firingCount} CẢNH BÁO ĐANG CHÁY` : 'DỮ LIỆU THẬT LAB N4.7'));

      render(kpis,
        kpiCard({ title: 'Máy chủ', sub: 'quy mô Lab N4.7', value: `${liveHosts}/${realHosts.length || 2}`, iconName: 'host', tone: liveHosts === realHosts.length && realHosts.length ? 'ok' : 'warn', to: href('/may-chu') }),
        kpiCard({ title: 'Target giám sát', sub: `${targetsUp} UP / ${Math.max(0, totalTargets - targetsUp)} DOWN`, value: `${totalTargets || 0}`, iconName: 'target', tone: targetsUp === totalTargets && totalTargets ? 'teal' : 'warn', to: href('/tu-giam-sat') }),
        kpiCard({ title: 'Luật cảnh báo', sub: `${firingCount} đang kích hoạt`, value: `${ruleCount || 0}`, iconName: 'alert', tone: firingCount ? 'warn' : 'ok', to: href('/canh-bao') }),
        kpiCard({ title: 'Runbook & Sự cố', sub: `${(incidents || []).filter((i) => i.state === 'open').length} sự cố đang mở`, value: '6', iconName: 'book', tone: 'teal', to: href('/su-co') }));

      if (summary.level !== 'ok' && summary.headline) {
        renderIfChanged(alertBanner, [summary.level, summary.headline, summary.link], () =>
          h('div', { class: `callout ${summary.level === 'critical' ? 'crit' : 'warn'}` },
            levelMark(summary.level, 18),
            h('span', { style: { flex: '1' } }, h('strong', null, summary.headline), summary.detail ? ` — ${summary.detail}` : ''),
            summary.link ? h('a', { class: 'btn', href: href(summary.link) }, 'Mở chi tiết') : null));
      } else {
        render(alertBanner, null);
      }

      const hostRows = realHosts.map((name) => {
        const hs = hosts.get(name);
        const up = hs?.reachable === true;
        return {
          host: name,
          tone: hs?.reachable === true ? 'ok' : hs?.reachable === false ? 'crit' : 'neutral',
          label: up ? 'UP' : hs?.reachable === false ? 'DOWN' : 'No Data',
          uptime: uptimes.find((r) => r.labels.host === name)?.value ?? null,
        };
      });
      hostTable.update(hostRows);

      const srvRows = [...live.services.values()].filter((s) => s.host && (!state.host || s.host === state.host));
      serviceTable.update(srvRows.map((s) => {
        const w = serviceWord(s);
        const lvl = WORD_LEVEL[w];
        return {
          ...s,
          tone: lvl === 'ok' ? 'ok' : lvl === 'critical' ? 'crit' : lvl === 'warning' ? 'warn' : 'neutral',
          label: s.up === true ? 'UP' : s.up === false ? 'DOWN' : 'No Data',
        };
      }));

      incidentTable.update((incidents || []).slice(0, 5));
    };

    liveBlock(ctx, chartsBoard, {
      async load(win, signal) {
        const scope = { host: state.host };
        const [cpu, mem, disk, up] = await Promise.all([
          ...['cpu', 'memory', 'disk'].map((id) => loadChart(chart(id), scope, win, signal)),
          query(NOW.uptime, { signal }).catch(() => []),
        ]);
        uptimes = up;
        return { cpu, mem, disk };
      },
      draw(data, win) {
        const cpuMemSeries = [
          ...data.cpu.series.map((s) => ({ ...s, key: `cpu:${s.key}`, name: `${s.host} – CPU`, dashed: false })),
          ...data.mem.series.map((s) => ({ ...s, key: `mem:${s.key}`, name: `${s.host} – RAM`, dashed: true })),
        ];
        cpuRamEmpty.hidden = cpuMemSeries.length > 0;
        cpuRamChart.el.hidden = cpuMemSeries.length === 0;
        if (cpuMemSeries.length) {
          cpuRamChart.update({ series: cpuMemSeries, ...win, utc: state.utc, refs: [{ value: 80, label: '80%' }] });
        }

        const diskSeries = data.disk.series.slice(0, 4).map((s) => ({
          ...s,
          key: `disk:${s.key}`,
          name: `${s.host} (${s.name.slice(s.host.length + 1)})`,
          dashed: false,
        }));
        diskEmpty.hidden = diskSeries.length > 0;
        diskChart.el.hidden = diskSeries.length === 0;
        if (diskSeries.length) {
          diskChart.update({ series: diskSeries, ...win, utc: state.utc, refs: [{ value: 85, label: '85%' }] });
        }

        drawLive();
      },
    });

    ctx.onLive(drawLive);
    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Tổng quan hạ tầng'), h('p', null, 'Toàn cảnh máy chủ, tài nguyên, dịch vụ 3 tầng và sự cố trong Lab N4.7.')),
        headBadge),
      alertBanner,
      kpis,
      chartsBoard,
      tablesBoard);
  });
  return root;
}
