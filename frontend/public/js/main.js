// Khung ứng dụng: cổng đăng nhập trước khi vào web, thanh bên Navy, topbar xổ menu Hồ sơ cá nhân & Đăng xuất.

import { health, onHealth } from './api.js';
import { h, render } from './dom.js';
import { duration } from './format.js';
import { icon, logo } from './icons.js';
import { live, onLive, startLive } from './live.js';
import { href, setDisplay, startState, state, subscribe } from './state.js';
import { createContext } from './ui/context.js';
import { hideTooltip } from './charts/line.js';
import { authState, hasPerm, initAuth, loginScreen, onAuth, profilePage, serverPulseLogo, signOut } from './auth.js';
import { openPalette } from './ui/palette.js';
import { mountControls, refreshControls } from './ui/controls.js';

import overview from './pages/overview.js';
import { hostList, hostDetail, hostManage, hostRegister, hostTabList } from './pages/hosts.js';
import { serviceList, serviceDetail } from './pages/services.js';
import metrics from './pages/metrics.js';
import queryPage from './pages/query.js';
import { incidentList, incidentDetail } from './pages/incidents.js';
import alerts from './pages/alerts.js';
import topologyPage from './pages/topology.js';
import stackPage from './pages/stack.js';
import anomaliesPage from './pages/anomalies.js';
import { usersPage, settingsPage, telegramPage, auditPage } from './pages/admin.js';

const ROUTES = [
  [/^\/$/, 'Tổng quan', overview, { host: true, time: true }],
  [/^\/may-chu$/, 'Máy chủ', hostList, { host: false, time: true }],
  [/^\/may-chu\/danh-sach$/, 'Máy chủ', hostTabList, { host: false, time: true }],
  [/^\/may-chu\/quan-ly$/, 'Máy chủ', hostManage, { host: false, time: true }],
  [/^\/may-chu\/dang-ky$/, 'Đăng ký host', hostRegister, { host: false, time: false }],
  [/^\/may-chu\/([^/]+)$/, 'Máy chủ', hostDetail, { host: false, time: true }],
  [/^\/dich-vu$/, 'Dịch vụ & Container', serviceList, { host: true, time: true }],
  [/^\/dich-vu\/([^/]+)$/, 'Dịch vụ & Container', serviceDetail, { host: false, time: true }],
  [/^\/canh-bao\/luat\/them$/, 'Thêm luật cảnh báo', (ctx) => alerts(ctx, 'luat/them'), { host: false, time: false }],
  [/^\/canh-bao\/luat\/sua\/([^/]+)$/, 'Sửa ngưỡng cảnh báo', (ctx, name) => alerts(ctx, 'luat/sua', decodeURIComponent(name)), { host: false, time: false }],
  [/^\/canh-bao(?:\/(lich-su|luat))?$/, 'Cảnh báo', alerts, { host: true, time: false }],
  [/^\/su-co$/, 'Sự cố', incidentList, { host: false, time: false }],
  [/^\/su-co\/(\d+)$/, 'Sự cố', incidentDetail, { host: false, time: false }],
  [/^\/phu-thuoc$/, 'Topology', topologyPage, { host: false, time: false }],
  [/^\/bat-thuong$/, 'Bất thường', anomaliesPage, { host: false, time: true }],
  [/^\/tu-giam-sat$/, 'Sức khỏe IMS', stackPage, { host: false, time: true }],
  [/^\/quan-tri\/nguoi-dung$/, 'Người dùng', usersPage, { host: false, time: false }],
  [/^\/quan-tri\/cau-hinh$/, 'Cấu hình', settingsPage, { host: false, time: false }],
  [/^\/quan-tri\/telegram$/, 'Telegram', telegramPage, { host: false, time: false }],
  [/^\/quan-tri\/nhat-ky$/, 'Nhật ký', auditPage, { host: false, time: false }],
  [/^\/ho-so$/, 'Hồ sơ cá nhân', profilePage, { host: false, time: false }],
  [/^\/so-do$/, 'Số đo chi tiết', metrics, { host: true, time: true }],
  [/^\/truy-van$/, 'Truy vấn PromQL', queryPage, { host: false, time: true }],
];

