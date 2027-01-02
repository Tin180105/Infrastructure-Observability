// Topology hạ tầng (Ảnh 12 — FC-18): Topology dịch vụ theo VM + Luồng giám sát & cảnh báo (Monitoring Flow) + Chi tiết thành phần bên phải.

import { health } from '../api.js';
import { hostColor } from '../colors.js';
import { h, s, render, renderIfChanged } from '../dom.js';
import { list, text } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { SERVICE_WORDS, WORD_LEVEL, dependencyColumns, dependents, hostOrder, placeState, serviceWord } from '../model.js';
import { href } from '../state.js';
import { whenReady } from '../ui/block.js';
import { serviceNode, wireLayer } from '../ui/depmap.js';
import { cell, empty, pill, status } from '../ui/parts.js';

function monitoringFlowSvg() {
  const box = (x, y, w, hBox, title, sub, fill, stroke) => [
    s('rect', { x, y, width: w, height: hBox, rx: 8, fill, stroke, 'stroke-width': 1.5 }),
    s('text', { x: x + w / 2, y: y + 20, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 12, 'font-weight': 700 }, title),
    s('text', { x: x + w / 2, y: y + 35, 'text-anchor': 'middle', fill: '#475569', 'font-size': 10 }, sub),
  ];
  const arrow = (x1, y1, x2, y2, stroke) => s('line', { x1, y1, x2, y2, stroke, 'stroke-width': 2 });

  return s('svg', { viewBox: '0 0 760 210', class: 'flow-svg' },
    // Legend
    s('line', { x1: 430, y1: 16, x2: 458, y2: 16, stroke: '#0d9488', 'stroke-width': 2.5 }),
    s('text', { x: 464, y: 20, fill: '#0f172a', 'font-size': 11 }, 'Luồng metrics (thu thập)'),
    s('line', { x1: 600, y1: 16, x2: 628, y2: 16, stroke: '#dc2626', 'stroke-width': 2.5 }),
    s('text', { x: 634, y: 20, fill: '#0f172a', 'font-size': 11 }, 'Luồng cảnh báo'),

    // Left exporters
    ...box(16, 26, 150, 46, 'Node Exporter', '(metrics máy chủ)', '#eff6ff', '#93c5fd'),
    ...box(16, 86, 150, 46, 'cAdvisor', '(metrics container)', '#eff6ff', '#93c5fd'),
    ...box(16, 146, 150, 46, 'Blackbox Exporter', '(metrics dịch vụ)', '#eff6ff', '#93c5fd'),

    arrow(166, 49, 240, 96, '#0d9488'),
    arrow(166, 109, 240, 109, '#0d9488'),
    arrow(166, 169, 240, 122, '#0d9488'),

    // Prometheus
    ...box(240, 82, 130, 54, 'Prometheus', '(thu thập & lưu trữ)', '#f3e8ff', '#c084fc'),

    arrow(370, 98, 446, 74, '#0d9488'),
    arrow(310, 136, 390, 168, '#dc2626'),

    // Alertmanager
    ...box(390, 146, 140, 48, 'Alertmanager', '(gom & gửi cảnh báo)', '#fee2e2', '#f87171'),
    arrow(495, 146, 510, 104, '#dc2626'),

    // Backend API + Dashboard
    ...box(446, 50, 145, 54, 'Backend API', '(tương quan SQLite)', '#e0f2fe', '#38bdf8'),
    arrow(591, 77, 632, 77, '#0d9488'),
    ...box(632, 50, 118, 54, 'Web IMS & Grafana', '(hiển thị trực quan)', '#dcfce7', '#4ade80'));
}

