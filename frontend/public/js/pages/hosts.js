// Máy chủ (FC-12, FC-13): mỗi máy một ngăn như thiết bị trên tủ rack, bấm vào để xem chi tiết.

import { query } from '../api.js';
import { NOW, chart, splitThreshold } from '../catalog.js';
import { latest } from '../charts/data.js';
import { gauge, meter, mirrorSpark, spark } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { ago, clock, dateTime, duration, integer, text } from '../format.js';
import { icon } from '../icons.js';
import { live, ruleThreshold } from '../live.js';
import { alertTitle, appServices, hostOrder, sharesMachineWith } from '../model.js';
import { href, state } from '../state.js';
import { SCRAPE_SECONDS } from '../time.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { containerTable } from '../ui/containers.js';
import { loadChart, metricChart } from '../ui/metric.js';
import { cell, empty, pageHead, status } from '../ui/parts.js';

/** Quá 3 chu kỳ scrape không có mẫu mới thì coi là số cũ. */
const STALE_SECONDS = 3 * SCRAPE_SECONDS;

const valueFor = (rows, host) => rows.find((r) => r.labels.host === host)?.value ?? null;

/** Trạng thái của máy, viết đúng mức mà dữ liệu cho phép: mất số đo không có nghĩa là máy tắt (BRL-08-01). */
function hostWord(host) {
  if (!host) return ['unknown', 'Chưa có số đo'];
  if (host.incident) return ['critical', 'Đang có sự cố'];
  if (host.reachable === false) return ['critical', 'Không lấy được số đo'];
  if (host.reachable === null) return ['unknown', 'Chưa có số đo'];
  const down = host.targets.filter((t) => t.health !== 'up').length;
  return down ? ['warning', `${down} target không có số đo`] : ['ok', 'Đang gửi số đo'];
}

// ---------- Danh sách ----------

export function hostList(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const racks = h('div', { class: 'racks' });
    render(root, pageHead('Các máy trong lab', 'Rack và zone là nhãn giả lập để tập phân nhóm, không phải vị trí thật.'), racks);
    const units = new Map(hostOrder(live.topology).map((name) => [name, h('a', { class: 'unit', href: href(`/may-chu/${name}`), 'data-key': `unit-${name}` })]));
    const nothing = { cpu: [], memory: [], disk: [], network: [], uptime: [], os: [], containers: [] };
    for (const [name, el] of units) render(el, unitContent(name, nothing, { start: 0, end: 1, step: 1 })); // chưa có số đo thì vẫn thấy tên máy và trạng thái
    render(racks, [...units].map(([name, el]) => h('section', { class: 'rack' }, h('div', { class: 'rack-label' }, live.topology.hosts[name].rack, h('span', null, live.topology.hosts[name].zone)), el)));

    liveBlock(ctx, racks, {
      async load(win, signal) {
        const scope = { host: '' };
        const [cpu, memory, disk, network, uptime, os, containers] = await Promise.all([
          ...['cpu', 'memory', 'disk', 'network'].map((id) => loadChart(chart(id), scope, win, signal)),
          query(NOW.uptime, { signal }), query(NOW.osInfo, { signal }), query(`count by (host) (${NOW.containerStart})`, { signal }),
        ]);
        return { cpu: cpu.series, memory: memory.series, disk: disk.series, network: network.series, uptime, os, containers };
      },
      draw(data, win) { for (const [name, el] of units) render(el, unitContent(name, data, win)); },
    });
    ctx.onLive(() => {
      for (const [name, el] of units) el.dataset.level = hostWord(live.hosts.get(name))[0];
    });
  });
  return root;
}

