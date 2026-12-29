// Dịch vụ (FC-14): endpoint đang phản hồi ra sao, container đứng sau dùng bao nhiêu tài nguyên.

import { query, queryRange } from '../api.js';
import { NOW, chart, probeStrip } from '../catalog.js';
import { strip } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { dateTime, duration, integer, parseTime, text } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { alertTitle, serviceWord } from '../model.js';
import { href, state } from '../state.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { containerTable } from '../ui/containers.js';
import { metricChart } from '../ui/metric.js';
import { cell, dataTable, empty, hostTag, pageHead, phrase, serviceStatus, status } from '../ui/parts.js';

const TIER_WORDS = { web: 'Web', application: 'API', database: 'Database', monitoring: 'Giám sát', infrastructure: 'Hạ tầng', container: 'Container' };

/** Cửa sổ cho dải lên/xuống: count ô bằng nhau, canh theo chu kỳ scrape. */
function stripWindow(win, count) {
  const step = Math.max(15, Math.ceil((win.end - win.start) / count / 15) * 15);
  const end = Math.floor(win.end / step) * step;
  return { start: end - step * count, end, step };
}
const loadStrips = (scope, sw, signal) => queryRange(probeStrip({ ...scope, step: sw.step }), { ...sw, start: sw.start + sw.step }, { signal });

/** Tỉ lệ phản hồi: ghi rõ khoảng đo, vì con số chỉ có nghĩa kèm khoảng thời gian. */
const availability = (value) => (value === null || value === undefined ? text('percent', null) : text('percent', value * 100));

// ---------- Danh sách ----------

export function serviceList(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const table = dataTable([
      { key: 'service', label: 'Dịch vụ', sort: (r) => r.service, cell: (r) => h('a', { class: 'nowrap', href: href(`/dich-vu/${r.service}`), 'data-key': `sv-${r.service}` }, r.service) },
      { key: 'state', label: 'Endpoint', sort: (r) => (r.up ? 1 : 0), cell: (r) => serviceStatus(serviceWord(r)) },
      { key: 'host', label: 'Máy', sort: (r) => r.host, cell: (r) => hostTag(r.host) },
      { key: 'latency', label: 'Phản hồi trong', num: true, sort: (r) => r.latency, cell: (r) => (r.up === false ? text('seconds', null) : text('seconds', r.latency)) },
      { key: 'code', label: 'Mã HTTP', num: true, sort: (r) => r.code, cell: (r) => (r.code ? integer(r.code) : h('span', { class: 'muted', title: 'Chỉ thử mở cổng TCP, hoặc không nhận được trả lời' }, 'không có')) },
      { key: 'availability', label: 'Tỉ lệ phản hồi', num: true, sort: (r) => r.availability, cell: (r) => availability(r.availability) },
      { key: 'strip', label: 'Trong khoảng đang xem', width: '34%', cell: (r) => strip({ points: r.points, ...r.win, utc: state.utc, label: r.service }) },
    ], { sortKey: 'service', descending: false, rowKey: (r) => r.service, emptyState: empty('Không có endpoint nào', 'Endpoint được khai trong infra/prometheus/prometheus.yml, job blackbox-http và blackbox-tcp.') });

    // Trạng thái đọc mỗi 5 giây, dải và tỉ lệ đọc mỗi 10 giây: vẽ lại khi một trong hai đổi.
    let data = null;
    let shown = '';
    const draw = () => {
      if (!data) return;
      const { strips, ratio, sw } = data;
      const rows = [...live.services.values()].filter((s) => s.host && (!state.host || s.host === state.host));
      const key = JSON.stringify([rows, sw, state.utc]);
      if (key === shown) return;
      shown = key;
      table.update(rows.map((s) => ({
        ...s, win: sw,
        points: strips.find((x) => x.labels.service === s.service)?.points || [],
        availability: ratio.find((x) => x.labels.service === s.service)?.value ?? null,
      })));
    };
    const endpoints = h('div', { class: 'board' }, cell('Endpoint', { note: 'Blackbox gọi thử mỗi 15 giây. Phản hồi ở đây nghĩa là /health trả lời, chưa chắc mọi chức năng đều chạy tốt.' }, table.el));
    liveBlock(ctx, endpoints, {
      async load(win, signal) {
        const sw = stripWindow(win, 60);
        const [strips, ratio] = await Promise.all([loadStrips({ host: state.host }, sw, signal), query(NOW.availability(win.end - win.start), { signal, time: win.end })]);
        return { strips, ratio, sw };
      },
      draw(next) { data = next; draw(); },
      seconds: 10,
    });
    ctx.onLive(draw);

    render(root, pageHead('Endpoint và container', null), endpoints,
      h('div', { class: 'board' }, cell('Container', { note: 'CPU tính theo phần trăm của một nhân. Dòng mờ là container từng có số đo trong khoảng này nhưng giờ không còn.' }, containerTable(ctx))),
      h('div', { class: 'board' }, ['container-cpu', 'container-memory'].map((id) => metricChart(ctx, chart(id), { span: 6, lazy: true }))));
  });
  return root;
}

