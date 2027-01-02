// Các mảnh dùng lại ở nhiều trang: ô trong bảng thiết bị, nhãn trạng thái, thẻ KPI, bảng số, thông báo rỗng.

import { h, render } from '../dom.js';
import { icon, levelMark } from '../icons.js';
import { hostColor } from '../colors.js';
import { SERVICE_WORDS, WORD_LEVEL } from '../model.js';
import { href } from '../state.js';

/** Một ô trong khối .board. span: số cột trên lưới 12 cột. */
export function cell(title, { span = 12, action = null, note = null, className = '', iconName = null } = {}, ...body) {
  return h('section', { class: `cell span-${span} ${className}` },
    title ? h('header', { class: 'cell-head' }, h('h3', null, iconName ? icon(iconName, 17) : null, title), action) : null,
    note ? h('p', { class: 'note' }, note) : null, body);
}

/** Tạo ô rồi trả thêm phần thân để cập nhật nhiều lần. */
export function liveCell(title, options, className = '') {
  const body = h('div', { class: `cell-body ${className}` });
  return { el: cell(title, options, body), body };
}

export const pageHead = (title, intro, ...extra) => h('div', { class: 'page-head' }, h('div', null, h('h2', null, title), intro ? h('p', null, intro) : null), extra);

/** Thẻ KPI hàng đầu theo chuẩn giao diện IMS. */
export function kpiCard({ title, sub = null, value = '–', iconName = 'overview', tone = 'teal', to = null }) {
  const tag = to ? 'a' : 'div';
  return h(tag, { class: 'kpi-card', 'data-tone': tone, href: to || null },
    h('div', { class: 'kpi-icon' }, icon(iconName, 22)),
    h('div', { class: 'kpi-meta' }, h('div', { class: 'kpi-title' }, title), sub ? h('div', { class: 'kpi-sub' }, sub) : null),
    h('div', { class: 'kpi-value' }, String(value)));
}

/** Nhãn pill trạng thái gọn gàng (UP / DOWN / Warning / Critical / Neutral). */
export const pill = (tone, label) => h('span', { class: `pill ${tone}` }, label);

/** Thanh tab gạch chân chuẩn. items: [[key, hrefOrOnclick, label, count?]] */
export function tabsBar(items, activeKey) {
  return h('nav', { class: 'ims-tabs', 'aria-label': 'Chuyển mục' }, items.map(([key, action, label, count]) => {
    const isFn = typeof action === 'function';
    return h(isFn ? 'button' : 'a', {
      type: isFn ? 'button' : null,
      href: isFn ? null : action,
      'data-key': `tab-${key}`,
      'aria-current': !isFn && key === activeKey ? 'page' : null,
      'aria-pressed': isFn ? String(key === activeKey) : null,
      onclick: isFn ? action : null,
    }, label, count !== undefined && count !== null ? h('span', { class: 'tab-count' }, String(count)) : null);
  }));
}

/** Câu tiêu đề: không ngắt dòng giữa tên dịch vụ (demo-web) hay giữa một từ ghép (phản hồi). */
export const phrase = (value) => value.split(/([^\s,]*-[^\s,]+|phản hồi|số đo|kéo theo|liên lạc|ổ đĩa|cảnh báo|trạng thái)/i)
  .map((part, i) => (i % 2 ? h('span', { class: 'nowrap' }, part) : part));

/** Dấu trạng thái kèm chữ. */
export const status = (level, words) => h('span', { class: `status ${level}` }, levelMark(level), h('span', null, words));

export const serviceStatus = (word) => status(WORD_LEVEL[word], SERVICE_WORDS[word]);

/** Tên máy kèm nét màu của máy đó. */
export const hostTag = (host, link = true) => {
  const content = [h('i', { class: 'swatch', style: { '--c': hostColor(host) } }), host];
  return link ? h('a', { class: 'host-tag', href: href(`/may-chu/${host}`), 'data-key': `host-${host}` }, content) : h('span', { class: 'host-tag' }, content);
};

/** Trạng thái rỗng: nói rõ vì sao trống và làm gì tiếp. */
export const empty = (title, hint, action = null) => h('div', { class: 'empty' }, h('strong', null, title), hint ? h('p', null, hint) : null, action);

export const problem = (message) => h('div', { class: 'problem' }, levelMark('unknown', 16), h('span', null, message));

export const externalLink = (url, label) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'external' }, label, icon('external', 14));

/**
 * Bảng có sắp xếp. columns: [{ key, label, num, sort(row), cell(row), width }]
 * Trả { el, update(rows) }. Giữ nguyên cách sắp khi cập nhật.
 */
export function dataTable(columns, { sortKey = null, descending = true, rowKey, rowClass = null, emptyState = null, onRowClick = null } = {}) {
  let current = [];
  let sort = { key: sortKey, desc: descending };
  const el = h('div', { class: 'table-scroll' });

  function draw() {
    if (!current.length) { render(el, emptyState || empty('Chưa có dữ liệu', null)); return; }
    const by = columns.find((c) => c.key === sort.key);
    const rows = by?.sort ? [...current].sort((a, b) => {
      const [x, y] = [by.sort(a), by.sort(b)];
      if (x === y) return 0;
      if (x === null || x === undefined) return 1; // dòng thiếu số luôn nằm cuối
      if (y === null || y === undefined) return -1;
      return (x < y ? -1 : 1) * (sort.desc ? -1 : 1);
    }) : current;
    render(el, h('table', { class: 'grid-table' },
      h('thead', null, h('tr', null, columns.map((c) => h('th', {
        class: c.num ? 'num' : null, scope: 'col', style: c.width ? { width: c.width } : null,
        'aria-sort': sort.key === c.key ? (sort.desc ? 'descending' : 'ascending') : null,
      }, c.sort ? h('button', {
        type: 'button', 'data-key': `sort-${c.key}`,
        onclick: () => { sort = { key: c.key, desc: sort.key === c.key ? !sort.desc : Boolean(c.num) }; draw(); },
      }, c.label, sort.key === c.key ? h('i', { class: `sort ${sort.desc ? 'desc' : 'asc'}` }, icon('down', 12)) : null) : c.label)))),
      h('tbody', null, rows.map((row) => h('tr', {
        'data-row': rowKey?.(row),
        class: [rowClass?.(row), onRowClick ? 'is-clickable' : null].filter(Boolean).join(' ') || null,
        onclick: onRowClick ? (e) => { if (!e.target.closest('a,button')) onRowClick(row); } : null,
      }, columns.map((c) => h('td', { class: c.num ? 'num' : null }, c.cell(row))))))));
  }
  return { el, update(rows) { current = rows; draw(); } };
}
