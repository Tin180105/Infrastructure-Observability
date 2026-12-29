// Khung ứng dụng: thanh bên, thanh trên, chuyển trang.

import { SOURCES, health, onHealth } from './api.js';
import { h, render, renderIfChanged } from './dom.js';
import { clock, duration } from './format.js';
import { icon, logo } from './icons.js';
import { live, onLive, startLive } from './live.js';
import { href, isLive, setDisplay, startState, state, subscribe } from './state.js';
import { createContext } from './ui/context.js';
import { hideTooltip } from './charts/line.js';
import { openPalette } from './ui/palette.js';
import { mountControls, refreshControls } from './ui/controls.js';
import { externalLink } from './ui/parts.js';
import { TOOLS, toolUrl } from './ui/tools.js';

import overview from './pages/overview.js';
import { hostList, hostDetail } from './pages/hosts.js';
import { serviceList, serviceDetail } from './pages/services.js';
import metrics from './pages/metrics.js';
import queryPage from './pages/query.js';
import { incidentList, incidentDetail } from './pages/incidents.js';
import alerts from './pages/alerts.js';
import topologyPage from './pages/topology.js';
import stackPage from './pages/stack.js';

/** [mẫu đường dẫn, tiêu đề, hàm dựng trang, bộ lọc nào có tác dụng] */
const ROUTES = [
  [/^\/$/, 'Tổng quan', overview, { host: true, time: true }],
  [/^\/may-chu$/, 'Máy chủ', hostList, { host: false, time: true }],
  [/^\/may-chu\/([^/]+)$/, 'Máy chủ', hostDetail, { host: false, time: true }],
  [/^\/dich-vu$/, 'Dịch vụ', serviceList, { host: true, time: true }],
  [/^\/dich-vu\/([^/]+)$/, 'Dịch vụ', serviceDetail, { host: false, time: true }],
  [/^\/so-do$/, 'Số đo', metrics, { host: true, time: true }],
  [/^\/truy-van$/, 'Truy vấn', queryPage, { host: false, time: true }],
  [/^\/su-co$/, 'Sự cố', incidentList, { host: false, time: false }],
  [/^\/su-co\/(\d+)$/, 'Sự cố', incidentDetail, { host: false, time: false }],
  [/^\/canh-bao(?:\/(lich-su|luat))?$/, 'Cảnh báo', alerts, { host: true, time: false }],
  [/^\/phu-thuoc$/, 'Phụ thuộc', topologyPage, { host: false, time: false }],
  [/^\/tu-giam-sat$/, 'Tự giám sát', stackPage, { host: false, time: true }],
];

const NAV = [
  ['Theo dõi', [
    ['/', 'Tổng quan', 'overview'],
    ['/may-chu', 'Máy chủ', 'host'],
    ['/dich-vu', 'Dịch vụ', 'service'],
    ['/so-do', 'Số đo', 'metric'],
    ['/truy-van', 'Truy vấn', 'query'],
  ]],
  ['Xử lý', [
    ['/su-co', 'Sự cố', 'incident'],
    ['/canh-bao', 'Cảnh báo', 'alert'],
    ['/phu-thuoc', 'Phụ thuộc', 'topology'],
  ]],
  ['Hệ thống', [
    ['/tu-giam-sat', 'Tự giám sát', 'stack'],
  ]],
];

const inSection = (path) => (path === '/' ? state.path === '/' : state.path === path || state.path.startsWith(`${path}/`));

// ---------- Thanh bên ----------

function sidebar() {
  const links = h('nav', { class: 'nav', 'aria-label': 'Các trang' });
  const badges = { '/su-co': h('span', { class: 'badge', hidden: true }), '/canh-bao': h('span', { class: 'badge', hidden: true }) };
  const drawLinks = () => render(links, NAV.map(([group, items]) => h('div', { class: 'nav-group' },
    h('h2', null, group),
    items.map(([path, label, symbol]) => h('a', {
      href: href(path), 'data-key': `nav-${path}`, class: inSection(path) ? 'active' : null,
      'aria-current': inSection(path) ? 'page' : null, title: label,
    }, icon(symbol), h('span', { class: 'nav-label' }, label), badges[path])))));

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
    render(zoneButton, icon('clock'), h('span', { class: 'nav-label' }, state.utc ? 'Đang hiện giờ UTC' : 'Đang hiện giờ máy này'));
  };

  drawLinks();
  drawButtons();
  subscribe((changed) => { drawLinks(); if (changed.has('theme') || changed.has('utc')) drawButtons(); });

  return h('aside', { class: 'sidebar', id: 'sidebar' },
    h('a', { class: 'brand', href: '#/', title: 'Về Tổng quan' }, logo(), h('span', { class: 'brand-text' }, h('strong', null, 'IMS'), h('small', null, 'Giám sát lab N4.7'))),
    links,
    h('div', { class: 'nav side-foot' }, h('div', { class: 'nav-group' }, h('h2', null, 'Công cụ gốc'),
      TOOLS.map(([tool, label, path]) => externalLink(toolUrl(tool, path), h('span', { class: 'nav-label' }, label)))),
    themeButton, zoneButton));
}

