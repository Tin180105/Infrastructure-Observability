// Số đo (FC-16): mọi biểu đồ, chia nhóm; lọc theo tên; biểu đồ nào vào màn hình mới đọc dữ liệu.

import { CHARTS, SECTIONS } from '../catalog.js';
import { h, render } from '../dom.js';
import { live } from '../live.js';
import { state } from '../state.js';
import { whenReady } from '../ui/block.js';
import { hostsFor, metricChart } from '../ui/metric.js';
import { empty } from '../ui/parts.js';
import { pendingChart, plain } from '../ui/palette.js';
import { createContext } from '../ui/context.js';

/** Biểu đồ "mỗi máy" và "mỗi dịch vụ" tách thành nhiều ô. */
function expand(def) {
  if (def.per === 'service') {
    return [...live.services.values()].filter((s) => s.instance?.startsWith('http') && (!state.host || s.host === state.host))
      .map((s) => ({ def, service: s.service, title: `${def.title}, ${s.service}` }));
  }
  return hostsFor(def, state.host).map((host) => ({ def, host, title: host ? `${def.title}, ${host}` : def.title }));
}

export default function metrics(ctx) {
  const search = h('input', { type: 'search', placeholder: 'Lọc theo tên', 'aria-label': 'Lọc biểu đồ theo tên' });
  const tree = h('nav', { class: 'tree', 'aria-label': 'Nhóm số đo' });
  const list = h('div', { class: 'metric-sections' });
  const root = h('div', { class: 'metrics-page' }, h('aside', { class: 'metrics-side' }, search, tree), list);
  let inner = null; // các biểu đồ sống trong ngữ cảnh con, dựng lại khi đổi máy hoặc đổi bộ lọc

  function draw() {
    inner?.destroy();
    inner = createContext();
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    const groups = SECTIONS.map(([id, label]) => ({
      id, label,
      items: CHARTS.filter((c) => c.section === id && words.every((w) => plain(`${c.title} ${label} ${c.id}`).includes(w))).flatMap(expand),
    })).filter((g) => g.items.length);

    render(tree, groups.map((g) => h('div', { class: 'tree-group' },
      h('button', { type: 'button', 'data-target': `nhom-${g.id}`, onclick: () => jump(`nhom-${g.id}`) }, g.label, h('span', { class: 'muted' }, g.items.length)),
      h('div', { class: 'tree-items' }, [...new Set(g.items.map((i) => i.def))].map((def) => h('button', { type: 'button', onclick: () => jump(`so-do-${def.id}`) }, def.title))))));

    render(list, groups.length ? groups.map((g) => {
      const seen = new Set();
      return h('section', { id: `nhom-${g.id}` }, h('h2', null, g.label), h('div', { class: `board${g.items.length % 2 ? ' odd' : ''}` },
        g.items.map(({ def, host, service, title }) => {
          const anchor = seen.has(def.id) ? null : `so-do-${def.id}`;
          seen.add(def.id);
          return metricChart(inner, def, { span: 6, host: host ?? undefined, service, title, anchor, lazy: true });
        })));
    }) : empty('Không có biểu đồ nào khớp', `Không tìm thấy "${search.value}". Xóa ô lọc để thấy lại tất cả.`));
    watch();
  }

  function jump(id) {
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // Đánh dấu nhóm đang xem ở cột bên
  let observer = null;
  function watch() {
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) tree.querySelector(`[data-target="${entry.target.id}"]`)?.closest('.tree-group').classList.toggle('current', entry.isIntersecting);
    }, { rootMargin: '-30% 0px -60% 0px' });
    for (const section of list.children) if (section.id) observer.observe(section);
  }

  const jumpFromPalette = () => {
    const { id } = pendingChart;
    if (!id) return;
    pendingChart.id = null;
    requestAnimationFrame(() => document.getElementById(`so-do-${id}`)?.scrollIntoView({ block: 'center' }));
  };

  whenReady(ctx, () => {
    draw();
    jumpFromPalette();
    let timer = null;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 160); });
    ctx.onScope((changed) => { if (changed.has('host')) draw(); });
    addEventListener('ims:jump', jumpFromPalette);
    ctx.cleanup(() => { removeEventListener('ims:jump', jumpFromPalette); clearTimeout(timer); observer?.disconnect(); inner?.destroy(); });
  });
  return root;
}
