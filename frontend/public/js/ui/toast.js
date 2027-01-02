// Thông báo nổi góc trên bên phải màn hình (thành công / thất bại / cảnh báo).

import { h } from '../dom.js';
import { icon } from '../icons.js';

let stackEl = null;

function ensureStack() {
  if (stackEl && stackEl.isConnected) return stackEl;
  stackEl = h('div', { class: 'toast-stack', 'aria-live': 'polite', 'aria-atomic': 'false' });
  document.body.append(stackEl);
  return stackEl;
}

const TONE_META = {
  ok: { sym: 'check', title: 'Thành công' },
  crit: { sym: 'alert', title: 'Thất bại' },
  warn: { sym: 'alert', title: 'Thông báo' },
};

export function showToast(message, tone = 'ok', durationMs = 4200) {
  if (!message) return null;
  const host = ensureStack();
  const meta = TONE_META[tone] || TONE_META.warn;

  const dismiss = () => {
    if (!item.isConnected) return;
    item.classList.add('leaving');
    setTimeout(() => item.remove(), 180);
  };

  const item = h('div', { class: `toast-item ${tone}`, role: 'status' },
    h('span', { class: 'toast-ico' }, icon(meta.sym, 17)),
    h('div', { class: 'toast-body' },
      h('strong', { class: 'toast-title' }, meta.title),
      h('div', { class: 'toast-msg' }, message)),
    h('button', { type: 'button', class: 'toast-close', 'aria-label': 'Đóng thông báo', onclick: dismiss }, icon('cross', 14)));

  host.append(item);
  if (durationMs > 0) setTimeout(dismiss, durationMs);
  return item;
}