// ---------- Thanh trên ----------

function topbar() {
  const title = h('h1', null);
  const controls = h('div', { class: 'controls' });
  const freshness = h('div', { class: 'freshness', role: 'status' });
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

  const el = h('header', { class: 'topbar' }, menu, title, freshness, controls,
    h('button', { type: 'button', class: 'search-btn', onclick: openPalette, title: 'Tìm trang, máy, dịch vụ, số đo (Ctrl K)' }, icon('search', 16), h('span', null, 'Tìm'), h('kbd', null, 'Ctrl K')));

  // Tuổi của số liệu: người xem luôn biết mình đang nhìn số mới hay số cũ (FC-11).
  const drawFreshness = () => {
    const broken = Object.keys(SOURCES).filter((k) => health[k].ok === false);
    const data = broken.length
      ? ['bad', `Mất kết nối ${broken.map((k) => SOURCES[k].name).join(', ')}`]
      : !live.updatedAt ? ['', 'Đang kết nối'] : isLive() ? ['', `Cập nhật ${clock(live.updatedAt, state.utc)}`] : ['', state.from ? 'Đang xem khoảng cố định' : 'Biểu đồ đang tạm dừng'];
    renderIfChanged(freshness, data, () => h('span', { class: data[0] }, data[1]));
  };
  onLive(drawFreshness);
  onHealth(drawFreshness);
  subscribe((changed) => { drawFreshness(); if (!changed.has('path')) refreshControls(); });
  drawFreshness();

  return { el, set(name, filters) { title.textContent = name; mountControls(controls, filters); } };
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

// ---------- Tiêu đề và biểu tượng tab ----------

function updateTab(pageTitle) {
  const { open, level } = live.summary;
  document.title = `${open ? `(${open}) ` : ''}${pageTitle}, IMS`;
  const color = { ok: '4cc38a', critical: 'f0524f', warning: 'f5b51b', watch: 'f5b51b', unknown: '89a7af' }[level];
  const link = document.querySelector('link[rel="icon"]');
  if (link.dataset.color === color) return;
  link.dataset.color = color;
  link.href = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#112c35"/><path d="M7 16h18" stroke="#89a7af" stroke-width="2.4"/><circle cx="7.5" cy="16" r="3" fill="#e6f0f1"/><circle cx="15.5" cy="16" r="3" fill="#e6f0f1"/><circle cx="24" cy="16" r="4.6" fill="#${color}"/></svg>`)}`;
}

// ---------- Khởi động ----------

function start() {
  startState();
  document.documentElement.dataset.theme = state.theme;
  const bar = topbar();
  const main = h('main', { id: 'main', tabindex: -1 });
  render(document.getElementById('app'),
    h('a', { class: 'skip', href: '#main', onclick: (event) => { event.preventDefault(); main.focus(); } }, 'Tới nội dung chính'),
    sidebar(), h('div', { class: 'scrim', onclick: () => document.body.classList.remove('menu-open') }),
    h('div', { class: 'content' }, bar.el, connectionBanner(), main));

  let context = null;
  let pageTitle = '';
  function open() {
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
  subscribe((changed) => {
    if (changed.has('theme')) document.documentElement.dataset.theme = state.theme;
    if (changed.has('path')) open();
  });
  onLive(() => updateTab(pageTitle));

  addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openPalette(); }
  });

  open();
  startLive();
}

const notFound = () => h('div', { class: 'page' }, h('div', { class: 'empty' }, h('strong', null, 'Không có trang này'),
  h('p', null, 'Đường dẫn có thể đã đổi hoặc gõ sai.'), h('a', { class: 'btn', href: '#/' }, 'Về Tổng quan')));

start();
