// Vòng đời của một trang: hẹn giờ, đăng ký, hủy hết khi rời trang.

import { onLive } from '../live.js';
import { isLive, subscribe } from '../state.js';

export function createContext() {
  const controller = new AbortController();
  const cleanups = [];
  const ctx = {
    signal: controller.signal,
    cleanup(fn) { cleanups.push(fn); return fn; },

    /** Gọi fn mỗi khi trạng thái chung có lượt mới, và ngay bây giờ. */
    onLive(fn) { cleanups.push(onLive(fn)); fn(); },

    /** Gọi fn khi người xem đổi máy, khoảng thời gian hoặc cách hiển thị. */
    onScope(fn) { cleanups.push(subscribe(fn)); },

    /**
     * Gọi fn ngay, rồi lặp lại sau mỗi seconds giây. fn chạy xong mới hẹn lượt sau.
     * onlyLive: bỏ qua lượt lặp khi đang tạm dừng hoặc xem khoảng cố định.
     */
    every(seconds, fn, { onlyLive = false } = {}) {
      let timer = null;
      const tick = async () => {
        if (!controller.signal.aborted && !document.hidden && (!onlyLive || isLive())) await fn();
        if (!controller.signal.aborted) timer = setTimeout(tick, seconds * 1000);
      };
      const first = async () => { await fn(); if (!controller.signal.aborted) timer = setTimeout(tick, seconds * 1000); };
      first();
      cleanups.push(() => clearTimeout(timer));
    },

    destroy() {
      controller.abort();
      for (const fn of cleanups.splice(0)) fn();
    },
  };
  return ctx;
}
