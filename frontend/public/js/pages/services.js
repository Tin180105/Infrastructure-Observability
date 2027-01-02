// Giám sát dịch vụ và Container (Ảnh 6): bảng dịch vụ + chi tiết dịch vụ bên phải + độ sẵn sàng + lịch sử độ trễ + container cAdvisor.

import { query, queryRange } from '../api.js';
import { NOW, chart, probeStrip } from '../catalog.js';
import { lineChart } from '../charts/line.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { clock, duration, integer, text } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { serviceWord, WORD_LEVEL } from '../model.js';
import { href, state } from '../state.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { containerTable } from '../ui/containers.js';
import { metricChart } from '../ui/metric.js';
import { cell, dataTable, empty, hostTag, pill } from '../ui/parts.js';

const TIER_WORDS = { web: 'Web', application: 'API', database: 'Database', monitoring: 'Giám sát', infrastructure: 'Hạ tầng', container: 'Container' };

function stripWindow(win, count) {
  const step = Math.max(15, Math.ceil((win.end - win.start) / count / 15) * 15);
  const end = Math.floor(win.end / step) * step;
  return { start: end - step * count, end, step };
}
const loadStrips = (scope, sw, signal) => queryRange(probeStrip({ ...scope, step: sw.step }), { ...sw, start: sw.start + sw.step }, { signal });
const availPct = (v) => (v === null || v === undefined ? '–' : text('percent', v * 100));

export function serviceList(ctx) {
  const root = h('div', { class: 'page' });
  let selectedService = null;
  let filterService = 'all';

  whenReady(ctx, () => {
    const filterWrap = h('div');
    const detailPanel = cell('Chi tiết dịch vụ', { span: 4, iconName: 'service' });
    const availBody = h('div', { class: 'cell-body' });

    const table = dataTable([
      { key: 'service', label: 'Dịch vụ', sort: (r) => r.service, cell: (r) => h('a', { href: href(`/dich-vu/${r.service}`) }, h('strong', null, r.service)) },
      { key: 'proto', label: 'Giao thức', cell: (r) => (r.instance?.startsWith('http') ? 'HTTP' : 'TCP') },
      { key: 'state', label: 'Trạng thái dịch vụ', sort: (r) => (r.up ? 1 : 0), cell: (r) => pill(r.tone, r.stateLabel) },
      { key: 'latency', label: 'Độ trễ (Latency)', num: true, sort: (r) => r.latency, cell: (r) => (r.up === false ? '–' : text('seconds', r.latency)) },
      { key: 'host', label: 'Máy chủ', sort: (r) => r.host, cell: (r) => hostTag(r.host) },
      { key: 'avail', label: 'Khả dụng', num: true, sort: (r) => r.availability, cell: (r) => availPct(r.availability) },
    ], {
      sortKey: 'service',
      descending: false,
      rowKey: (r) => r.service,
      rowClass: (r) => (r.service === selectedService ? 'is-selected' : null),
      onRowClick: (r) => { selectedService = r.service; drawAll(); },
      emptyState: empty('Không có endpoint nào', 'Endpoint được khai trong infra/prometheus/prometheus.yml.'),
    });

    let cached = null;
    function drawAll() {
      const allRows = [...live.services.values()].filter((s) => s.host && (!state.host || s.host === state.host));
      const visible = filterService === 'all' ? allRows : allRows.filter((s) => s.service === filterService);
      if (!selectedService || !visible.some((r) => r.service === selectedService)) {
        selectedService = visible[0]?.service || null;
      }

      const sel = h('select', { 'aria-label': 'Lọc dịch vụ', onchange: (e) => { filterService = e.target.value; drawAll(); } },
        h('option', { value: 'all', selected: filterService === 'all' }, 'Tất cả dịch vụ'),
        allRows.map((s) => h('option', { value: s.service, selected: filterService === s.service }, s.service)));
      render(filterWrap, h('div', { class: 'filter-bar' },
        h('div', { class: 'filter-field' }, h('label', null, 'Dịch vụ:'), sel),
        h('span', { class: 'note', style: { marginLeft: 'auto' } }, 'Bấm vào một dòng để xem chi tiết phản hồi bên phải.')));

      const enriched = visible.map((s) => {
        const w = serviceWord(s);
        const lvl = WORD_LEVEL[w];
        return {
          ...s,
          tone: lvl === 'ok' ? 'ok' : lvl === 'critical' ? 'crit' : lvl === 'warning' ? 'warn' : 'neutral',
          stateLabel: s.up === true ? 'UP' : s.up === false ? 'DOWN' : 'No Data',
          availability: cached?.ratio.find((x) => x.labels.service === s.service)?.value ?? null,
          latencyPoints: cached?.latSeries.find((x) => x.labels?.service === s.service || x.name === s.service)?.points || [],
        };
      });
      table.update(enriched);

      // Right detail panel
      const picked = enriched.find((r) => r.service === selectedService);
      render(detailPanel,
        h('header', { class: 'cell-head' },
          h('h3', null, icon('service', 17), `Chi tiết: ${picked ? picked.service : '–'}`),
          picked ? pill(picked.tone, picked.stateLabel) : null),
        picked ? h('div', { class: 'form-stack' },
          h('dl', { class: 'kv-list' },
            h('div', { class: 'kv-row' }, h('dt', null, 'Giao thức'), h('dd', null, picked.instance?.startsWith('http') ? 'HTTP' : 'TCP')),
            h('div', { class: 'kv-row' }, h('dt', null, 'Máy chủ'), h('dd', null, hostTag(picked.host))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Độ sẵn sàng'), h('dd', null, availPct(picked.availability))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Độ trễ hiện tại'), h('dd', null, picked.up ? text('seconds', picked.latency) : '–')),
            picked.code ? h('div', { class: 'kv-row' }, h('dt', null, 'Mã HTTP'), h('dd', null, integer(picked.code))) : null),
          h('a', { class: 'btn', href: href(`/dich-vu/${picked.service}`) }, 'Mở trang phân tích sâu'))
          : h('p', { class: 'note' }, 'Chọn một dịch vụ ở bảng bên trái.'));

      // Availability bars
      render(availBody, enriched.length ? enriched.map((r) => {
        const pct = r.availability === null ? 0 : Math.round(r.availability * 1000) / 10;
        const cls = r.availability === null ? 'neutral' : pct >= 99 ? '' : pct >= 80 ? 'warn' : 'crit';
        return h('div', { class: 'avail-row' },
          h('strong', { class: 'small' }, r.service),
          h('div', { class: 'avail-track' }, h('div', { class: `avail-fill ${cls}`, style: { width: `${pct}%` } })),
          h('span', { class: 'num small', style: { textAlign: 'right', fontWeight: '600' } }, availPct(r.availability)));
      }) : h('p', { class: 'note' }, 'Chưa có dữ liệu Blackbox.'));
    }

    const topBoard = h('div', { class: 'board' },
      cell('Danh sách dịch vụ', { span: 8, iconName: 'service' }, table.el),
      detailPanel);

    liveBlock(ctx, topBoard, {
      async load(win, signal) {
        const sw = stripWindow(win, 60);
        const [strips, ratio] = await Promise.all([
          loadStrips({ host: state.host }, sw, signal),
          query(NOW.availability(win.end - win.start), { signal, time: win.end }).catch(() => []),
        ]);
        return { strips, ratio, sw, latSeries: [] };
      },
      draw(next) { cached = next; drawAll(); },
      seconds: 10,
    });
    ctx.onLive(drawAll);
    ctx.onScope(drawAll);

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Giám sát dịch vụ và Container'), h('p', null, 'Kiểm tra khả năng phản hồi HTTP/TCP từ Blackbox và mức dùng CPU/RAM container từ cAdvisor.')),
        pill('teal', 'BLACKBOX & CADVISOR')),
      filterWrap,
      topBoard,
      h('div', { class: 'board' },
        cell('Độ sẵn sàng dịch vụ (Service Probe Availability)', { span: 5 }, availBody),
        metricChart(ctx, chart('latency'), { span: 7, height: 195 })),
      h('div', { class: 'board' },
        ['container-cpu', 'container-memory'].map((id) => metricChart(ctx, chart(id), { span: 6, lazy: true }))),
      h('div', { class: 'board' },
        cell('Bảng thông số Container (cAdvisor)', { span: 12 }, containerTable(ctx))));
  });
  return root;
}