function unitContent(name, data, win) {
  const info = live.topology.hosts[name];
  const [level, words] = hostWord(live.hosts.get(name));
  const count = valueFor(data.containers, name);
  const head = h('div', { class: 'unit-id' }, h('strong', null, h('i', { class: 'swatch', style: { '--c': hostColor(name) } }), name), status(level, words),
    h('span', { class: 'muted small' }, count === null ? 'Không có số đo container' : `${integer(count)} container`));

  if (info.monitoring) {
    const partner = sharesMachineWith(live.topology, name)[0];
    const own = live.hosts.get(name)?.targets || [];
    return [head,
      h('div', { class: 'unit-wide' }, h('p', { class: 'muted small' }, partner ? `Máy logic, chạy chung máy ảo với ${partner}. CPU, RAM, đĩa xem ở ${partner}.` : 'Máy chạy hệ thống giám sát.'),
        h('div', { class: 'chips' }, own.map((t) => status(t.health === 'up' ? 'ok' : 'critical', t.labels.service)))),
      icon('right')];
  }

  const color = hostColor(name);
  const of = (series) => series.find((x) => x.host === name)?.points || [];
  const disks = data.disk.filter((x) => x.host === name).map((x) => ({ mount: x.name.slice(name.length + 1), value: latest(x.points, win) })).filter((d) => d.value !== null).sort((a, b) => b.value - a.value);
  const net = (side) => data.network.find((x) => x.host === name && x.side === side)?.points || [];
  const gaugeCell = (label, points) => h('div', { class: 'unit-metric' }, h('span', { class: 'muted small' }, label),
    h('b', null, text('percent', latest(points, win))), spark({ ...win, points, color, max: 100, label: `${label} ${name}` }));
  return [head,
    gaugeCell('CPU', of(data.cpu)), gaugeCell('RAM', of(data.memory)),
    h('div', { class: 'unit-metric' }, h('span', { class: 'muted small' }, disks.length ? `Ổ đầy nhất (${disks[0].mount})` : 'Ổ đĩa'), h('b', null, text('percent', disks[0]?.value ?? null)),
      meter({ value: disks[0]?.value ?? null, color, threshold: ruleThreshold('HostDiskAlmostFull', splitThreshold) })),
    h('div', { class: 'unit-metric' }, h('span', { class: 'muted small' }, 'Mạng nhận / gửi'),
      h('b', null, `${text('Bps', latest(net('up'), win))} / ${text('Bps', latest(net('down'), win))}`), mirrorSpark({ ...win, up: net('up'), down: net('down'), color, label: `Mạng ${name}` })),
    h('div', { class: 'unit-metric' }, h('span', { class: 'muted small' }, 'Đã chạy'), h('b', null, duration(valueFor(data.uptime, name) ?? NaN)),
      h('span', { class: 'muted small' }, data.os.find((r) => r.labels.host === name)?.labels.pretty_name || '')),
    icon('right')];
}

// ---------- Chi tiết ----------

export function hostDetail(ctx, name) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const info = live.topology.hosts[name];
    if (!info) {
      render(root, empty(`Không có máy ${name}`, `Topology có: ${Object.keys(live.topology.hosts).join(', ')}.`, h('a', { class: 'btn', href: href('/may-chu') }, 'Danh sách máy')));
      return;
    }
    render(root, crumbs(), header(ctx, name, info), info.monitoring ? logicalHost(ctx, name) : realHost(ctx, name));
  });
  return root;
}

const crumbs = () => h('a', { class: 'back', href: href('/may-chu') }, icon('left', 14), 'Danh sách máy');

function header(ctx, name, info) {
  const state_ = h('div', { class: 'host-state' });
  const facts = h('dl', { class: 'fact-grid' });
  const el = h('div', { class: 'board' }, h('div', { class: 'cell span-12 host-head' }, h('div', null, h('h2', null, h('i', { class: 'swatch', style: { '--c': hostColor(name) } }), name), state_), facts));
  ctx.onLive(() => {
    const host = live.hosts.get(name);
    const [level, words] = hostWord(host);
    renderIfChanged(state_, [level, words, host?.incident?.incident_id], () => [status(level, words),
      host?.incident ? h('a', { class: 'btn', href: href(`/su-co/${host.incident.incident_id}`) }, 'Mở sự cố') : null]);
  });
  const place = [['Rack', `${info.rack} (nhãn giả lập)`], ['Zone', info.zone], info.vm ? ['Máy ảo', info.vm] : null];
  if (info.monitoring) { render(facts, factItems(place)); return el; }

  ctx.every(10, async () => {
    const q = (expr) => query(expr, { signal: ctx.signal }).catch(() => []);
    const [age, uptime, cores, mem, os, kernel] = await Promise.all([NOW.sampleAge, NOW.uptime, NOW.cores, NOW.memTotal, NOW.osInfo, NOW.kernel].map(q));
    if (ctx.signal.aborted) return;
    const seconds = valueFor(age, name);
    const up = valueFor(uptime, name);
    const fresh = live.hosts.get(name)?.reachable && seconds !== null && seconds <= STALE_SECONDS;
    render(facts, factItems([
      ['Số đo mới nhất', seconds === null ? 'Không có số đo' : fresh ? ago(seconds) : `Số cũ, ${ago(seconds)}`, fresh ? null : 'bad'],
      ['Đã chạy', up === null ? null : duration(up), null, up === null ? null : `Khởi động lúc ${dateTime(Date.now() - up * 1000, state.utc)}`],
      ['Số nhân CPU', valueFor(cores, name) === null ? null : integer(valueFor(cores, name))],
      ['RAM', valueFor(mem, name) === null ? null : text('bytes', valueFor(mem, name))],
      ['Hệ điều hành', os.find((r) => r.labels.host === name)?.labels.pretty_name],
      ['Nhân Linux', kernel.find((r) => r.labels.host === name)?.labels.release],
      ...place,
    ]));
  });
  return el;
}

