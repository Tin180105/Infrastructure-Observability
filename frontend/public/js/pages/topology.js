// Phụ thuộc (FC-18): toàn bộ máy và dịch vụ khai trong infra/topology.yml, đúng chỗ chúng đang chạy.
// Giao diện chỉ vẽ các cạnh đã khai báo, không tự suy ra cạnh nào (BRL-18-01).

import { health } from '../api.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { list, text } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { SERVICE_WORDS, WORD_LEVEL, dependencyColumns, dependents, hostOrder, placeState, serviceWord } from '../model.js';
import { href } from '../state.js';
import { whenReady } from '../ui/block.js';
import { serviceNode, wireLayer } from '../ui/depmap.js';
import { empty, pageHead, status } from '../ui/parts.js';

export default function topologyPage(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    const topology = live.topology;
    if (!topology) {
      render(root, empty('Chưa đọc được topology', 'Backend và Prometheus đều không trả lời. Kiểm bằng: docker compose ps'));
      return;
    }
    // Dịch vụ có quan hệ phụ thuộc vẽ thành ô lớn, phần còn lại (exporter, stack) là dòng nhỏ trong máy.
    const linked = Object.keys(topology.services).filter((name) => {
      const s = topology.services[name];
      return s.host && (s.depends_on?.length || dependents(topology, name).length);
    });
    let selected = null;

    const map = h('div', { class: 'site' });
    const detail = h('aside', { class: 'cell site-detail', 'aria-live': 'polite' });
    const machines = new Map();
    for (const host of hostOrder(topology)) {
      const vm = topology.hosts[host].vm || host;
      machines.set(vm, [...(machines.get(vm) || []), host]);
    }
    const slots = new Map(); // host -> phần thân được vẽ lại khi trạng thái đổi
    render(map, [...machines].map(([vm, hosts]) => h('section', { class: 'site-vm', style: { '--w': hosts.length } },
      h('h3', null, `Máy ảo ${vm}`, hosts.length > 1 ? h('span', { class: 'muted' }, `${hosts.length} máy logic chạy chung`) : null),
      hosts.map((host) => {
        const body = h('div', { class: 'site-host-body' });
        slots.set(host, body);
        const info = topology.hosts[host];
        return h('div', { class: 'site-host', style: { '--c': hostColor(host) } },
          h('header', null, h('a', { href: href(`/may-chu/${host}`) }, host), h('span', { class: 'muted small' }, `${info.zone}, ${info.rack} (nhãn giả lập)`)), body);
      }))));
    const wires = wireLayer(ctx, map);

    const select = (name) => { selected = selected === name ? null : name; draw(); };
    function draw() {
      map.classList.toggle('old', health.prometheus.ok === false); // mất Prometheus: trạng thái là của lần đọc cuối
      const states = [...live.services].map(([name, s]) => [name, s.up, s.latency, s.role]);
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
      renderIfChanged(detail, [selected, states], () => (selected ? serviceDetail(topology, selected, select) : overviewDetail(topology, linked)));
    }
    ctx.onLive(draw);
    render(root, pageHead('Dịch vụ nào chạy ở đâu và cần dịch vụ nào', topology.fallback
      ? 'Không đọc được topology từ backend. Danh sách dưới đây dựng tạm từ nhãn của Prometheus, chưa có quan hệ phụ thuộc.'
      : 'Đọc từ infra/topology.yml qua backend. Mũi tên trỏ tới dịch vụ mà nó cần. Bấm một dịch vụ để xem ảnh hưởng nếu nó hỏng.'),
    h('div', { class: 'site-page' }, h('div', { class: 'site-scroll' }, map), detail));
  });
  return root;
}

function overviewDetail(topology, linked) {
  const roots = linked.map((name) => [name, dependents(topology, name)]).filter(([, affected]) => affected.length).sort((a, b) => b[1].length - a[1].length);
  return [h('h3', null, 'Nếu một dịch vụ hỏng'),
    roots.length ? h('ul', { class: 'impact' }, roots.map(([name, affected]) => h('li', null, h('strong', null, name), h('span', null, `có thể kéo theo ${list(affected)}`)))) : h('p', { class: 'muted' }, 'Chưa khai quan hệ phụ thuộc nào.'),
    h('p', { class: 'muted small' }, 'Đây là phạm vi có thể bị ảnh hưởng, tính theo quan hệ đã khai. Ảnh hưởng thật phải nhìn vào cảnh báo và kết quả thử endpoint.')];
}

function serviceDetail(topology, name, select) {
  const service = topology.services[name];
  const current = live.services.get(name);
  const hosts = service.hosts || [service.host];
  const affected = dependents(topology, name);
  const word = current ? serviceWord(current) : null;
  const link = (n) => h('button', { type: 'button', class: 'linkish', 'data-key': `pick-${n}`, onclick: () => select(n) }, n);
  const links = (names) => names.map((n, i) => [i ? ', ' : null, link(n)]);
  return [h('header', { class: 'cell-head' }, h('h3', null, name), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Bỏ chọn', title: 'Bỏ chọn', onclick: () => select(name) }, icon('cross', 16))),
    word ? status(WORD_LEVEL[word], SERVICE_WORDS[word]) : hosts.map((host) => h('div', null, status(...placeState(live, host, name)), hosts.length > 1 ? h('span', { class: 'muted' }, ` trên ${host}`) : null)),
    h('dl', { class: 'site-facts' },
      h('div', null, h('dt', null, 'Chạy trên'), h('dd', null, list(hosts))),
      current?.up ? h('div', null, h('dt', null, 'Phản hồi trong'), h('dd', null, text('seconds', current.latency))) : null,
      h('div', null, h('dt', null, 'Cần'), h('dd', null, service.depends_on?.length ? links(service.depends_on) : 'Không cần dịch vụ nào')),
      h('div', null, h('dt', null, 'Nếu hỏng, có thể kéo theo'), h('dd', null, affected.length ? links(affected) : 'Không có dịch vụ nào'))),
    h('div', { class: 'site-actions' }, h('a', { class: 'btn', href: href(`/dich-vu/${name}`) }, 'Xem số đo'),
      current?.incidentId ? h('a', { class: 'btn', href: href(`/su-co/${current.incidentId}`) }, `Mở sự cố ${current.incidentId}`) : null)];
}
