// Phiên đăng nhập, màn hình Login có logo rơi từ trên xuống, và trang Hồ sơ cá nhân + Đổi mật khẩu.

import * as api from './api.js';
import { h, s, render } from './dom.js';
import { icon, logo } from './icons.js';
import { cell, pill } from './ui/parts.js';
import { showToast } from './ui/toast.js';

export const authState = {
  ready: false,
  user: null,
  permissions: new Set(),
  notice: '',
};

const listeners = new Set();
export function onAuth(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify() {
  for (const fn of [...listeners]) fn(authState);
}

export const hasPerm = (code) => authState.permissions.has(code);

function setToken(token) {
  try {
    if (token) localStorage.setItem('ims.token', token);
    else localStorage.removeItem('ims.token');
  } catch { /* ignore */ }
}

export async function initAuth() {
  let token = '';
  try { token = localStorage.getItem('ims.token') || ''; } catch { token = ''; }
  if (token) {
    try {
      const me = await api.authMe();
      authState.user = me;
      authState.permissions = new Set(me.permissions || []);
    } catch {
      setToken('');
      authState.user = null;
      authState.permissions = new Set();
    }
  }
  authState.ready = true;
  notify();
}

export async function signIn(username, password) {
  const res = await api.authLogin(username, password);
  setToken(res.token);
  authState.user = res.user;
  authState.permissions = new Set(res.permissions || []);
  authState.notice = '';
  notify();
  showToast(`Đăng nhập thành công (${res.user.username}).`, 'ok');
  return res;
}

export async function signOut(notice = '', skipServer = false) {
  if (!skipServer) {
    try { await api.authLogout(); } catch { /* ignore */ }
  }
  setToken('');
  authState.user = null;
  authState.permissions = new Set();
  authState.notice = notice;
  notify();
  showToast(notice || 'Đã đăng xuất khỏi hệ thống.', 'ok');
}

/** Logo chính 3 tầng server navy + sóng nhịp tim cyan dùng chung toàn hệ thống. */
export function serverPulseLogo(size = 96) {
  return logo(size, { onDark: false });
}

function heroIllustration() {
  const srv = (x) => [
    s('rect', { x, y: 84, width: 42, height: 68, rx: 5, fill: '#0f2940', stroke: '#1e4666', 'stroke-width': 1.5 }),
    s('rect', { x: x + 6, y: 92, width: 30, height: 10, rx: 2, fill: '#163854' }),
    s('rect', { x: x + 6, y: 108, width: 30, height: 10, rx: 2, fill: '#163854' }),
    s('rect', { x: x + 6, y: 124, width: 30, height: 10, rx: 2, fill: '#163854' }),
    s('circle', { cx: x + 11, cy: 97, r: 2, fill: '#14b8a6' }),
    s('circle', { cx: x + 11, cy: 113, r: 2, fill: '#14b8a6' }),
    s('circle', { cx: x + 11, cy: 129, r: 2, fill: '#38bdf8' }),
  ];
  return s('svg', { viewBox: '0 0 360 190', 'aria-hidden': 'true' },
    s('defs', null,
      s('linearGradient', { id: 'imsCloud', x1: '0', y1: '0', x2: '0', y2: '1' },
        s('stop', { offset: '0%', 'stop-color': '#cffafe' }),
        s('stop', { offset: '100%', 'stop-color': '#67e8f9' })),
      s('linearGradient', { id: 'imsBase', x1: '0', y1: '0', x2: '1', y2: '0' },
        s('stop', { offset: '0%', 'stop-color': '#0b2234' }),
        s('stop', { offset: '50%', 'stop-color': '#133a54' }),
        s('stop', { offset: '100%', 'stop-color': '#0b2234' }))),
    s('ellipse', { cx: 185, cy: 168, rx: 145, ry: 12, fill: '#14b8a6', opacity: '0.2' }),
    s('rect', { x: 48, y: 150, width: 274, height: 14, rx: 7, fill: 'url(#imsBase)', stroke: '#2dd4bf', 'stroke-width': 1.8 }),
    s('path', { d: 'M125 60h56c10 0 18-7 18-16s-8-16-17-16c-3-12-14-20-27-20-15 0-27 11-28 25-9 1-16 8-16 17 0 6 5 10 14 10z', fill: 'url(#imsCloud)', stroke: '#2dd4bf', 'stroke-width': 2 }),
    s('path', { d: 'M152 60v14M152 74H87v10M152 74v10M152 74h51v10', fill: 'none', stroke: '#14b8a6', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    ...srv(66),
    ...srv(118),
    ...srv(170),
    s('rect', { x: 226, y: 66, width: 82, height: 64, rx: 6, fill: '#0b2234', stroke: '#2dd4bf', 'stroke-width': 1.8 }),
    s('rect', { x: 233, y: 73, width: 68, height: 50, rx: 3, fill: '#071724' }),
    s('path', { d: 'M238 98h14l6-17 7 25 6-13 5 5h18', fill: 'none', stroke: '#2dd4bf', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    s('rect', { x: 261, y: 130, width: 12, height: 14, fill: '#163854' }),
    s('rect', { x: 248, y: 143, width: 38, height: 6, rx: 3, fill: '#1e4666' }));
}

function featureIconSvg(kind) {
  if (kind === 'rack') {
    const r = (y) => [
      s('rect', { x: 4, y, width: 28, height: 7.5, rx: 3.5, fill: 'none', stroke: '#0b2234', 'stroke-width': 2 }),
      s('circle', { cx: 9, cy: y + 3.8, r: 1.4, fill: '#0d9488' }),
      s('path', { d: `M14 ${y + 3.8}h12`, stroke: '#0d9488', 'stroke-width': 2, 'stroke-linecap': 'round' }),
    ];
    return s('svg', { viewBox: '0 0 36 36', width: 34, height: 34, 'aria-hidden': 'true' }, ...r(4), ...r(14.2), ...r(24.5));
  }
  if (kind === 'bell') {
    return s('svg', { viewBox: '0 0 36 36', width: 34, height: 34, 'aria-hidden': 'true' },
      s('path', { d: 'M11 23v-6a7 7 0 0 1 14 0v6l2.5 3h-19zM15 28.5a3 3 0 0 0 6 0', fill: 'none', stroke: '#0b2234', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      s('path', { d: 'M6 12c-1.8 2.2-1.8 5.8 0 8M30 12c1.8 2.2 1.8 5.8 0 8M9 14c-1 1.4-1 3.6 0 5M27 14c1 1.4 1 3.6 0 5', fill: 'none', stroke: '#0d9488', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  }
  if (kind === 'gear') {
    return s('svg', { viewBox: '0 0 36 36', width: 34, height: 34, 'aria-hidden': 'true' },
      s('circle', { cx: 18, cy: 18, r: 5.5, fill: 'none', stroke: '#0b2234', 'stroke-width': 2.2 }),
      s('path', { d: 'M18 5v3.5M18 27.5V31M5 18h3.5M27.5 18H31M8.8 8.8l2.5 2.5M24.7 24.7l2.5 2.5M27.2 8.8l-2.5 2.5M11.3 24.7l-2.5 2.5', stroke: '#0d9488', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      s('circle', { cx: 18, cy: 18, r: 10, fill: 'none', stroke: '#0d9488', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }));
  }
  return s('svg', { viewBox: '0 0 36 36', width: 34, height: 34, 'aria-hidden': 'true' },
    s('rect', { x: 6, y: 22, width: 5, height: 8, rx: 1, fill: 'none', stroke: '#0b2234', 'stroke-width': 2 }),
    s('rect', { x: 15, y: 17, width: 5, height: 13, rx: 1, fill: 'none', stroke: '#0b2234', 'stroke-width': 2 }),
    s('rect', { x: 24, y: 14, width: 5, height: 16, rx: 1, fill: 'none', stroke: '#0b2234', 'stroke-width': 2 }),
    s('path', { d: 'M6 16l8-5 7 3 9-8', fill: 'none', stroke: '#0d9488', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    s('circle', { cx: 6, cy: 16, r: 2.3, fill: '#ffffff', stroke: '#0d9488', 'stroke-width': 2 }),
    s('circle', { cx: 14, cy: 11, r: 2.3, fill: '#ffffff', stroke: '#0d9488', 'stroke-width': 2 }),
    s('circle', { cx: 21, cy: 14, r: 2.3, fill: '#ffffff', stroke: '#0d9488', 'stroke-width': 2 }),
    s('circle', { cx: 30, cy: 6, r: 2.3, fill: '#ffffff', stroke: '#0d9488', 'stroke-width': 2 }));
}

function scopeIconSvg(kind) {
  if (kind === 'linux') {
    return s('svg', { viewBox: '0 0 32 32', width: 28, height: 28, 'aria-hidden': 'true' },
      s('ellipse', { cx: 16, cy: 18, rx: 8, ry: 9.5, fill: '#0b2234' }),
      s('ellipse', { cx: 16, cy: 19, rx: 5, ry: 7, fill: '#ffffff' }),
      s('circle', { cx: 16, cy: 10, r: 5.5, fill: '#0b2234' }),
      s('circle', { cx: 14, cy: 9, r: 1, fill: '#ffffff' }),
      s('circle', { cx: 18, cy: 9, r: 1, fill: '#ffffff' }),
      s('path', { d: 'M14 11.5h4l-2 2zM10.5 26.5c1.5 1 3 1 3.8 0M17.7 26.5c.8 1 2.3 1 3.8 0', fill: '#f59e0b', stroke: '#f59e0b', 'stroke-width': 1.2, 'stroke-linecap': 'round' }));
  }
  if (kind === 'docker') {
    return s('svg', { viewBox: '0 0 32 32', width: 28, height: 28, 'aria-hidden': 'true' },
      s('rect', { x: 8, y: 12, width: 4, height: 4, rx: 0.7, fill: '#0284c7' }),
      s('rect', { x: 13, y: 12, width: 4, height: 4, rx: 0.7, fill: '#0284c7' }),
      s('rect', { x: 18, y: 12, width: 4, height: 4, rx: 0.7, fill: '#0284c7' }),
      s('rect', { x: 13, y: 7, width: 4, height: 4, rx: 0.7, fill: '#38bdf8' }),
      s('path', { d: 'M5 17h20c0 5-4.5 9-11 9-5.5 0-9-3-9-9z', fill: '#0284c7' }),
      s('circle', { cx: 21, cy: 20, r: 1, fill: '#ffffff' }));
  }
  if (kind === 'http') {
    return s('svg', { viewBox: '0 0 32 32', width: 28, height: 28, 'aria-hidden': 'true' },
      s('circle', { cx: 16, cy: 16, r: 10.5, fill: '#ecfeff', stroke: '#0d9488', 'stroke-width': 2 }),
      s('ellipse', { cx: 16, cy: 16, rx: 4.8, ry: 10.5, fill: 'none', stroke: '#0d9488', 'stroke-width': 1.6 }),
      s('path', { d: 'M6 16h20M7.5 11h17M7.5 21h17', stroke: '#0d9488', 'stroke-width': 1.6 }));
  }
  if (kind === 'alert') {
    return s('svg', { viewBox: '0 0 32 32', width: 28, height: 28, 'aria-hidden': 'true' },
      s('path', { d: 'M9 21v-5.5a7 7 0 0 1 14 0V21l2 2.5H7zM13.5 25.5a2.5 2.5 0 0 0 5 0', fill: '#fee2e2', stroke: '#ef4444', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  }
  if (kind === 'topology') {
    return s('svg', { viewBox: '0 0 32 32', width: 28, height: 28, 'aria-hidden': 'true' },
      s('path', { d: 'M16 11v5M16 16H9v4M16 16h7v4', fill: 'none', stroke: '#0d9488', 'stroke-width': 2 }),
      s('rect', { x: 12.5, y: 5, width: 7, height: 6, rx: 1.5, fill: '#ccfbf1', stroke: '#0d9488', 'stroke-width': 1.8 }),
      s('rect', { x: 5.5, y: 20, width: 7, height: 6, rx: 1.5, fill: '#ccfbf1', stroke: '#0d9488', 'stroke-width': 1.8 }),
      s('rect', { x: 19.5, y: 20, width: 7, height: 6, rx: 1.5, fill: '#ccfbf1', stroke: '#0d9488', 'stroke-width': 1.8 }));
  }
  return featureIconSvg('anomaly');
}

function flowIllustration(step) {
  const base = s('ellipse', { cx: 70, cy: 88, rx: 48, ry: 10, fill: '#cbd5e1', stroke: '#2dd4bf', 'stroke-width': 1.6 });
  if (step === 1) {
    return s('svg', { viewBox: '0 0 140 104', width: 132, height: 98, 'aria-hidden': 'true' },
      base,
      s('rect', { x: 34, y: 46, width: 72, height: 26, rx: 6, fill: '#1e3a5f', stroke: '#0b2234', 'stroke-width': 1.6 }),
      s('rect', { x: 34, y: 18, width: 72, height: 26, rx: 6, fill: '#274c77', stroke: '#0b2234', 'stroke-width': 1.6 }),
      s('circle', { cx: 46, cy: 31, r: 3, fill: '#2dd4bf' }),
      s('circle', { cx: 56, cy: 31, r: 3, fill: '#ffffff' }),
      s('circle', { cx: 46, cy: 59, r: 3, fill: '#2dd4bf' }),
      s('circle', { cx: 56, cy: 59, r: 3, fill: '#ffffff' }));
  }
  if (step === 2) {
    return s('svg', { viewBox: '0 0 140 104', width: 132, height: 98, 'aria-hidden': 'true' },
      base,
      s('rect', { x: 30, y: 16, width: 66, height: 52, rx: 5, fill: '#0b2234', stroke: '#38bdf8', 'stroke-width': 1.8 }),
      s('rect', { x: 35, y: 21, width: 56, height: 42, rx: 3, fill: '#13314c' }),
      s('rect', { x: 43, y: 42, width: 8, height: 15, rx: 1, fill: '#14b8a6' }),
      s('rect', { x: 55, y: 33, width: 8, height: 24, rx: 1, fill: '#2dd4bf' }),
      s('rect', { x: 67, y: 38, width: 8, height: 19, rx: 1, fill: '#38bdf8' }),
      s('circle', { cx: 92, cy: 40, r: 14, fill: '#e0f2fe', stroke: '#0b2234', 'stroke-width': 2.5 }),
      s('circle', { cx: 92, cy: 40, r: 9, fill: '#ffffff' }),
      s('path', { d: 'M102 50l11 11', stroke: '#0b2234', 'stroke-width': 4, 'stroke-linecap': 'round' }));
  }
  if (step === 3) {
    return s('svg', { viewBox: '0 0 140 104', width: 132, height: 98, 'aria-hidden': 'true' },
      base,
      s('path', { d: 'M46 60v-14a20 20 0 0 1 40 0v14l7 8H39z', fill: '#f87171', stroke: '#b91c1c', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
      s('path', { d: 'M59 68a7 7 0 0 0 14 0', fill: '#dc2626' }),
      s('circle', { cx: 90, cy: 26, r: 11, fill: '#ef4444', stroke: '#ffffff', 'stroke-width': 2 }),
      s('path', { d: 'M90 21v6M90 30.5h.01', stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
  }
  return s('svg', { viewBox: '0 0 140 104', width: 132, height: 98, 'aria-hidden': 'true' },
    base,
    s('rect', { x: 54, y: 18, width: 58, height: 42, rx: 5, fill: '#0b2234', stroke: '#334155', 'stroke-width': 1.8 }),
    s('circle', { cx: 83, cy: 39, r: 12, fill: '#10b981' }),
    s('path', { d: 'M77.5 39l4 4 7.5-8', fill: 'none', stroke: '#ffffff', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    s('circle', { cx: 40, cy: 38, r: 11, fill: '#fed7aa' }),
    s('path', { d: 'M24 72c0-11 7-17 16-17s16 6 16 17z', fill: '#2563eb' }),
    s('path', { d: 'M30 34c2-8 18-8 20 0', fill: '#0f172a' }));
}

function userRoleAvatar(kind) {
  if (kind === 'admin') {
    return s('svg', { viewBox: '0 0 64 56', width: 58, height: 52, 'aria-hidden': 'true' },
      s('circle', { cx: 24, cy: 19, r: 9.5, fill: '#fed7aa' }),
      s('path', { d: 'M15 17c1-7 17-7 18 0', fill: '#0f172a' }),
      s('path', { d: 'M8 50c0-11 7-17 16-17s16 6 16 17z', fill: '#1d4ed8' }),
      s('circle', { cx: 47, cy: 31, r: 9, fill: '#cbd5e1', stroke: '#0f172a', 'stroke-width': 1.8 }),
      s('circle', { cx: 47, cy: 31, r: 3.5, fill: '#ffffff', stroke: '#0f172a', 'stroke-width': 1.4 }));
  }
  return s('svg', { viewBox: '0 0 64 56', width: 58, height: 52, 'aria-hidden': 'true' },
    s('rect', { x: 24, y: 12, width: 34, height: 26, rx: 4, fill: '#0b2234', stroke: '#2dd4bf', 'stroke-width': 1.6 }),
    s('path', { d: 'M29 25h7l3-7 4 11 3-6 3 2h5', fill: 'none', stroke: '#2dd4bf', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    s('circle', { cx: 18, cy: 20, r: 8.5, fill: '#fed7aa' }),
    s('path', { d: 'M10 18c1-6 15-6 16 0', fill: '#0f172a' }),
    s('path', { d: 'M5 50c0-10 6-15 13-15s13 5 13 15z', fill: '#0d9488' }));
}

function architectureDiagramSvg() {
  const arrow = (x1, y1, x2, y2) => [
    s('line', { x1, y1, x2, y2, stroke: '#10b981', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    s('path', { d: `M${x2 - 6} ${y2 - 4}l6 4-6 4`, fill: 'none', stroke: '#10b981', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  ];
  const box = (x, y, w, h, fill = '#ffffff', stroke = '#cbd5e1', sw = 1.6) =>
    s('rect', { x, y, width: w, height: h, rx: 10, fill, stroke, 'stroke-width': sw });
  const txt = (x, y, t, size = 14, weight = '700', color = '#0f172a', anchor = 'start') =>
    s('text', { x, y, fill: color, 'font-size': size, 'font-weight': weight, 'text-anchor': anchor }, t);

  return s('svg', { class: 'arch-diagram-svg', viewBox: '0 0 1040 245', role: 'img', 'aria-label': 'Sơ đồ kiến trúc và công nghệ IMS' },
    // Hạ tầng
    box(16, 42, 165, 92, '#f8fafc', '#cbd5e1'),
    s('rect', { x: 28, y: 74, width: 22, height: 26, rx: 3, fill: '#e2e8f0', stroke: '#475569', 'stroke-width': 1.4 }),
    s('path', { d: 'M32 82h14M32 90h14', stroke: '#0d9488', 'stroke-width': 1.8 }),
    txt(58, 68, 'Hạ tầng', 15, '700'),
    txt(58, 88, 'Máy chủ, Container,', 12, '500', '#475569'),
    txt(58, 105, 'Dịch vụ (HTTP/TCP)', 12, '500', '#475569'),
    // Hạ tầng -> 3 Exporters
    s('path', { d: 'M181 88h22M203 34v108M203 34h16M203 88h16M203 142h16', fill: 'none', stroke: '#10b981', 'stroke-width': 2.2 }),
    box(220, 12, 165, 42),
    s('circle', { cx: 238, cy: 33, r: 7, fill: '#ccfbf1', stroke: '#0d9488', 'stroke-width': 1.6 }),
    txt(253, 38, 'Node Exporter', 14, '600'),
    box(220, 66, 165, 42),
    s('rect', { x: 231, y: 79, width: 14, height: 14, rx: 2, fill: '#e0f2fe', stroke: '#0284c7', 'stroke-width': 1.6 }),
    txt(253, 92, 'cAdvisor', 14, '600'),
    box(220, 120, 165, 42),
    s('circle', { cx: 238, cy: 141, r: 7, fill: '#ecfdf5', stroke: '#10b981', 'stroke-width': 1.6 }),
    txt(253, 146, 'Blackbox Exporter', 14, '600'),
    // Exporters -> Prometheus
    s('path', { d: 'M385 34h18v108h-18M403 88h20', fill: 'none', stroke: '#10b981', 'stroke-width': 2.2 }),
    s('path', { d: 'M417 84l6 4-6 4', fill: 'none', stroke: '#10b981', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    // Prometheus
    box(424, 58, 175, 60, '#ecfdf5', '#10b981', 2.2),
    s('circle', { cx: 454, cy: 88, r: 12, fill: '#ea580c' }),
    s('path', { d: 'M454 80c2.5 3 4 5 4 7.5a4 4 0 0 1-8 0c0-1.5.7-2.8 1.7-4 .3 1.5 1 2.2 1.8 2.4-.2-2 .2-4 .5-5.9z', fill: '#ffffff' }),
    txt(475, 93, 'Prometheus', 16, '800', '#0b2234'),
    // Prometheus -> FastAPI
    ...arrow(599, 88, 646, 88),
    box(648, 58, 142, 58),
    s('path', { d: 'M666 86l10-6 10 6-10 6z', fill: '#14b8a6' }),
    txt(695, 92, 'FastAPI', 15, '700'),
    // FastAPI <-> PostgreSQL
    s('path', { d: 'M719 117v25', stroke: '#10b981', 'stroke-width': 2.2 }),
    s('path', { d: 'M715 123l4-5 4 5M715 136l4 5 4-5', fill: 'none', stroke: '#10b981', 'stroke-width': 1.8 }),
    box(642, 142, 154, 42),
    s('ellipse', { cx: 662, cy: 157, rx: 7, ry: 4, fill: '#dbeafe', stroke: '#2563eb', 'stroke-width': 1.6 }),
    s('path', { d: 'M655 157v10c0 2.2 3.1 4 7 4s7-1.8 7-4v-10', fill: '#dbeafe', stroke: '#2563eb', 'stroke-width': 1.6 }),
    txt(678, 168, 'PostgreSQL', 14, '600'),
    // FastAPI -> React Dashboard
    ...arrow(790, 88, 840, 88),
    box(842, 56, 178, 62),
    s('circle', { cx: 868, cy: 87, r: 4, fill: '#0284c7' }),
    s('ellipse', { cx: 868, cy: 87, rx: 14, ry: 6, fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.6 }),
    s('ellipse', { cx: 868, cy: 87, rx: 14, ry: 6, transform: 'rotate(60 868 87)', fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.6 }),
    s('ellipse', { cx: 868, cy: 87, rx: 14, ry: 6, transform: 'rotate(-60 868 87)', fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.6 }),
    txt(892, 82, 'React', 15, '700'),
    txt(892, 102, 'Dashboard', 15, '700'),
    // Prometheus -> Grafana + Alertmanager -> Telegram
    s('path', { d: 'M511 118v44M511 140H380v40M511 162v18', fill: 'none', stroke: '#10b981', 'stroke-width': 2.2 }),
    s('path', { d: 'M376 174l4 6 4-6M507 174l4 6 4-6', fill: 'none', stroke: '#10b981', 'stroke-width': 2.2 }),
    box(304, 182, 146, 52),
    s('circle', { cx: 326, cy: 208, r: 10, fill: '#f97316' }),
    txt(344, 204, 'Grafana', 14, '700'),
    txt(344, 221, '(Phân tích)', 12, '500', '#475569'),
    box(462, 182, 156, 52),
    s('path', { d: 'M480 212v-5a6 6 0 0 1 12 0v5l1.5 2h-15z', fill: '#e2e8f0', stroke: '#334155', 'stroke-width': 1.6 }),
    txt(502, 213, 'Alertmanager', 14, '700'),
    ...arrow(618, 208, 666, 208),
    box(668, 182, 158, 52),
    s('circle', { cx: 692, cy: 208, r: 12, fill: '#38bdf8' }),
    s('path', { d: 'M687 208l9-4-2 9-3-3z', fill: '#ffffff' }),
    txt(712, 204, 'Telegram', 14, '700'),
    txt(712, 221, '(mở rộng)', 12, '500', '#475569'));
}

function prometheusIcon() {
  return s('svg', { viewBox: '0 0 24 24', width: 20, height: 20, 'aria-hidden': 'true' },
    s('circle', { cx: 12, cy: 12, r: 10, fill: '#ea580c' }),
    s('path', { d: 'M12 5.5c2 2.4 3.5 4.2 3.5 6.4a3.5 3.5 0 0 1-7 0c0-1.2.5-2.3 1.4-3.3.2 1.2.8 1.9 1.6 2-.3-1.7.1-3.4.5-5.1zM8.5 17.5h7v1.5h-7z', fill: '#ffffff' }));
}

function passwordInput({ value, required = true, minLength, autocomplete, placeholder, oninput }) {
  let visible = false;
  const inputEl = h('input', {
    type: 'password',
    value,
    required,
    ...(minLength ? { minLength } : {}),
    ...(autocomplete ? { autocomplete } : {}),
    ...(placeholder ? { placeholder } : {}),
    oninput,
  });
  const toggleBtn = h('button', {
    type: 'button',
    class: 'pw-toggle',
    'aria-label': 'Hiện mật khẩu',
    title: 'Hiện mật khẩu',
    onclick: () => {
      visible = !visible;
      inputEl.type = visible ? 'text' : 'password';
      const label = visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
      toggleBtn.setAttribute('aria-label', label);
      toggleBtn.setAttribute('title', label);
      render(toggleBtn, icon(visible ? 'eyeOff' : 'eye', 18));
      inputEl.focus();
    },
  }, icon('eye', 18));
  return h('div', { class: 'pw-wrap' }, inputEl, toggleBtn);
}

/** Giao diện Trang chủ & Giới thiệu IMS + form đăng nhập bằng CSDL thật khi bấm Đăng nhập. */
export function loginScreen() {
  const wrap = h('div', { class: 'login-screen' });
  let activeNav = 'about';
  let showLoginModal = Boolean(authState.notice);
  let username = '';
  let password = '';
  let busy = false;

  const openModal = () => {
    showLoginModal = true;
    draw();
  };

  const closeModal = () => {
    if (busy) return;
    showLoginModal = false;
    draw();
  };

  const onEsc = (e) => {
    if (!wrap.isConnected) {
      document.removeEventListener('keydown', onEsc);
      return;
    }
    if (e.key === 'Escape' && showLoginModal) closeModal();
  };
  document.addEventListener('keydown', onEsc);

  const archNode = (label, svgEl, { highlight = false, sub = '' } = {}) =>
    h('div', { class: `arch-node ${highlight ? 'highlight' : ''}` },
      svgEl,
      h('div', null, h('span', null, label), sub ? h('small', null, sub) : null));

  const secHead = (title, badgeIcon, rightPill = null) =>
    h('div', { class: 'about-sec-head' },
      h('div', { class: 'about-sec-title' },
        h('span', { class: 'about-sec-badge' }, icon(badgeIcon, 18)),
        h('span', null, title)),
      rightPill ? h('span', { class: 'about-pill' }, rightPill) : null);

  const draw = () => {
    const heroEl = h('section', { class: 'intro-hero' },
      h('div', { class: 'intro-hero-copy' },
        h('h1', null, 'Giới thiệu hệ thống IMS'),
        h('div', { class: 'intro-hero-sub' }, 'Infrastructure Monitoring System'),
        h('p', { class: 'intro-hero-desc' }, activeNav === 'about'
          ? 'Giám sát tập trung máy chủ, Cloud và trung tâm dữ liệu. Hỗ trợ phát hiện sự cố và theo dõi tình trạng hạ tầng.'
          : 'Hệ thống giám sát tập trung dành cho hạ tầng máy chủ, Cloud và trung tâm dữ liệu.')),
      h('div', { class: 'intro-hero-art' }, heroIllustration()));

    const homeContent = [
      heroEl,
      h('section', { class: 'intro-features' },
        h('article', { class: 'intro-feature-card' },
          h('div', { class: 'intro-feature-ico' }, featureIconSvg('rack')),
          h('div', null,
            h('h3', null, 'Giám sát tập trung'),
            h('p', null, 'Theo dõi tình trạng máy chủ, dịch vụ và tài nguyên hạ tầng tại một nơi.'))),
        h('article', { class: 'intro-feature-card' },
          h('div', { class: 'intro-feature-ico' }, featureIconSvg('bell')),
          h('div', null,
            h('h3', null, 'Cảnh báo tự động'),
            h('p', null, 'Phát hiện sự cố và gửi cảnh báo kịp thời đến người quản trị.'))),
        h('article', { class: 'intro-feature-card' },
          h('div', { class: 'intro-feature-ico' }, featureIconSvg('anomaly')),
          h('div', null,
            h('h3', null, 'Phát hiện bất thường'),
            h('p', null, 'Phân tích xu hướng và nhận diện các dấu hiệu bất thường trong hạ tầng.')))),
      h('div', { class: 'intro-bottom' },
        h('section', { class: 'intro-section' },
          h('h2', { class: 'intro-section-title' }, 'Kiến trúc tổng quan'),
          h('div', { class: 'arch-board' },
            h('div', { class: 'arch-row' },
              archNode('Máy chủ & dịch vụ', icon('host', 20)),
              h('span', { class: 'arch-arrow' }, '→'),
              archNode('Exporters', icon('settings', 20)),
              h('span', { class: 'arch-arrow' }, '→'),
              archNode('Prometheus', prometheusIcon(), { highlight: true }),
              h('span', { class: 'arch-arrow' }, '→'),
              archNode('Backend API', icon('service', 20)),
              h('span', { class: 'arch-arrow' }, '→'),
              archNode('Web Dashboard', icon('overview', 20))),
            h('div', { class: 'arch-branch' },
              h('span', { class: 'arch-corner', 'aria-hidden': 'true' }),
              archNode('Alertmanager', icon('alert', 18)),
              h('span', { class: 'arch-arrow' }, '→'),
              archNode('Telegram', icon('telegram', 18), { sub: '(mở rộng)' })))),
        h('section', { class: 'intro-section' },
          h('h2', { class: 'intro-section-title' }, 'Đối tượng sử dụng'),
          h('div', { class: 'roles-box' },
            h('div', { class: 'role-item' },
              h('span', { style: { color: '#0d9488' } }, icon('users', 22)),
              h('div', null, h('strong', null, 'Administrator'), h('span', null, ' — Quản trị hệ thống'))),
            h('div', { class: 'role-item' },
              h('span', { style: { color: '#0d9488' } }, icon('user', 22)),
              h('div', null, h('strong', null, 'Viewer'), h('span', null, ' — Theo dõi hệ thống')))))),
    ];

    const scopeCard = (kind, title, desc) =>
      h('article', { class: 'scope-card' },
        h('div', { class: 'scope-ico' }, scopeIconSvg(kind)),
        h('div', null, h('h3', null, title), h('p', null, desc)));

    const flowStep = (num, title, bodyNode) =>
      h('div', { class: 'flow-step' },
        h('div', { class: 'flow-art' }, flowIllustration(num)),
        h('div', { class: 'flow-card' },
          h('div', { class: 'flow-card-head' },
            h('span', { class: 'flow-num' }, String(num)),
            h('h3', null, title)),
          bodyNode));

    const aboutContent = [
      heroEl,
      h('section', { class: 'about-sec' },
        secHead('Mục tiêu dự án', 'target'),
        h('div', { class: 'intro-features' },
          h('article', { class: 'intro-feature-card' },
            h('div', { class: 'intro-feature-ico' }, featureIconSvg('rack')),
            h('div', null,
              h('h3', null, 'Giám sát tập trung'),
              h('p', null, 'Theo dõi tình trạng máy chủ, dịch vụ và tài nguyên hạ tầng tại một nơi.'))),
          h('article', { class: 'intro-feature-card' },
            h('div', { class: 'intro-feature-ico' }, featureIconSvg('bell')),
            h('div', null,
              h('h3', null, 'Phát hiện sự cố sớm'),
              h('p', null, 'Phát hiện sự cố và gửi cảnh báo kịp thời đến người quản trị.'))),
          h('article', { class: 'intro-feature-card' },
            h('div', { class: 'intro-feature-ico' }, featureIconSvg('gear')),
            h('div', null,
              h('h3', null, 'Hỗ trợ vận hành'),
              h('p', null, 'Cung cấp thông tin và công cụ để theo dõi, kiểm tra và xử lý sự cố hiệu quả.'))))),
      h('section', { class: 'about-sec' },
        secHead('Phạm vi giám sát', 'service'),
        h('div', { class: 'scope-grid' },
          scopeCard('linux', 'Máy chủ Linux', 'CPU, RAM, Disk, Network'),
          scopeCard('docker', 'Docker & Container', 'Tài nguyên và trạng thái'),
          scopeCard('http', 'Dịch vụ HTTP/TCP', 'Khả dụng, độ trễ'),
          scopeCard('alert', 'Cảnh báo & sự cố', 'Ngưỡng, xác nhận, phục hồi'),
          scopeCard('topology', 'Topology', 'Quan hệ giữa các đối tượng'),
          scopeCard('anomaly', 'Phân tích bất thường', 'So sánh dữ liệu baseline'))),
      h('section', { class: 'about-sec' },
        secHead('Hệ thống hoạt động như thế nào?', 'play'),
        h('div', { class: 'flow-grid' },
          flowStep(1, 'Thu thập dữ liệu', h('p', null, 'Lấy chỉ số và trạng thái từ máy chủ, container, dịch vụ.')),
          h('div', { class: 'flow-arrow-col', 'aria-hidden': 'true' }, '→'),
          flowStep(2, 'Phân tích và đánh giá', h('p', null, 'Xử lý, tổng hợp và so sánh theo ngưỡng, baseline.')),
          h('div', { class: 'flow-arrow-col', 'aria-hidden': 'true' }, '→'),
          flowStep(3, 'Cảnh báo', h('p', null, 'Gửi cảnh báo khi phát hiện sự cố hoặc bất thường.')),
          h('div', { class: 'flow-arrow-col', 'aria-hidden': 'true' }, '→'),
          flowStep(4, 'Theo dõi và xử lý', h('p', null, 'Người quản trị theo dõi, đánh giá và thực hiện khắc phục sự cố ', h('strong', null, '(không tự động xử lý).'))))),
      h('section', { class: 'about-sec' },
        secHead('Kiến trúc & công nghệ', 'settings', 'Sơ đồ luồng dữ liệu rút gọn'),
        h('div', { class: 'arch-diagram-card' }, architectureDiagramSvg())),
      h('section', { class: 'about-sec' },
        secHead('Đối tượng sử dụng', 'users'),
        h('div', { class: 'users-duo' },
          h('article', { class: 'user-role-card' },
            userRoleAvatar('admin'),
            h('div', null,
              h('h3', null, 'Administrator'),
              h('p', null, 'Quản lý đối tượng giám sát, cấu hình, xác nhận cảnh báo, quản lý tài khoản.'))),
          h('article', { class: 'user-role-card' },
            userRoleAvatar('viewer'),
            h('div', null,
              h('h3', null, 'Viewer'),
              h('p', null, 'Theo dõi dashboard, chỉ số, cảnh báo và lịch sử; chỉ đọc.'))))),
    ];

    const submitBtn = showLoginModal
      ? h('button', { type: 'submit', class: 'btn teal login-submit-btn', disabled: busy }, busy ? 'Đang đăng nhập...' : 'Đăng nhập')
      : null;

    const modalEl = showLoginModal ? h('div', {
      class: 'login-modal-backdrop',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Đăng nhập hệ thống IMS',
      onclick: (e) => { if (e.target === e.currentTarget) closeModal(); },
    },
    h('div', { class: 'login-split-modal' },
      h('div', { class: 'login-col-left' },
        serverPulseLogo(108),
        h('div', { class: 'login-brand-title' }, 'IMS'),
        h('div', { class: 'login-brand-sub' }, 'Infrastructure Monitoring System')),
      h('div', { class: 'login-col-right' },
        h('div', { class: 'login-card-head' },
          h('div', null,
            h('h2', null, 'Đăng nhập hệ thống'),
            h('p', { class: 'note' }, 'Vui lòng đăng nhập để truy cập trang giám sát')),
          h('button', { type: 'button', class: 'login-close-btn', 'aria-label': 'Đóng', onclick: closeModal }, icon('cross', 15))),
        h('form', {
          class: 'form-stack',
          onsubmit: async (e) => {
            e.preventDefault();
            if (busy) return;
            busy = true;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Đang đăng nhập...';
            try {
              await signIn(username.trim(), password);
              document.removeEventListener('keydown', onEsc);
            } catch (err) {
              showToast(err.message || 'Đăng nhập thất bại.', 'crit');
              busy = false;
              submitBtn.disabled = false;
              submitBtn.textContent = 'Đăng nhập';
            }
          },
        },
        h('div', { class: 'form-field' },
          h('label', null, 'Tên đăng nhập'),
          h('input', { value: username, required: true, autocomplete: 'username', placeholder: 'Nhập tên đăng nhập', oninput: (e) => { username = e.target.value; } })),
        h('div', { class: 'form-field' },
          h('label', null, 'Mật khẩu'),
          passwordInput({ value: password, required: true, autocomplete: 'current-password', placeholder: 'Nhập mật khẩu', oninput: (e) => { password = e.target.value; } })),
        h('div', { class: 'login-submit-wrap' }, submitBtn))))) : null;

    render(wrap,
      h('header', { class: 'intro-topbar' },
        h('div', { class: 'intro-topbar-inner' },
          h('a', { class: 'intro-brand', href: '#/', onclick: (e) => { e.preventDefault(); activeNav = 'home'; draw(); scrollTo({ top: 0, behavior: 'smooth' }); } },
            serverPulseLogo(34),
            h('span', { class: 'intro-brand-sep' }, '|'),
            h('span', null, 'IMS')),
          h('nav', { class: 'intro-nav', 'aria-label': 'Điều hướng giới thiệu' },
            h('button', {
              type: 'button',
              class: `intro-nav-link ${activeNav === 'home' ? 'active' : ''}`,
              onclick: () => { activeNav = 'home'; draw(); scrollTo({ top: 0, behavior: 'smooth' }); },
            }, 'Trang chủ'),
            h('button', {
              type: 'button',
              class: `intro-nav-link ${activeNav === 'about' ? 'active' : ''}`,
              onclick: () => { activeNav = 'about'; draw(); scrollTo({ top: 0, behavior: 'smooth' }); },
            }, 'Giới thiệu'),
            h('button', {
              type: 'button',
              class: 'intro-login-btn',
              onclick: openModal,
            }, 'Đăng nhập')))),
      h('main', { class: 'intro-main' }, ...(activeNav === 'about' ? aboutContent : homeContent)),
      h('footer', { class: 'intro-footer' },
        h('div', { class: 'intro-footer-inner' },
          h('span', { class: 'intro-footer-center' }, 'IMS • Nhóm N4.7'))),
      modalEl);
  };

  draw();
  return wrap;
}

/** Trang Hồ sơ cá nhân (#/ho-so): Họ tên, SĐT, Email (khóa), Vai trò (khóa) + Box đổi mật khẩu (tự đăng xuất sau khi lưu). */
export function profilePage() {
  const root = h('div', { class: 'page' });
  const u = authState.user;
  if (!u) return root;

  let fullName = u.full_name || '';
  let phone = u.phone || '';

  let oldPass = '';
  let newPass = '';
  let confirmPass = '';
  let savingPass = false;

  const draw = () => {
    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Hồ sơ cá nhân'), h('p', null, 'Quản lý thông tin tài khoản và thay đổi mật khẩu đăng nhập.')),
        pill('teal', u.role)),
      h('div', { class: 'board' },
        cell('Thông tin tài khoản', { span: 6, iconName: 'user' },
          h('form', {
            class: 'form-stack',
            onsubmit: async (e) => {
              e.preventDefault();
              try {
                const updated = await api.updateProfileApi({ full_name: fullName.trim(), phone: phone.trim() });
                authState.user = { ...authState.user, ...updated };
                showToast('Đã cập nhật họ tên và số điện thoại thành công.', 'ok');
                notify();
              } catch (err) {
                showToast(err.message || 'Không cập nhật được hồ sơ.', 'crit');
              }
              draw();
            },
          },
          h('div', { class: 'form-field' },
            h('label', null, 'Họ và tên *'),
            h('input', { required: true, value: fullName, oninput: (e) => { fullName = e.target.value; } })),
          h('div', { class: 'form-field' },
            h('label', null, 'Số điện thoại (SĐT)'),
            h('input', { value: phone, placeholder: '0901000001', oninput: (e) => { phone = e.target.value; } })),
          h('div', { class: 'form-field' },
            h('label', null, 'Email (không thể chỉnh sửa)'),
            h('input', { value: u.email || '–', readOnly: true, disabled: true })),
          h('div', { class: 'form-field' },
            h('label', null, 'Vai trò (không thể chỉnh sửa)'),
            h('input', { value: u.role, readOnly: true, disabled: true })),
          h('div', { class: 'form-actions' },
            h('button', { type: 'submit', class: 'btn teal' }, 'Lưu thông tin')))),

        cell('Thay đổi mật khẩu', { span: 6, iconName: 'settings' },
          h('form', {
            class: 'form-stack',
            onsubmit: async (e) => {
              e.preventDefault();
              if (newPass.length < 4) {
                showToast('Mật khẩu mới phải có ít nhất 4 ký tự.', 'crit');
                return;
              }
              if (newPass !== confirmPass) {
                showToast('Xác nhận mật khẩu mới không khớp.', 'crit');
                return;
              }
              savingPass = true;
              draw();
              try {
                await api.changeOwnPasswordApi(oldPass, newPass);
                await signOut('Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.', true);
              } catch (err) {
                showToast(err.message || 'Không đổi được mật khẩu.', 'crit');
                savingPass = false;
                draw();
              }
            },
          },
          h('div', { class: 'callout warn' }, icon('alert', 16), h('span', null, 'Sau khi bấm Lưu đổi mật khẩu, tài khoản sẽ tự động đăng xuất để bảo mật.')),
          h('div', { class: 'form-field' },
            h('label', null, 'Mật khẩu cũ *'),
            passwordInput({ required: true, autocomplete: 'current-password', value: oldPass, oninput: (e) => { oldPass = e.target.value; } })),
          h('div', { class: 'form-field' },
            h('label', null, 'Mật khẩu mới *'),
            passwordInput({ required: true, minLength: 4, autocomplete: 'new-password', value: newPass, oninput: (e) => { newPass = e.target.value; } })),
          h('div', { class: 'form-field' },
            h('label', null, 'Xác nhận mật khẩu *'),
            passwordInput({ required: true, minLength: 4, autocomplete: 'new-password', value: confirmPass, oninput: (e) => { confirmPass = e.target.value; } })),
          h('div', { class: 'form-actions' },
            h('button', { type: 'submit', class: 'btn teal', disabled: savingPass }, savingPass ? 'Đang lưu...' : 'Lưu'))))));
  };

  draw();
  return root;
}
