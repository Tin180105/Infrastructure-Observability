// Bảng container, dùng ở trang Dịch vụ và trang chi tiết máy.

import { query } from '../api.js';
import { NOW, chart, containerLabel } from '../catalog.js';
import { latest } from '../charts/data.js';
import { spark } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h } from '../dom.js';
import { ago, dateTime, duration, text } from '../format.js';
import { containerRows } from '../model.js';
import { href, state } from '../state.js';
import { liveBlock } from './block.js';
import { loadChart } from './metric.js';
import { dataTable, empty, hostTag } from './parts.js';

/** host cố định; không truyền thì theo bộ lọc trên thanh công cụ. */
export function containerTable(ctx, { host } = {}) {
  const table = dataTable([
    { key: 'name', label: 'Container', sort: (r) => r.name, cell: (r) => h('a', { class: 'nowrap', href: href(`/dich-vu/${r.service}`), 'data-key': `ct-${r.host}-${r.name}` }, containerLabel(r.name)) },
    ...(host ? [] : [{ key: 'host', label: 'Máy', sort: (r) => r.host, cell: (r) => hostTag(r.host) }]),
    { key: 'cpu', label: 'CPU', num: true, sort: (r) => r.cpu, cell: (r) => text('percent', r.cpu) },
    { key: 'cpuSpark', label: '', cell: (r) => (r.live ? spark({ ...r.win, points: r.cpuPoints, color: hostColor(r.host), width: 110, label: `CPU ${r.name}` }) : null) },
    { key: 'memory', label: 'RAM', num: true, sort: (r) => r.memory, cell: (r) => text('bytes', r.memory) },
    { key: 'rx', label: 'Nhận', num: true, sort: (r) => r.rx, cell: (r) => text('Bps', r.rx) },
    { key: 'tx', label: 'Gửi', num: true, sort: (r) => r.tx, cell: (r) => text('Bps', r.tx) },
    {
      key: 'start', label: 'Đã chạy', num: true, sort: (r) => (r.start ? -r.start : null),
      // Mất số đo không đồng nghĩa container đã dừng (BRL-09-01), nên chỉ nói lần cuối còn thấy.
      cell: (r) => (r.live
        ? h('span', { title: `Khởi động lúc ${dateTime(r.start * 1000, state.utc)}` }, duration(Date.now() / 1000 - r.start))
        : h('span', { title: 'Mất số đo không có nghĩa là container đã dừng' }, `Mất số đo, thấy lần cuối ${ago(Date.now() / 1000 - r.lastSeen)}`)),
    },
  ], {
    sortKey: 'cpu', rowKey: (r) => `${r.host}/${r.name}`, rowClass: (r) => (r.live ? null : 'gone'),
    emptyState: empty('Không có số đo container', 'cAdvisor không trả lời hoặc máy này không chạy container nào.'),
  });

  liveBlock(ctx, table.el, {
    async load(win, signal) {
      const scope = { host: host ?? state.host };
      const [cpu, memory, network, start, seen] = await Promise.all([
        ...['container-cpu', 'container-memory', 'container-network'].map((id) => loadChart(chart(id), scope, win, signal)),
        query(NOW.containerStart, { signal }), query(NOW.containerSeen(Math.max(900, win.end - win.start)), { signal }),
      ]);
      return { cpu, memory, network, start, seen };
    },
    draw(data, win) {
      const wanted = host ?? state.host;
      const now = (series) => series.map((x) => ({ labels: x.labels, value: latest(x.points, win) })).filter((x) => x.value !== null);
      const side = (which) => data.network.series.filter((x) => x.side === which);
      const inScope = (rows) => rows.filter((r) => !wanted || r.labels.host === wanted);
      const rows = containerRows({
        cpu: now(data.cpu.series), memory: now(data.memory.series), rx: now(side('up')), tx: now(side('down')),
        start: inScope(data.start), seen: inScope(data.seen),
      });
      const points = new Map(data.cpu.series.map((x) => [`${x.host}/${x.labels.name}`, x.points]));
      table.update(rows.map((r) => ({ ...r, win, cpuPoints: points.get(`${r.host}/${r.name}`) || [] })));
    },
  });
  return table.el;
}
