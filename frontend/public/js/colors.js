// Màu của số liệu. Một máy giữ đúng một màu ở mọi trang, kể cả khi lọc (không tô lại theo thứ hạng).
// Giá trị màu cho nền tối và nền sáng nằm ở css/tokens.css.

import { live } from './live.js';
import { hostOrder } from './model.js';

const HOST_SLOTS = 4;

export function hostColor(host) {
  const index = live.topology ? hostOrder(live.topology).indexOf(host) : -1;
  return index >= 0 && index < HOST_SLOTS ? `var(--h${index + 1})` : 'var(--h0)';
}

/** Màu theo loại (user, system, ...): slot 1..4, slot 0 là phần nền ít quan trọng. */
export const slotColor = (slot) => `var(--h${slot})`;

const MIXES = [null, ['var(--ink)', 45], ['var(--panel)', 35], ['var(--ink)', 22], ['var(--panel)', 18]];

/** Nhiều đường cùng một máy: cùng tông màu, khác độ đậm. Mắt chỉ phân biệt được 5 độ đậm, từ đường thứ 6 thêm nét đứt. */
export function shade(color, index) {
  const mix = MIXES[index % MIXES.length];
  return { color: mix ? `color-mix(in oklab, ${color}, ${mix[0]} ${mix[1]}%)` : color, dashed: index >= MIXES.length };
}
