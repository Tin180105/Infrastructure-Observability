// Nút mở ra một bảng nhỏ. Đóng khi bấm ra ngoài hoặc Esc; mũi tên lên/xuống để đi giữa các mục.

import { h, render } from '../dom.js';

let openMenu = null;

addEventListener('pointerdown', (event) => { if (openMenu && !openMenu.root.contains(event.target)) openMenu.close(); });
addEventListener('hashchange', () => openMenu?.close());

/** button(): nội dung nút. panel(close): nội dung bảng, dựng lại mỗi lần mở. */
export function menu({ button, panel, label, className = '' }) {
  const trigger = h('button', { type: 'button', class: `menu-trigger ${className}`, 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-label': label }, button());
  const sheet = h('div', { class: 'menu-sheet', hidden: true });
  const root = h('div', { class: 'menu' }, trigger, sheet);

  const self = {
    root,
    close(refocus = false) {
      sheet.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (openMenu === self) openMenu = null;
      if (refocus) trigger.focus();
    },
    open() {
      openMenu?.close();
      render(sheet, panel(() => self.close(true)));
      sheet.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      openMenu = self;
      (sheet.querySelector('[aria-checked="true"]') || sheet.querySelector('button, input, a'))?.focus({ preventScroll: true });
    },
  };
  trigger.addEventListener('click', () => (sheet.hidden ? self.open() : self.close(true)));
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sheet.hidden) { event.stopPropagation(); self.close(true); }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key) || sheet.hidden || event.target.matches('input')) return;
    event.preventDefault();
    const items = [...sheet.querySelectorAll('.menu-item')];
    const next = items.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    items[(next + items.length) % items.length]?.focus();
  });
  return root;
}

export const menuItem = ({ label, note = null, checked, onclick }) => h('button', {
  type: 'button', class: 'menu-item', role: 'menuitemradio', 'aria-checked': String(Boolean(checked)), onclick,
}, h('span', { class: 'menu-label' }, label), note ? h('span', { class: 'muted' }, note) : null);
