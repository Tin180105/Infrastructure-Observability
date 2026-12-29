// Tải dữ liệu về máy người xem.

import { h } from '../dom.js';

/** CSV có thêm BOM để Excel mở đúng tiếng Việt. */
export function saveFile(name, content, type) {
  const url = URL.createObjectURL(new Blob(type === 'text/csv' ? ['\ufeff', content] : [content], { type }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