const NAV = [
  [null, [
    ['/', 'Tổng quan', 'overview', null],
    ['/may-chu', 'Máy chủ', 'host', null],
    ['/dich-vu', 'Dịch vụ & Container', 'service', null],
    ['/canh-bao', 'Cảnh báo', 'alert', null],
    ['/su-co', 'Sự cố', 'incident', null],
    ['/phu-thuoc', 'Topology', 'topology', null],
    ['/bat-thuong', 'Bất thường', 'anomaly', null],
    ['/tu-giam-sat', 'Sức khỏe IMS', 'stack', null],
  ]],
  ['Quản trị', [
    ['/quan-tri/nguoi-dung', 'Người dùng', 'users', 'user:manage'],
    ['/quan-tri/cau-hinh', 'Cấu hình', 'settings', 'system:config'],
    ['/quan-tri/telegram', 'Telegram', 'telegram', 'telegram:config'],
    ['/quan-tri/nhat-ky', 'Nhật ký', 'audit', 'audit:view'],
  ]],
];

const inSection = (path) => (path === '/' ? state.path === '/' : state.path === path || state.path.startsWith(`${path}/`));

// ---------- Thanh bên ----------

function sidebar() {
  const links = h('nav', { class: 'nav', 'aria-label': 'Các trang' });
  const badges = { '/su-co': h('span', { class: 'badge', hidden: true }), '/canh-bao': h('span', { class: 'badge', hidden: true }) };
  const drawLinks = () => render(links, NAV.map(([group, items]) => {
    const visible = items.filter(([, , , perm]) => !perm || hasPerm(perm));
    if (!visible.length) return null;
    return h('div', { class: 'nav-group' },
      group ? h('h2', null, group) : null,
      visible.map(([path, label, symbol]) => h('a', {
        href: href(path), 'data-key': `nav-${path}`, class: inSection(path) ? 'active' : null,
        'aria-current': inSection(path) ? 'page' : null, title: label,
      }, icon(symbol), h('span', { class: 'nav-label' }, label), badges[path])));
  }));

  const setBadge = (el, count, level, words) => {
    el.hidden = count === 0;
    el.className = `badge ${level}`;
    el.textContent = count;
    el.setAttribute('aria-label', words);
  };
  onLive(() => {
    const open = (live.incidents || []).filter((i) => i.state === 'open');
    setBadge(badges['/su-co'], open.length, open.some((i) => i.severity === 'critical' && !i.stuck) ? 'critical' : 'warning', `${open.length} sự cố đang mở`);
    const firing = live.alerts.filter((a) => a.state === 'firing' && a.labels.alertname !== 'Watchdog' && !a.muted);
    setBadge(badges['/canh-bao'], firing.length, firing.some((a) => a.labels.severity === 'critical') ? 'critical' : 'warning', `${firing.length} cảnh báo đang kích hoạt`);
  });

  const themeButton = h('button', { type: 'button', class: 'side-btn', onclick: () => setDisplay({ theme: state.theme === 'dark' ? 'light' : 'dark' }) });
  const zoneButton = h('button', { type: 'button', class: 'side-btn', title: 'Đổi cách hiện giờ trên toàn trang', onclick: () => setDisplay({ utc: !state.utc }) });
  const drawButtons = () => {
    render(themeButton, icon(state.theme === 'dark' ? 'sun' : 'moon'), h('span', { class: 'nav-label' }, state.theme === 'dark' ? 'Nền sáng' : 'Nền tối'));
    render(zoneButton, icon('clock'), h('span', { class: 'nav-label' }, state.utc ? 'Giờ UTC' : 'Giờ máy này'));
  };

  drawLinks();
  drawButtons();
  onAuth(drawLinks);
  subscribe((changed) => { drawLinks(); if (changed.has('theme') || changed.has('utc')) drawButtons(); });

  return h('aside', { class: 'sidebar', id: 'sidebar' },
    h('a', { class: 'brand', href: '#/', title: 'Về Tổng quan' }, logo(), h('span', { class: 'brand-text' }, h('strong', null, 'IMS'), h('small', null, 'Infrastructure Monitoring'))),
    links,
    h('div', { class: 'nav side-foot' },
      h('div', { class: 'side-prefs' }, themeButton, zoneButton)));
}

