// Ô tìm nhanh (Ctrl K): trang, máy, dịch vụ, số đo, sự cố, cảnh báo.

import { CHARTS, SECTIONS } from '../catalog.js';
import { h, render } from '../dom.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { href } from '../state.js';

const PAGES = [
  ['/', 'Tổng quan', 'overview'], ['/may-chu', 'Máy chủ', 'host'], ['/may-chu/dang-ky', 'Đăng ký host', 'host'], ['/dich-vu', 'Dịch vụ & Container', 'service'],
  ['/canh-bao', 'Cảnh báo đang kích hoạt', 'alert'], ['/canh-bao/lich-su', 'Lịch sử cảnh báo', 'alert'], ['/canh-bao/luat', 'Luật cảnh báo', 'alert'], ['/canh-bao/luat/them', 'Thêm luật cảnh báo', 'alert'],
  ['/su-co', 'Sự cố', 'incident'], ['/phu-thuoc', 'Topology hạ tầng', 'topology'],
  ['/bat-thuong', 'Phát hiện bất thường', 'anomaly'], ['/tu-giam-sat', 'Sức khỏe IMS', 'stack'],
  ['/quan-tri/nguoi-dung', 'Người dùng', 'users'], ['/quan-tri/cau-hinh', 'Cấu hình hệ thống', 'settings'],
  ['/quan-tri/telegram', 'Thông báo Telegram', 'telegram'], ['/quan-tri/nhat-ky', 'Nhật ký hoạt động', 'audit'],
  ['/so-do', 'Số đo chi tiết', 'metric'], ['/truy-van', 'Truy vấn PromQL', 'query'],
  ['/ho-so', 'Hồ sơ cá nhân', 'user'],
];

/** Bỏ dấu để gõ "su co" vẫn ra "Sự cố". */
export const plain = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

/** Biểu đồ mà trang Số đo cần cuộn tới sau khi mở; trang đó đọc xong thì xóa. */
export const pendingChart = { id: null };

function entries() {
  const topology = live.topology || { hosts: {}, services: {} };
  const sections = new Map(SECTIONS);
  return [
    ...PAGES.map(([path, label, symbol]) => ({ label, kind: 'Trang', symbol, to: href(path) })),
    ...Object.keys(topology.hosts).map((name) => ({ label: name, kind: 'Máy chủ', symbol: 'host', to: href(`/may-chu/${name}`) })),
    ...Object.keys(topology.services).map((name) => ({ label: name, kind: 'Dịch vụ', symbol: 'service', to: href(`/dich-vu/${name}`) })),
    ...(live.incidents || []).slice(0, 30).map((i) => ({ label: `Sự cố ${i.incident_id}: ${i.title}`, kind: i.state === 'open' ? 'Đang mở' : 'Đã đóng', symbol: 'incident', to: href(`/su-co/${i.incident_id}`) })),
    ...CHARTS.map((c) => ({ label: c.title, kind: sections.get(c.section), symbol: 'metric', to: href('/so-do'), anchor: c.id })),
  ];
}

let dialog = null;

export function openPalette() {
  if (dialog?.open) return;
  let items = [];
  let index = 0;
  const all = entries().map((e) => ({ ...e, search: plain(`${e.label} ${e.kind}`) }));
  const input = h('input', { type: 'search', placeholder: 'Tìm trang, máy, dịch vụ, số đo', 'aria-label': 'Tìm nhanh', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list' });
  const list = h('ul', { class: 'palette-list', id: 'palette-list', role: 'listbox' });

  const choose = (item) => {
    dialog.close();
    pendingChart.id = item.anchor || null;
    if (location.hash === item.to || (!location.hash && item.to === '#/')) dispatchEvent(new CustomEvent('ims:jump'));
    location.hash = item.to.slice(1);
  };
  const draw = () => {
    const words = plain(input.value).split(/\s+/).filter(Boolean);
    items = all.filter((e) => words.every((w) => e.search.includes(w))).slice(0, 40);
    index = Math.min(index, Math.max(0, items.length - 1));
    render(list, items.length ? items.map((item, i) => h('li', {
      role: 'option', id: `palette-${i}`, 'aria-selected': String(i === index), onclick: () => choose(item),
      onpointermove: () => { if (index !== i) { index = i; mark(); } },
    }, icon(item.symbol, 16), h('span', null, item.label), h('span', { class: 'muted' }, item.kind))) : h('li', { class: 'muted none' }, 'Không tìm thấy. Thử tên máy, tên dịch vụ hoặc "cpu", "ram".'));
    mark();
  };
  const mark = () => {
    list.querySelectorAll('[role="option"]').forEach((li, i) => li.setAttribute('aria-selected', String(i === index)));
    input.setAttribute('aria-activedescendant', `palette-${index}`);
    list.children[index]?.scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', () => { index = 0; draw(); });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      index = (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length);
      mark();
    } else if (event.key === 'Enter' && items[index]) { event.preventDefault(); choose(items[index]); }
  });

  dialog = h('dialog', { class: 'palette', 'aria-label': 'Tìm nhanh', onclick: (event) => { if (event.target === dialog) dialog.close(); }, onclose: () => dialog.remove() }, h('div', { class: 'palette-box' }, input, list));
  document.body.append(dialog);
  dialog.showModal();
  draw();
  input.focus();
}
