// Bộ lọc trên thanh trên: chọn máy (FC-12) và khoảng thời gian (FC-16).

import { h, render } from '../dom.js';
import { clock, dateTime, parts } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { hostOrder } from '../model.js';
import { isLive, setPaused, setScope, state } from '../state.js';
import { RANGES, checkCustomRange, rangeLabel, windowOf } from '../time.js';
import { menu, menuItem } from './menu.js';

function scopeControls(filters) {
  return [filters.host ? hostControl() : null, filters.time ? timeControl() : null];
}

function hostControl() {
  return menu({
    label: `Chọn máy, đang xem ${state.host || 'tất cả'}`,
    button: () => [state.host || 'Tất cả máy', icon('down', 14)],
    panel: (close) => {
      const pick = (host) => () => { close(); setScope({ host }); };
      const topology = live.topology;
      return [
        menuItem({ label: 'Tất cả máy', checked: !state.host, onclick: pick('') }),
        topology ? hostOrder(topology).map((name) => {
          const info = topology.hosts[name];
          return menuItem({ label: name, note: `${info.rack}${info.monitoring ? ', máy logic' : ''}`, checked: state.host === name, onclick: pick(name) });
        }) : h('p', { class: 'menu-note' }, 'Chưa đọc được danh sách máy.'),
        h('p', { class: 'menu-note' }, 'Rack là nhãn giả lập trong lab, không phải vị trí thật.'),
      ];
    },
  });
}

function timeControl() {
  const fixed = Boolean(state.from);
  const longSpan = fixed && state.to - state.from > 86400;
  const fixedText = () => `${longSpan ? dateTime(state.from * 1000, state.utc, false) : clock(state.from * 1000, state.utc)} đến ${longSpan ? dateTime(state.to * 1000, state.utc, false) : clock(state.to * 1000, state.utc)}`;
  return h('div', { class: 'time-control' },
    fixed
      ? h('button', { type: 'button', class: 'live-btn', title: 'Bỏ khoảng cố định, xem số mới nhất', onclick: () => { setScope({ from: null, to: null, paused: false }); } }, icon('play', 14), 'Về trực tiếp')
      : h('button', {
        type: 'button', class: `live-btn${isLive() ? ' on' : ''}`, 'aria-pressed': String(isLive()), 'aria-label': isLive() ? 'Đang chạy trực tiếp, bấm để tạm dừng' : 'Đang tạm dừng, bấm để chạy tiếp',
        title: isLive() ? 'Giữ yên biểu đồ để xem kỹ. Trạng thái sự cố vẫn cập nhật.' : 'Cho biểu đồ chạy tiếp',
        onclick: () => { setPaused(!state.paused); },
      }, icon(isLive() ? 'pause' : 'play', 14), h('span', null, isLive() ? 'Trực tiếp' : 'Tạm dừng')),
    fixed ? h('button', { type: 'button', class: 'icon-btn', title: 'Xem rộng gấp đôi', 'aria-label': 'Xem rộng gấp đôi', onclick: zoomOut }, icon('zoomout', 16)) : null,
    menu({
      label: `Chọn khoảng thời gian, đang xem ${fixed ? fixedText() : rangeLabel(state.range)}`,
      button: () => [fixed ? fixedText() : `${rangeLabel(state.range)} gần nhất`, icon('down', 14)],
      panel: (close) => [
        h('div', { class: 'range-list' }, RANGES.map(([code, , label]) => menuItem({
          label, checked: !fixed && state.range === code,
          onclick: () => { close(); setScope({ range: code, from: null, to: null, paused: false }); },
        }))),
        customRange(close),
      ],
    }));
}

function zoomOut() {
  const span = state.to - state.from;
  const now = Math.floor(Date.now() / 1000);
  const to = Math.min(now, Math.round(state.to + span / 2));
  setScope({ from: Math.round(to - span * 2), to });
}

/** Khoảng tự chọn. Ô nhập theo giờ máy này; kiểm from < to và thời gian lưu trước khi áp dụng. */
function customRange(close) {
  const win = windowOf(state, Date.now());
  const toInput = (sec) => {
    const p = parts(sec * 1000, false);
    const pad = (n) => String(n).padStart(2, '0');
    return `${p.y}-${pad(p.mo)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`;
  };
  const from = h('input', { type: 'datetime-local', name: 'from', value: toInput(win.start) });
  const to = h('input', { type: 'datetime-local', name: 'to', value: toInput(win.end) });
  const error = h('p', { class: 'form-error', role: 'alert' });
  return h('form', {
    class: 'custom-range',
    onsubmit: (event) => {
      event.preventDefault();
      const [a, b] = [Date.parse(from.value) / 1000, Date.parse(to.value) / 1000];
      const message = checkCustomRange(a, b, Date.now() / 1000);
      error.textContent = message || '';
      if (message) return;
      close();
      setScope({ from: a, to: b });
    },
  }, h('label', null, 'Từ', from), h('label', null, 'Đến', to), error, h('button', { type: 'submit', class: 'btn' }, 'Xem khoảng này'));
}

let redraw = null;
/** main.js gọi mỗi khi máy, khoảng thời gian hoặc cách hiện giờ đổi. */
export const refreshControls = () => redraw?.();
export function mountControls(el, filters) {
  redraw = () => render(el, scopeControls(filters));
  redraw();
}