// ---------- Thanh trên + Dropdown Hồ sơ cá nhân & Đăng xuất ----------

function userDropdown() {
  const wrap = h('div', { class: 'user-menu' });
  let open = false;

  const close = () => { if (open) { open = false; draw(); } };
  const onDocClick = (e) => { if (!wrap.contains(e.target)) close(); };
  document.addEventListener('click', onDocClick);

  const draw = () => {
    const u = authState.user;
    render(wrap,
      h('button', {
        type: 'button',
        class: 'top-pill',
        style: { cursor: 'pointer' },
        'aria-expanded': String(open),
        onclick: (e) => { e.stopPropagation(); open = !open; draw(); },
      }, icon('user', 14), u ? `${u.username} · ${u.role}` : 'Tài khoản', icon('down', 12)),
      open ? h('div', { class: 'user-menu-sheet', role: 'menu' },
        h('a', { href: href('/ho-so'), role: 'menuitem', onclick: close }, icon('user', 15), 'Hồ sơ cá nhân'),
        h('button', {
          type: 'button',
          class: 'danger',
          role: 'menuitem',
          onclick: async () => { close(); await signOut(); },
        }, icon('cross', 15), 'Đăng xuất')) : null);
  };

  draw();
  onAuth(draw);
  return wrap;
}

function topbar() {
  const crumb = h('nav', { class: 'breadcrumb', 'aria-label': 'Đường dẫn trang' });
  const controls = h('div', { class: 'controls' });
  const menu = h('button', {
    type: 'button', class: 'icon-btn menu-btn', 'aria-label': 'Mở danh sách trang', 'aria-controls': 'sidebar', 'aria-expanded': 'false',
    onclick: () => toggleMenu(!document.body.classList.contains('menu-open')),
  }, icon('menu', 20));
  const toggleMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  subscribe((changed) => { if (changed.has('path')) toggleMenu(false); });
  addEventListener('keydown', (event) => { if (event.key === 'Escape') toggleMenu(false); });

  const el = h('header', { class: 'topbar' }, menu, crumb,
    controls,
    h('button', { type: 'button', class: 'search-btn', onclick: openPalette, title: 'Tìm trang, máy, dịch vụ, số đo (Ctrl K)' }, icon('search', 16), h('span', null, 'Tìm'), h('kbd', null, 'Ctrl K')),
    userDropdown());

  subscribe((changed) => { if (!changed.has('path')) refreshControls(); });

  return {
    el,
    set(name, filters) {
      el.classList.toggle('has-filters', Boolean(filters?.host || filters?.time));
      render(crumb,
        h('a', { href: '#/' }, 'IMS'),
        h('span', { 'aria-hidden': 'true' }, '›'),
        h('strong', null, name));
      mountControls(controls, filters);
    },
  };
}

// ---------- Mất kết nối ----------

function connectionBanner() {
  const el = h('div', { class: 'banner', role: 'alert', hidden: true });
  const draw = () => {
    const p = health.prometheus;
    el.hidden = p.ok !== false;
    if (!el.hidden) {
      render(el, icon('unknown'), h('span', null, h('strong', null, 'Không đọc được Prometheus. '),
        p.lastOk ? `Mọi số trên trang là số cũ, lần đọc cuối cách đây ${duration((Date.now() - p.lastOk) / 1000)}.` : 'Chưa có số đo nào để hiển thị.'));
    }
  };
  onHealth(draw);
  onLive(draw);
  return el;
}

