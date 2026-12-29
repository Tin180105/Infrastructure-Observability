// Khối tự làm mới: đọc dữ liệu theo khoảng đang chọn rồi vẽ lại. Lỗi thì giữ số cũ, làm mờ và nói rõ.

import { h } from '../dom.js';
import { live } from '../live.js';
import { isLive, state } from '../state.js';
import { windowOf } from '../time.js';
import { problem } from './parts.js';

/**
 * load(win, signal) trả dữ liệu; draw(data, win) dựng giao diện trong el.
 * needsTopology: chờ đọc xong topology (cần để biết máy nào, màu nào).
 */
export function liveBlock(ctx, el, { load, draw, seconds = 15 }) {
  let request = null;
  let data = null;
  let notice = null;

  async function refresh() {
    request?.abort();
    const mine = new AbortController();
    request = mine;
    const win = windowOf(state, Date.now());
    try {
      const next = await load(win, AbortSignal.any([ctx.signal, mine.signal]));
      if (request !== mine) return;
      data = next;
      el.classList.remove('stale');
      notice?.remove();
      notice = null;
      draw(data, win);
    } catch (error) {
      if (mine.signal.aborted || ctx.signal.aborted) return;
      if (error.name !== 'ApiError' && !error.source) console.error(error);
      el.classList.add('stale');
      if (!notice) { notice = h('div', { class: 'block-notice' }); el.prepend(notice); }
      notice.replaceChildren(problem(data ? `${error.message}. Số bên dưới là số cũ.` : error.message));
    }
  }

  ctx.onScope((changed) => {
    if (['host', 'range', 'from', 'to'].some((k) => changed.has(k)) || (changed.has('paused') && !state.paused)) refresh();
    else if (data && (changed.has('utc') || changed.has('theme'))) draw(data, windowOf(state, Date.now()));
  });
  ctx.every(seconds, async () => { if (!data || isLive()) await refresh(); });
}

/** Chờ topology rồi mới dựng trang; đa số màn hình cần biết danh sách máy và dịch vụ. */
export function whenReady(ctx, build) {
  let built = false;
  ctx.onLive(() => {
    if (!built && live.ready) { built = true; build(); }
  });
}
