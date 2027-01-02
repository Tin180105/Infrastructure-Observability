// Biểu tượng nét mảnh 20x20, tự vẽ. Màu theo chữ xung quanh (currentColor).

import { s } from './dom.js';

const PATHS = {
  overview: 'M3 9.5L10 3.5l7 6v7a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z',
  host: 'M3 3.5h14v5H3zM3 11.5h14v5H3zM6 6h.01M6 14h.01M9 6h5M9 14h5',
  service: 'M10 3l6.5 3.5v7L10 17l-6.5-3.5v-7zM3.7 6.6L10 10l6.3-3.4M10 10v7',
  metric: 'M3 17h14M3 13l4-5 3 3 6-7',
  incident: 'M10 3.2L17.6 16.5H2.4zM10 8.2v4M10 14.4h.01',
  alert: 'M5 13.5V9a5 5 0 0 1 10 0v4.5l1.5 1.5h-13zM8.5 17.2h3',
  topology: 'M4 4.5a2 2 0 1 0 0 .1zM16 4.5a2 2 0 1 0 0 .1zM10 15.5a2 2 0 1 0 0 .1zM5.6 5.8l3.5 8M14.4 5.8l-3.5 8M6 4.5h8',
  stack: 'M2.5 10h3.2l2-5.5 4 11 2-5.5h3.8',
  anomaly: 'M3 15h2.5l2.5-6 3 8 2.5-10 2 5H17',
  experiment: 'M7.5 3h5M8.5 3v4.5l-4 7.2a1.5 1.5 0 0 0 1.3 2.3h8.4a1.5 1.5 0 0 0 1.3-2.3l-4-7.2V3',
  extension: 'M7 4.5a2 2 0 0 1 4 0h3.5a1 1 0 0 1 1 1V9a2 2 0 0 1 0 4v3.5a1 1 0 0 1-1 1H11a2 2 0 0 1-4 0H4.5a1 1 0 0 1-1-1V13a2 2 0 0 1 0-4V5.5a1 1 0 0 1 1-1z',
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
  book: 'M4 4.5A2.5 2.5 0 0 1 6.5 3H16v14H6.5A2.5 2.5 0 0 0 4 19zM4 4.5v13',
  target: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 13.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM10 10h.01',
  user: 'M10 10a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM4.5 17a5.5 5.5 0 0 1 11 0',
  plus: 'M10 4.5v11M4.5 10h11',
  copy: 'M7 7h9v9H7zM4 13V4h9',
  users: 'M7.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM13.5 9.5a2 2 0 1 0 0-4M3 16.5a4.5 4.5 0 0 1 9 0M12 16.5a3.5 3.5 0 0 1 5-3.2',
  settings: 'M10 12.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM10 3v1.8M10 15.2V17M3 10h1.8M15.2 10H17M5 5l1.3 1.3M13.7 13.7L15 15M15 5l-1.3 1.3M6.3 13.7L5 15',
  telegram: 'M17 3.5L3 9.5l5 2 2 5 7-13zM8 11.5l9-8',
  audit: 'M5 3.5h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM7 7.5h6M7 10.5h6M7 13.5h4',
  eye: 'M2.2 10s3-5.2 7.8-5.2 7.8 5.2 7.8 5.2-3 5.2-7.8 5.2S2.2 10 2.2 10zM10 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  eyeOff: 'M3 3l14 14M8.5 8.5a2.2 2.2 0 0 0 3 3M6 6.2C3.8 7.6 2.2 10 2.2 10s3 5.2 7.8 5.2c1.4 0 2.7-.4 3.8-1M10.4 4.8c4.4.2 7.4 5.2 7.4 5.2a12 12 0 0 1-2 2.7',
};

export function icon(name, size = 18) {
  return s('svg', { class: 'icon', viewBox: '0 0 20 20', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: PATHS[name] || PATHS.overview }));
}

/** Biểu tượng theo mức trạng thái, luôn đi kèm chữ: màu không đứng một mình. */
const LEVEL_ICON = { ok: 'check', watch: 'wait', warning: 'incident', critical: 'cross', unknown: 'unknown' };

export function levelMark(level, size = 14) {
  return s('svg', { class: `mark ${level}`, viewBox: '0 0 20 20', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: PATHS[LEVEL_ICON[level]] }));
}

/** Logo chính IMS: 3 tầng server navy + sóng nhịp tim cyan. */
export function logo(size = 36, { onDark = true } = {}) {
  const rackFill = onDark ? '#11324e' : '#0b2234';
  const rackStroke = onDark ? '#245276' : 'none';
  const haloColor = onDark ? '#0b2234' : '#0b2234';
  const rack = (y) => [
    s('rect', {
      x: 10, y, width: 76, height: 18, rx: 9,
      fill: rackFill,
      stroke: rackStroke,
      'stroke-width': onDark ? 1.5 : 0,
    }),
    s('circle', { cx: 21, cy: y + 9, r: 3.2, fill: '#00c2c7' }),
    s('circle', { cx: 30, cy: y + 9, r: 3.2, fill: '#ffffff' }),
    s('circle', { cx: 39, cy: y + 9, r: 3.2, fill: '#ffffff' }),
  ];
  return s('svg', { class: 'logo', viewBox: '0 0 96 96', width: size, height: size, 'aria-hidden': 'true' },
    ...rack(14),
    ...rack(38),
    ...rack(62),
    s('path', {
      d: 'M8 50h36l7-24 9 34 7-18 5 8h16',
      fill: 'none',
      stroke: haloColor,
      'stroke-width': 8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
    s('path', {
      d: 'M8 50h36l7-24 9 34 7-18 5 8h16',
      fill: 'none',
      stroke: '#00c8cc',
      'stroke-width': 5,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }));
}