// ---------- Chi tiết 1 dịch vụ ----------

export function serviceDetail(ctx, name) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const info = live.topology.services[name];
    const hasProbe = live.services.has(name);
    if (!info && !hasProbe) {
      render(root, back(), empty(`${name} không có trong topology`, 'Đây có thể là container phụ trợ.', h('a', { class: 'btn', href: href('/dich-vu') }, 'Danh sách dịch vụ')),
        h('div', { class: 'board' }, ['container-cpu', 'container-memory'].map((id) => metricChart(ctx, chart(id), { span: 6, service: name, host: '' }))));
      return;
    }
    const probed = live.services.get(name)?.instance;
    const hosts = info?.hosts || (info?.host ? [info.host] : []);
    const s = live.services.get(name);
    const w = s ? serviceWord(s) : null;
    render(root, back(),
      h('div', { class: 'host-strip' },
        h('div', { class: 'host-strip-left' },
          h('span', { class: 'host-strip-name' }, name),
          w ? pill(WORD_LEVEL[w] === 'ok' ? 'ok' : WORD_LEVEL[w] === 'critical' ? 'crit' : 'warn', s?.up ? 'UP' : 'DOWN') : pill('neutral', 'No Probe'),
          h('span', { class: 'host-strip-sep' }, '|'),
          h('span', { class: 'muted' }, `Tầng: ${TIER_WORDS[info?.tier] || info?.tier || '–'}`),
          h('span', { class: 'host-strip-sep' }, '|'),
          h('span', { class: 'muted' }, `Máy: ${hosts.join(', ') || '–'}`)),
        s?.incidentId ? h('a', { class: 'btn teal', href: href(`/su-co/${s.incidentId}`) }, `Mở sự cố #${s.incidentId}`) : null),
      hasProbe ? h('div', { class: 'board' }, metricChart(ctx, chart('latency'), { span: 6, service: name, host: '' }),
        probed?.startsWith('http') ? metricChart(ctx, chart('probe-phases'), { span: 6, service: name, host: '' })
          : cell('Thời gian theo giai đoạn', { span: 6 }, empty('Chỉ có với endpoint HTTP', `${name} kiểm bằng TCP.`))) : null,
      h('div', { class: 'board' }, ['container-cpu', 'container-memory', 'container-network'].map((id) => metricChart(ctx, chart(id), { span: 4, service: name, host: '', lazy: true, height: 165 }))));
  });
  return root;
}

const back = () => h('a', { class: 'back', href: href('/dich-vu') }, icon('left', 14), 'Quay lại Dịch vụ & Container');