const factItems = (items) => items.filter(Boolean).map(([label, value, className, title]) => h('div', { class: className, title }, h('dt', null, label), h('dd', null, value || 'Không có số đo')));

function realHost(ctx, name) {
  const cpu = h('div'); const memory = h('div'); const disks = h('div');
  const board = h('div', { class: 'board' }, cell('CPU', { span: 3 }, cpu), cell('RAM', { span: 3 }, memory), cell('Ổ đĩa', { span: 6 }, disks));
  liveBlock(ctx, board, {
    async load(win, signal) {
      const scope = { host: name };
      const [c, m, d, size] = await Promise.all([...['cpu', 'memory', 'disk'].map((id) => loadChart(chart(id), scope, win, signal)), query(NOW.diskSize, { signal })]);
      return { cpu: c.series, memory: m.series, disk: d.series, size };
    },
    draw(data, win) {
      const color = hostColor(name);
      const one = (label, series, rule) => gauge({ items: [{ name, value: latest(series[0]?.points || [], win), color }], threshold: ruleThreshold(rule, splitThreshold), label });
      render(cpu, one('CPU', data.cpu, 'HostHighCpu'));
      render(memory, one('RAM', data.memory, 'HostHighMemory'));
      const threshold = ruleThreshold('HostDiskAlmostFull', splitThreshold);
      const rows = data.disk.map((x) => ({ mount: x.name.slice(name.length + 1), value: latest(x.points, win) })).filter((r) => r.value !== null).sort((a, b) => b.value - a.value);
      const total = (mount) => data.size.find((s) => s.labels.host === name && s.labels.mountpoint === mount)?.value;
      render(disks, rows.length ? h('div', { class: 'meter-list two' }, rows.map((r) => h('div', { class: 'meter-row' },
        h('div', { class: 'meter-top' }, h('span', { class: 'mount' }, r.mount), h('b', { class: 'num' }, text('percent', r.value))),
        meter({ value: r.value, color, threshold }),
        h('div', { class: 'muted small' }, total(r.mount) ? `${text('bytes', (total(r.mount) * r.value) / 100)} trên ${text('bytes', total(r.mount))}` : null))))
        : empty('Không có số đo ổ đĩa', 'Node Exporter của máy này không trả lời.'));
    },
  });

  return [board,
    h('div', { class: 'board' }, ['cpu-modes', 'memory-parts', 'load', 'pressure-cpu', 'disk-io', 'network'].map((id) => metricChart(ctx, chart(id), { span: 6, host: name, lazy: true }))),
    h('div', { class: 'board' }, containerCell(ctx, name)),
    h('div', { class: 'board' }, alertCell(ctx, name))];
}

function logicalHost(ctx, name) {
  const partner = sharesMachineWith(live.topology, name)[0];
  return [
    h('div', { class: 'board' }, cell(null, {}, h('p', null, 'Đây là máy logic: nhóm các thành phần của hệ thống giám sát lại thành một máy riêng để dễ theo dõi.',
      partner ? [' Thực tế nó chạy chung máy ảo với ', h('a', { href: href(`/may-chu/${partner}`) }, partner), ', nên CPU, RAM và ổ đĩa của máy xem ở đó.'] : null))),
    h('div', { class: 'board' }, ['container-cpu', 'container-memory'].map((id) => metricChart(ctx, chart(id), { span: 6, host: name, lazy: true }))),
    h('div', { class: 'board' }, containerCell(ctx, name)),
    h('div', { class: 'board' }, alertCell(ctx, name))];
}

const containerCell = (ctx, name) => cell('Container trên máy này', { note: 'CPU tính theo phần trăm của một nhân.' }, containerTable(ctx, { host: name }));

function alertCell(ctx, name) {
  const body = h('div');
  const services = live.topology ? appServices(live.topology).filter((s) => live.topology.services[s].host === name) : [];
  ctx.onLive(() => {
    const rows = (live.history || []).filter((r) => r.host === name).slice(0, 8);
    renderIfChanged(body, [rows, state.utc], () => (rows.length ? h('ol', { class: 'events' }, rows.map((r) => h('li', null,
      h('time', null, dateTime(Date.parse(r.starts_at), state.utc)), status(r.status === 'firing' ? (r.severity === 'critical' ? 'critical' : 'warning') : 'ok', r.status === 'firing' ? 'Đang kích hoạt' : `Đã hết lúc ${clock(Date.parse(r.ends_at || r.t_resolved), state.utc)}`),
      h('span', null, alertTitle(r.labels)))))
      : empty('Chưa có cảnh báo nào cho máy này', services.length ? `Gồm cả cảnh báo của dịch vụ đặt trên máy: ${services.join(', ')}.` : null)));
  });
  return cell('Cảnh báo gần đây', { action: h('a', { class: 'more-link', href: href('/canh-bao/lich-su', { host: name }) }, 'Xem lịch sử') }, body);
}
