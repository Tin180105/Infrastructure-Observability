// Sơ đồ phụ thuộc: các ô dịch vụ nối bằng dây theo depends_on trong topology.yml.
// Khi có sự cố, dây từ gốc tới dịch vụ bị ảnh hưởng chạy theo chiều lỗi lan.

import { h, render, s } from '../dom.js';
import { text } from '../format.js';
import { levelMark } from '../icons.js';
import { SERVICE_WORDS, WORD_LEVEL, dependencyColumns, dependencyEdges, serviceWord } from '../model.js';
import { hostColor } from '../colors.js';
import { href } from '../state.js';

const TIERS = { web: 'Web', application: 'API', database: 'Database', monitoring: 'Giám sát' };

/** Ô của một dịch vụ. onSelect: bấm để chọn; không truyền thì bấm mở trang dịch vụ. */
export function serviceNode(topology, services, name, { onSelect = null, selected = false } = {}) {
  const service = topology.services[name];
  const current = services.get(name);
  const word = serviceWord(current);
  const content = [
    h('span', { class: 'dep-top' }, h('i', { class: 'swatch', style: { '--c': hostColor(service.host) } }), h('span', { class: 'muted' }, `${TIERS[service.tier] || service.tier} trên ${service.host}`)),
    h('strong', null, name),
    h('span', { class: `status ${WORD_LEVEL[word]}` }, levelMark(WORD_LEVEL[word]), h('span', null, SERVICE_WORDS[word])),
    h('span', { class: 'dep-value' }, current?.up && current.latency !== null ? text('seconds', current.latency) : null),
  ];
  const props = { class: `dep ${word}${selected ? ' selected' : ''}`, 'data-name': name, 'data-key': `dep-${name}` };
  return onSelect
    ? h('button', { type: 'button', ...props, 'aria-pressed': String(selected), onclick: () => onSelect(name) }, content)
    : h('a', { href: href(`/dich-vu/${name}`), ...props }, content);
}

/** Đường dây và đầu mũi tên từ ô a tới ô b. Màn hình hẹp thì các ô xếp dọc, dây đi thẳng xuống hoặc vòng qua mép phải. */
function route(a, b, width) {
  if (b.left >= a.right) {
    const half = (b.left - a.right) / 2;
    return [`M${a.right} ${a.mid}C${a.right + half} ${a.mid} ${b.left - half} ${b.mid} ${b.left - 7} ${b.mid}`,
      `M${b.left - 8} ${b.mid - 5}L${b.left - 1} ${b.mid}L${b.left - 8} ${b.mid + 5}Z`];
  }
  if (b.top - a.bottom < 60) {
    return [`M${a.center} ${a.bottom}L${b.center} ${b.top - 7}`, `M${b.center - 5} ${b.top - 8}L${b.center} ${b.top - 1}L${b.center + 5} ${b.top - 8}Z`];
  }
  const x = width - 7; // giữa hai ô còn thứ khác: đi vòng để không đè lên
  return [`M${a.right} ${a.mid}H${x}V${b.mid}H${b.right + 7}`, `M${b.right + 8} ${b.mid - 5}L${b.right + 1} ${b.mid}L${b.right + 8} ${b.mid + 5}Z`];
}

/**
 * Lớp dây nối phủ lên một vùng chứa các ô .dep. Tự vẽ lại khi vùng đổi kích thước.
 * draw({ topology, names, services }) vẽ các cạnh đã khai báo.
 */
export function wireLayer(ctx, container) {
  const svg = s('svg', { class: 'wires', 'aria-hidden': 'true' });
  container.prepend(svg);
  let data = null;

  function paint() {
    const box = container.getBoundingClientRect();
    if (!data || !box.width) return;
    const place = (name) => {
      const r = container.querySelector(`.dep[data-name="${CSS.escape(name)}"]`)?.getBoundingClientRect();
      return r && { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top, mid: r.top - box.top + r.height / 2, center: r.left - box.left + r.width / 2 };
    };
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    render(svg, dependencyEdges(data.topology, data.names).map(({ from, to }) => {
      const [a, b] = [place(from), place(to)];
      if (!a || !b) return null;
      const effect = data.services.get(from)?.role;
      const cause = data.services.get(to)?.role;
      const carrying = effect === 'affected' && (cause === 'root' || cause === 'affected');
      const [d, tip] = route(a, b, box.width);
      return s('g', { class: `wire${carrying ? ' carrying' : ''}` }, s('path', { class: 'base', d }), carrying ? s('path', { class: 'flow', d }) : null, s('path', { class: 'tip', d: tip }));
    }));
  }

  const observer = new ResizeObserver(paint);
  observer.observe(container);
  ctx.cleanup(() => observer.disconnect());
  return { draw(next) { data = next; paint(); } };
}

/** Chuỗi phụ thuộc xếp thành cột, dùng ở Tổng quan và trang Sự cố. */
export function dependencyMap(ctx) {
  const columns = h('div', { class: 'depmap-columns' });
  const el = h('div', { class: 'depmap' }, columns);
  const wires = wireLayer(ctx, el);
  let shown = '';
  return {
    el,
    update({ topology, names, services }) {
      const key = JSON.stringify([names, names.map((n) => services.get(n))]);
      if (key !== shown) {
        shown = key;
        render(columns, dependencyColumns(topology, names).map((group) => h('div', { class: 'depmap-column' }, group.map((name) => serviceNode(topology, services, name)))));
      }
      wires.draw({ topology, names, services });
    },
  };
}