// ---------- Chi tiết ----------

export function serviceDetail(ctx, name) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const info = live.topology.services[name];
    const hasProbe = live.services.has(name);
    if (!info && !hasProbe) {
      render(root, back(), empty(`${name} không có trong topology`, 'Đây có thể là container phụ trợ. Số đo của nó xem ở bảng container, hoặc thêm dịch vụ vào infra/topology.yml.', h('a', { class: 'btn', href: href('/dich-vu') }, 'Danh sách dịch vụ')),
        h('div', { class: 'board' }, ['container-cpu', 'container-memory'].map((id) => metricChart(ctx, chart(id), { span: 6, service: name, host: '' }))));
      return;
    }
    const probed = live.services.get(name)?.instance;
    render(root, back(), header(ctx, name, info),
      hasProbe ? h('div', { class: 'board' }, metricChart(ctx, chart('latency'), { span: 6, service: name, host: '' }),
        probed?.startsWith('http') ? metricChart(ctx, chart('probe-phases'), { span: 6, service: name, host: '' })
          : cell('Thời gian theo giai đoạn', { span: 6 }, empty('Chỉ có với endpoint HTTP', `${name} được kiểm bằng cách mở cổng TCP, nên không chia được giai đoạn.`))) : null,
      h('div', { class: 'board' }, ['container-cpu', 'container-memory', 'container-network'].map((id) => metricChart(ctx, chart(id), { span: 4, service: name, host: '', lazy: true, height: 160 }))),
      h('div', { class: 'board' }, historyCell(ctx, name)));
  });
  return root;
}

const back = () => h('a', { class: 'back', href: href('/dich-vu') }, icon('left', 14), 'Danh sách dịch vụ');

const serviceLinks = (names) => names.map((n, i) => [i ? ', ' : null, h('a', { href: href(`/dich-vu/${n}`) }, n)]);

