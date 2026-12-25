// Biểu tượng nét mảnh 20x20, tự vẽ. Màu theo chữ xung quanh (currentColor).

import { s } from './dom.js';

const PATHS = {
  overview: 'M3 3h6v8H3zM11 3h6v5h-6zM3 13h6v4H3zM11 10h6v7h-6z',
  host: 'M3 3.5h14v5H3zM3 11.5h14v5H3zM6 6h.01M6 14h.01M9 6h5M9 14h5',
  service: 'M10 3l6.5 3.5v7L10 17l-6.5-3.5v-7zM3.7 6.6L10 10l6.3-3.4M10 10v7',
  metric: 'M3 17h14M3 13l4-5 3 3 6-7',
  incident: 'M10 3.2L17.6 16.5H2.4zM10 8.2v4M10 14.4h.01',
  alert: 'M5 13.5V9a5 5 0 0 1 10 0v4.5l1.5 1.5h-13zM8.5 17.2h3',
  topology: 'M2.5 8h4v4h-4zM13.5 3h4v4h-4zM13.5 13h4v4h-4zM6.5 10h3.5M10 5v10M10 5h3.5M10 15h3.5',
  stack: 'M2.5 10h3.2l2-5.5 4 11 2-5.5h3.8',
  query: 'M3.5 5.5L8 10l-4.5 4.5M10 15h6.5',
  search: 'M8.7 14.4a5.7 5.7 0 1 0 0-11.4 5.7 5.7 0 0 0 0 11.4zM13 13l4 4',
  pause: 'M6.5 4.5v11M13.5 4.5v11',
  play: 'M6 4l10 6-10 6z',
  sun: 'M10 13.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M4.5 15.5l1.1-1.1M14.4 5.6l1.1-1.1',
  moon: 'M16.5 11.7A6.8 6.8 0 0 1 8.3 3.5a6.8 6.8 0 1 0 8.2 8.2z',
  clock: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 6v4.2l2.8 1.6',
  external: 'M8 4H4v12h12v-4M11.5 3.5h5v5M16.5 3.5L9.5 10.5',
  down: 'M5 7.5l5 5 5-5',
  right: 'M7.5 5l5 5-5 5',
  left: 'M12.5 5l-5 5 5 5',
  check: 'M4 10.5l4 4 8-9',
  cross: 'M5 5l10 10M15 5L5 15',
  unknown: 'M7.4 7.6a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2M10 14.8h.01',
  table: 'M3 4h14v12H3zM3 8h14M3 12h14M8.5 8v8',
  download: 'M10 3v9M6 8.5l4 4 4-4M3.5 16.5h13',
  menu: 'M3 5.5h14M3 10h14M3 14.5h14',
  zoomout: 'M8.7 14.4a5.7 5.7 0 1 0 0-11.4 5.7 5.7 0 0 0 0 11.4zM13 13l4 4M6.2 8.7h5',
  wait: 'M5.5 3h9M5.5 17h9M6.5 3c0 4 7 5 7 7s-7 3-7 7M13.5 3c0 4-7 5-7 7s7 3 7 7',
};

export function icon(name, size = 18) {
  return s('svg', { class: 'icon', viewBox: '0 0 20 20', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: PATHS[name] }));
}

/** Biểu tượng theo mức trạng thái, luôn đi kèm chữ: màu không đứng một mình. */
const LEVEL_ICON = { ok: 'check', watch: 'wait', warning: 'incident', critical: 'cross', unknown: 'unknown' };

export function levelMark(level, size = 14) {
  return s('svg', { class: `mark ${level}`, viewBox: '0 0 20 20', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: PATHS[LEVEL_ICON[level]] }));
}

/** Logo: ba nút nối nhau, nút cuối là gốc lỗi. Đây là ý chính của hệ thống: lần theo phụ thuộc để tìm gốc. */
export function logo() {
  return s('svg', { class: 'logo', viewBox: '0 0 44 20', width: 44, height: 20, 'aria-hidden': 'true' },
    s('path', { class: 'wire', d: 'M6 10h32' }),
    s('circle', { class: 'node', cx: 6, cy: 10, r: 3.6 }),
    s('circle', { class: 'node', cx: 21, cy: 10, r: 3.6 }),
    s('circle', { class: 'root', cx: 37, cy: 10, r: 5.4 }));
}