export default function topologyPage(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const topology = live.topology;
    if (!topology) {
      render(root, empty('Chưa đọc được topology', 'Kiểm tra backend và Prometheus.'));
      return;
    }
    const linked = Object.keys(topology.services).filter((name) => {
      const sNode = topology.services[name];
      return sNode.host && (sNode.depends_on?.length || dependents(topology, name).length);
    });
    let selected = null;

    const map = h('div', { class: 'site' });
    const detail = h('aside', { class: 'cell site-detail', 'aria-live': 'polite' });
    const machines = new Map();
    for (const host of hostOrder(topology)) {
      const vm = topology.hosts[host].vm || host;
      machines.set(vm, [...(machines.get(vm) || []), host]);
    }
    const slots = new Map();
    render(map, [...machines].map(([vm, hosts]) => h('section', { class: 'site-vm', style: { '--w': hosts.length } },
      h('h3', null, `Lab ${vm.toUpperCase()}`, hosts.length > 1 ? h('span', { class: 'muted' }, `${hosts.length} máy logic chạy chung`) : null),
      hosts.map((host) => {
        const body = h('div', { class: 'site-host-body' });
        slots.set(host, body);
        const info = topology.hosts[host];
        return h('div', { class: 'site-host', style: { '--c': hostColor(host) } },
          h('header', null, h('a', { href: href(`/may-chu/${host}`) }, host), h('span', { class: 'muted small' }, `${info.zone}, ${info.rack}`)), body);
      }))));
    const wires = wireLayer(ctx, map);

    const select = (name) => { selected = selected === name ? null : name; draw(); };
    function draw() {
      map.classList.toggle('old', health.prometheus.ok === false);
      const states = [...live.services].map(([name, sNode]) => [name, sNode.up, sNode.latency, sNode.role]);
      for (const [host, body] of slots) {
        const here = Object.keys(topology.services).filter((name) => topology.services[name].host === host || topology.services[name].hosts?.includes(host));
        const big = dependencyColumns(topology, linked).map((column) => column.filter((name) => here.includes(name))).filter((column) => column.length);
        const small = here.filter((name) => !linked.includes(name));
        renderIfChanged(body, [selected, states, small.map((name) => placeState(live, host, name))], () => [
          big.length ? h('div', { class: 'site-chain' }, big.map((column) => h('div', { class: 'depmap-column' }, column.map((name) => serviceNode(topology, live.services, name, { onSelect: select, selected: selected === name }))))) : null,
          small.length ? h('ul', { class: 'site-small' }, small.map((name) => h('li', null, h('button', {
            type: 'button', 'data-key': `small-${host}-${name}`, 'aria-pressed': String(selected === name), onclick: () => select(name),
          }, status(placeState(live, host, name)[0], name))))) : null]);
      }
      wires.draw({ topology, services: live.services, names: linked });
      renderIfChanged(detail, [selected, states], () => (selected ? serviceDetailPanel(topology, selected, select) : overviewDetail(topology, linked)));
    }
    ctx.onLive(draw);

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Topology hạ tầng'), h('p', null, 'Đọc từ infra/topology.yml qua backend. Bấm vào từng dịch vụ để xem chi tiết phụ thuộc & tác động.')),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          pill('ok', 'Bình thường'), pill('warn', 'Warning'), pill('crit', 'Critical'), pill('neutral', 'No Data'))),
      h('div', { class: 'site-page' },
        h('div', { class: 'side-panel' },
          cell('Topology dịch vụ (ứng dụng)', { iconName: 'topology' }, h('div', { class: 'site-scroll' }, map)),
          cell('Luồng giám sát và cảnh báo (Monitoring Flow)', { iconName: 'stack' }, monitoringFlowSvg())),
        detail));
  });
  return root;
}

function overviewDetail(topology, linked) {
  const roots = linked.map((name) => [name, dependents(topology, name)]).filter(([, affected]) => affected.length).sort((a, b) => b[1].length - a[1].length);
  return [h('h3', null, 'Chi tiết thành phần'),
    h('p', { class: 'note' }, 'Bấm vào một dịch vụ trên sơ đồ để phân tích phụ thuộc.'),
    roots.length ? h('ul', { class: 'impact' }, roots.map(([name, affected]) => h('li', null, h('strong', null, name), h('span', null, `có thể kéo theo ${list(affected)}`)))) : null];
}

function serviceDetailPanel(topology, name, select) {
  const service = topology.services[name];
  const current = live.services.get(name);
  const hosts = service.hosts || [service.host];
  const affected = dependents(topology, name);
  const word = current ? serviceWord(current) : null;
  const link = (n) => h('button', { type: 'button', class: 'linkish', onclick: () => select(n) }, n);
  const links = (names) => names.map((n, i) => [i ? ', ' : null, link(n)]);
  return [h('header', { class: 'cell-head' }, h('h3', null, name), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Bỏ chọn', onclick: () => select(name) }, icon('cross', 16))),
    word ? pill(WORD_LEVEL[word] === 'ok' ? 'ok' : WORD_LEVEL[word] === 'critical' ? 'crit' : WORD_LEVEL[word] === 'warning' ? 'warn' : 'neutral', SERVICE_WORDS[word])
      : hosts.map((host) => h('div', null, status(...placeState(live, host, name)), hosts.length > 1 ? h('span', { class: 'muted' }, ` trên ${host}`) : null)),
    h('dl', { class: 'site-facts' },
      h('div', null, h('dt', null, 'Chạy trên'), h('dd', null, list(hosts))),
      current?.up ? h('div', null, h('dt', null, 'Phản hồi trong'), h('dd', null, text('seconds', current.latency))) : null,
      h('div', null, h('dt', null, 'Phụ thuộc vào'), h('dd', null, service.depends_on?.length ? links(service.depends_on) : 'Không')),
      h('div', null, h('dt', null, 'Ảnh hưởng nếu hỏng'), h('dd', null, affected.length ? links(affected) : 'Không'))),
    h('div', { class: 'site-actions' },
      h('a', { class: 'btn teal', href: href(`/dich-vu/${name}`) }, 'Xem số đo'),
      current?.incidentId ? h('a', { class: 'btn', href: href(`/su-co/${current.incidentId}`) }, `Mở sự cố #${current.incidentId}`) : null)];
}