function updateTab(pageTitle) {
  const { open, level } = live.summary;
  document.title = authState.user ? `${open ? `(${open}) ` : ''}${pageTitle}, IMS` : 'Đăng nhập, IMS';
  const color = { ok: '16a34a', critical: 'dc2626', warning: 'd97706', watch: 'd97706', unknown: '64748b' }[level];
  const link = document.querySelector('link[rel="icon"]');
  if (link.dataset.color === color) return;
  link.dataset.color = color;
  link.href = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="#071522"/><rect x="10" y="14" width="76" height="18" rx="9" fill="#0f2d46"/><circle cx="21" cy="23" r="3.2" fill="#00c2c7"/><circle cx="30" cy="23" r="3.2" fill="#fff"/><circle cx="39" cy="23" r="3.2" fill="#fff"/><rect x="10" y="38" width="76" height="18" rx="9" fill="#0f2d46"/><circle cx="21" cy="47" r="3.2" fill="#00c2c7"/><circle cx="30" cy="47" r="3.2" fill="#fff"/><circle cx="39" cy="47" r="3.2" fill="#fff"/><rect x="10" y="62" width="76" height="18" rx="9" fill="#0f2d46"/><circle cx="21" cy="71" r="3.2" fill="#00c2c7"/><circle cx="30" cy="71" r="3.2" fill="#fff"/><circle cx="39" cy="71" r="3.2" fill="#fff"/><path d="M8 50h36l7-24 9 34 7-18 5 8h16" fill="none" stroke="#071522" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 50h36l7-24 9 34 7-18 5 8h16" fill="none" stroke="#00c8cc" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="80" cy="18" r="10" fill="#${color}" stroke="#071522" stroke-width="3"/></svg>`)}`;
}

// ---------- Khởi động ----------

function start() {
  startState();
  document.documentElement.dataset.theme = state.theme;
  const appEl = document.getElementById('app');

  let context = null;
  let pageTitle = '';
  let liveStarted = false;
  let shellMounted = false;
  let bar = null;
  let main = null;

  function open() {
    if (!authState.user || !main) return;
    context?.destroy();
    hideTooltip();
    context = createContext();
    const route = ROUTES.find(([pattern]) => pattern.test(state.path));
    const [pattern, title, build, filters] = route || [null, 'Không có trang này', notFound, {}];
    pageTitle = title;
    bar.set(title, filters);
    const args = pattern ? state.path.match(pattern).slice(1) : [];
    render(main, build(context, ...args));
    scrollTo(0, 0);
    updateTab(pageTitle);
  }

  function renderRoot() {
    if (!authState.ready) {
      shellMounted = false;
      render(appEl, h('div', { class: 'login-loading-screen' },
        h('div', { class: 'login-stage' },
          h('div', { class: 'login-logo-wrap' }, serverPulseLogo(84), h('div', { class: 'login-brand-sub' }, 'Đang kiểm tra phiên...')))));
      return;
    }
    if (!authState.user) {
      context?.destroy();
      context = null;
      shellMounted = false;
      bar = null;
      main = null;
      updateTab('Giới thiệu hệ thống');
      render(appEl, loginScreen());
      return;
    }
    if (!shellMounted) {
      shellMounted = true;
      bar = topbar();
      main = h('main', { id: 'main', tabindex: -1 });
      render(appEl,
        h('a', { class: 'skip', href: '#main', onclick: (event) => { event.preventDefault(); main.focus(); } }, 'Tới nội dung chính'),
        sidebar(), h('div', { class: 'scrim', onclick: () => document.body.classList.remove('menu-open') }),
        h('div', { class: 'content' }, bar.el, connectionBanner(), main));
      if (!liveStarted) {
        liveStarted = true;
        startLive();
      }
      open();
    }
  }

  subscribe((changed) => {
    if (changed.has('theme')) document.documentElement.dataset.theme = state.theme;
    if (changed.has('path')) open();
  });
  onLive(() => { if (authState.user) updateTab(pageTitle); });
  onAuth(() => renderRoot());

  addEventListener('keydown', (event) => {
    if (authState.user && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openPalette();
    }
  });

  renderRoot();
  initAuth();
}

const notFound = () => h('div', { class: 'page' }, h('div', { class: 'empty' }, h('strong', null, 'Không có trang này'),
  h('p', null, 'Đường dẫn có thể đã đổi hoặc gõ sai.'), h('a', { class: 'btn', href: '#/' }, 'Về Tổng quan')));

start();