function header(ctx, name, info) {
  const current = h('div', { class: 'host-state' });
  const facts = h('dl', { class: 'fact-grid' });
  const band = h('div', { class: 'service-strip' });
  const hosts = info?.hosts || (info?.host ? [info.host] : []);
  const needs = info?.depends_on || [];
  const neededBy = Object.entries(live.topology.services).filter(([, s]) => (s.depends_on || []).includes(name)).map(([n]) => n);
  const board = h('div', { class: 'board' }, h('div', { class: 'cell span-12 host-head' }, h('div', null, h('h2', null, hosts.length === 1 ? h('i', { class: 'swatch', style: { '--c': hostColor(hosts[0]) } }) : null, name), current), facts, band));
  let ratio = null;

  const draw = () => {
    const s = live.services.get(name);
    renderIfChanged(current, s ? [serviceWord(s), s.incidentId] : null, () => (s
      ? [serviceStatus(serviceWord(s)), s.incidentId ? h('a', { class: 'btn', href: href(`/su-co/${s.incidentId}`) }, 'Mở sự cố') : null]
      : status('unknown', 'Không có endpoint để thử')));
    render(facts, [
      s ? ['Lần thử gần nhất', s.up ? text('seconds', s.latency) : s.up === false ? 'Không phản hồi' : 'Không có số đo'] : null,
      s ? ['Tỉ lệ phản hồi', availability(ratio)] : null,
      s?.code ? ['Mã HTTP', integer(s.code)] : null,
      ['Chạy trên', hosts.map((x, i) => [i ? ', ' : null, h('a', { href: href(`/may-chu/${x}`) }, x)])],
      info ? ['Tầng', TIER_WORDS[info.tier] || info.tier] : null,
      ['Cần', needs.length ? serviceLinks(needs) : 'Không cần dịch vụ nào'],
      ['Được cần bởi', neededBy.length ? serviceLinks(neededBy) : 'Không có'],
      s?.instance ? ['Địa chỉ kiểm', s.instance] : null,
    ].filter(Boolean).map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))));
  };
  ctx.onLive(draw);

  if (live.services.has(name)) {
    liveBlock(ctx, board, {
      async load(win, signal) {
        const sw = stripWindow(win, 90);
        const [strips, r] = await Promise.all([loadStrips({ service: name }, sw, signal), query(NOW.availability(win.end - win.start), { signal, time: win.end })]);
        return { points: strips[0]?.points || [], ratio: r.find((x) => x.labels.service === name)?.value ?? null, sw };
      },
      draw(data) {
        ratio = data.ratio;
        draw();
        render(band, strip({ points: data.points, ...data.sw, utc: state.utc, label: name }),
          h('p', { class: 'muted small' }, `Mỗi vạch ${duration(data.sw.step)}. Đỏ là có ít nhất một lần thử không phản hồi, gạch chéo là không có số đo.`));
      },
    });
  }
  return board;
}

function historyCell(ctx, name) {
  const table = dataTable([
    { key: 'at', label: 'Kích hoạt lúc', cell: (r) => dateTime(parseTime(r.starts_at), state.utc) },
    { key: 'title', label: 'Cảnh báo', cell: (r) => phrase(alertTitle(r.labels)) },
    { key: 'state', label: 'Trạng thái', cell: (r) => (r.status === 'firing' ? status(r.severity === 'critical' ? 'critical' : 'warning', 'Đang kích hoạt') : status('ok', 'Đã hết')) },
    { key: 'length', label: 'Kéo dài', num: true, cell: (r) => duration(((parseTime(r.ends_at) ?? parseTime(r.t_resolved) ?? Date.now()) - parseTime(r.starts_at)) / 1000) },
    { key: 'incident', label: 'Sự cố', num: true, cell: (r) => (r.incident ? h('a', { href: href(`/su-co/${r.incident}`), 'data-key': `in-${r.id}` }, `Sự cố ${r.incident}`) : 'chưa gom') },
  ], { emptyState: empty('Chưa có cảnh báo nào', `Khi ${name} có cảnh báo, từng đợt sẽ hiện ở đây.`) });
  let shown = '';
  ctx.onLive(() => {
    const incidentOf = new Map((live.incidents || []).flatMap((i) => i.alert_ids.map((id) => [id, i.incident_id])));
    const rows = (live.history || []).filter((r) => r.service === name).slice(0, 12).map((r) => ({ ...r, incident: incidentOf.get(r.id) }));
    const key = JSON.stringify([rows, state.utc]);
    if (key !== shown) { shown = key; table.update(rows); }
  });
  return cell(`Các đợt cảnh báo của ${name}`, {}, table.el);
}
