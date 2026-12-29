// Trạng thái dùng chung: đang ở trang nào, xem máy nào, khoảng thời gian nào.
// Nằm hết trên URL (#/duong-dan?may=host-01&khoang=1h) để gửi link cho nhau mở ra đúng màn hình đó.
// Sáng/tối và múi giờ là sở thích của từng máy nên lưu ở localStorage.

import { DEFAULT_RANGE, RANGES } from './time.js';

export const state = {
  path: '/',
  host: '',            // '' = tất cả máy
  range: DEFAULT_RANGE,
  from: null,          // khoảng tự chọn (giây epoch); có from/to thì không chạy trực tiếp
  to: null,
  paused: false,       // người xem bấm tạm dừng
  utc: false,
  theme: 'dark',
  q: '',               // câu PromQL, chỉ dùng ở trang Truy vấn
};

const listeners = new Set();

/** fn(changedKeys: Set) được gọi sau mỗi lần đổi. Trả về hàm hủy đăng ký. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const isLive = () => !state.paused && !state.from;

function readHash() {
  const [path, query = ''] = location.hash.replace(/^#/, '').split('?');
  const params = new URLSearchParams(query);
  const range = params.get('khoang');
  const from = Number(params.get('tu')) || null;
  const to = Number(params.get('den')) || null;
  let decoded = path || '/';
  try { decoded = decodeURIComponent(decoded); } catch { /* giữ nguyên nếu URL gõ sai */ }
  return {
    path: decoded,
    host: params.get('may') || '',
    q: params.get('q') || '',
    range: RANGES.some(([code]) => code === range) ? range : DEFAULT_RANGE,
    from: from && to && from < to ? from : null,
    to: from && to && from < to ? to : null,
  };
}

/** Link tới một trang, giữ nguyên máy và khoảng thời gian đang chọn. */
export function href(path, overrides = {}) {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();
  if (next.host) params.set('may', next.host);
  if (next.from && next.to) {
    params.set('tu', Math.round(next.from));
    params.set('den', Math.round(next.to));
  } else if (next.range !== DEFAULT_RANGE) {
    params.set('khoang', next.range);
  }
  if (path === '/truy-van' && next.q) params.set('q', next.q);
  const query = params.toString();
  return `#${path}${query ? `?${query}` : ''}`;
}

function apply(next) {
  const changed = new Set(Object.keys(next).filter((key) => state[key] !== next[key]));
  if (!changed.size) return;
  Object.assign(state, next);
  for (const fn of [...listeners]) fn(changed);
}

/** Đổi máy hoặc khoảng thời gian; ghi vào URL để nút Quay lại của trình duyệt dùng được. */
export function setScope(patch) {
  const target = href(state.path, patch);
  if ('paused' in patch) apply({ paused: patch.paused });
  if (target !== (location.hash || '#/')) location.hash = target.slice(1);
}

export function setPaused(paused) {
  apply({ paused });
}

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* trình duyệt chặn lưu thì thôi */ } },
};

export function setDisplay(patch) {
  if ('theme' in patch) store.set('ims.theme', patch.theme);
  if ('utc' in patch) store.set('ims.utc', patch.utc ? '1' : '');
  apply(patch);
}

export function startState() {
  Object.assign(state, readHash(), {
    theme: store.get('ims.theme') === 'light' ? 'light' : 'dark',
    utc: store.get('ims.utc') === '1',
  });
  addEventListener('hashchange', () => apply(readHash()));
}
