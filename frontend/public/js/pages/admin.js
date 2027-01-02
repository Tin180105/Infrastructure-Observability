// Nhóm QUẢN TRỊ: Người dùng (SQLite RBAC), Cấu hình, Telegram (FC-52 Đề xuất), Nhật ký hoạt động.

import * as api from '../api.js';
import { authState, hasPerm, signOut } from '../auth.js';
import { h, render } from '../dom.js';
import { dateTime, integer, parseTime } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { alertTitle } from '../model.js';
import { state } from '../state.js';
import { SCRAPE_SECONDS } from '../time.js';
import { cell, dataTable, kpiCard, pill, tabsBar } from '../ui/parts.js';
import { showToast } from '../ui/toast.js';

function deniedCard(title, permCode) {
  const loggedIn = Boolean(authState.user);
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' },
      h('div', null, h('h2', null, title), h('p', null, 'Trang yêu cầu quyền quản trị từ CSDL SQLite.')),
      pill('crit', '403 · KHÔNG CÓ QUYỀN')),
    cell('Truy cập bị từ chối', { iconName: 'alert' },
      h('div', { class: 'form-stack' },
        h('div', { class: 'callout crit' }, icon('alert', 16),
          h('span', null, loggedIn
            ? `Tài khoản "${authState.user.username}" (${authState.user.role}) không có quyền "${permCode}". Chỉ Administrator mới được truy cập.`
            : `Vui lòng đăng nhập bằng tài khoản Administrator (admin / admin-lab) để sử dụng quyền "${permCode}".`)),
        h('div', null, h('button', { type: 'button', class: 'btn teal', onclick: () => signOut() }, icon('user', 15), loggedIn ? 'Đổi tài khoản' : 'Đăng nhập')))));
}

// ---------- 1. Người dùng (SQLite CRUD + Bảng 15 quyền) ----------

export function usersPage() {
  const root = h('div', { class: 'page' });
  let users = [];
  let loaded = false;
  let queryText = '';
  let roleFilter = 'all';
  let stateFilter = 'all';
  let showAddForm = false;
  let fUser = '';
  let fName = '';
  let fPhone = '';
  let fEmail = '';
  let fPass = '';
  let fRole = 'Viewer';
  let resetTarget = null;
  let resetPass = '';
  let resetConfirm = '';

  async function reload() {
    if (!hasPerm('user:manage')) {
      render(root, deniedCard('Quản lý người dùng', 'user:manage'));
      return;
    }
    try {
      users = await api.listUsersApi();
      loaded = true;
    } catch (err) {
      showToast(err.message || 'Không tải được danh sách user từ SQLite.', 'crit');
    }
    draw();
  }

  function draw() {
    if (!hasPerm('user:manage')) {
      render(root, deniedCard('Quản lý người dùng', 'user:manage'));
      return;
    }

    const admins = users.filter((u) => u.role === 'Administrator').length;
    const viewers = users.filter((u) => u.role === 'Viewer').length;
    const active = users.filter((u) => u.is_active).length;

    const filtered = users.filter((u) =>
      (roleFilter === 'all' || u.role === roleFilter)
      && (stateFilter === 'all' || (stateFilter === 'active' ? u.is_active : !u.is_active))
      && (!queryText || `${u.username} ${u.full_name} ${u.email || ''}`.toLowerCase().includes(queryText.toLowerCase())));

    const dt = dataTable([
      { key: 'user', label: 'Tên đăng nhập', cell: (r) => h('strong', null, r.username) },
      { key: 'name', label: 'Họ và tên', cell: (r) => r.full_name },
      { key: 'phone', label: 'SĐT', cell: (r) => h('span', { class: 'nowrap num' }, r.phone || '–') },
      { key: 'role', label: 'Vai trò', cell: (r) => h('span', { class: `tag-badge ${r.role === 'Administrator' ? 'teal' : ''}` }, r.role) },
      { key: 'status', label: 'Trạng thái', cell: (r) => pill(r.is_active ? 'ok' : 'crit', r.is_active ? 'Hoạt động' : 'Đã khóa') },
      { key: 'login', label: 'Đăng nhập gần nhất', num: true, cell: (r) => (r.last_login_at ? dateTime(parseTime(r.last_login_at), state.utc) : 'Chưa từng') },
      {
        key: 'act',
        label: 'Thao tác',
        cell: (r) => {
          const isSelf = authState.user?.id === r.id;
          return h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
            h('button', {
              type: 'button',
              class: 'btn',
              title: 'Đổi vai trò Administrator / Viewer',
              onclick: async () => {
                const nextRole = r.role === 'Administrator' ? 'Viewer' : 'Administrator';
                try {
                  await api.updateUserApi(r.id, { role: nextRole });
                  showToast(`Đã đổi vai trò ${r.username} sang ${nextRole}.`, 'ok');
                  await reload();
                } catch (e) { showToast(e.message || 'Không đổi được vai trò.', 'crit'); }
              },
            }, r.role === 'Administrator' ? 'Hạ Viewer' : 'Nâng Admin'),
            !isSelf ? h('button', {
              type: 'button',
              class: 'btn',
              onclick: async () => {
                try {
                  await api.updateUserApi(r.id, { is_active: !r.is_active });
                  showToast(`${r.is_active ? 'Đã khóa' : 'Đã mở khóa'} tài khoản ${r.username}.`, 'ok');
                  await reload();
                } catch (e) { showToast(e.message || 'Không cập nhật được trạng thái.', 'crit'); }
              },
            }, r.is_active ? 'Khóa' : 'Mở') : null,
            h('button', {
              type: 'button',
              class: 'btn teal',
              onclick: () => { resetTarget = r; resetPass = ''; resetConfirm = ''; draw(); },
            }, 'Đổi mật khẩu'));
        },
      },
    ], { rowKey: (r) => r.id });
    dt.update(filtered);

    const kpis = h('div', { class: 'kpi-grid' },
      kpiCard({ title: 'Tài khoản (SQLite)', sub: 'Lưu trong /data/lab.db', value: integer(users.length), iconName: 'users', tone: 'teal' }),
      kpiCard({ title: 'Administrator', sub: '15/15 quyền hệ thống', value: integer(admins), iconName: 'stack', tone: 'ok' }),
      kpiCard({ title: 'Viewer', sub: '8/15 quyền chỉ xem', value: integer(viewers), iconName: 'user', tone: 'teal' }),
      kpiCard({ title: 'Đang hoạt động', sub: 'Tài khoản mở khóa', value: integer(active), iconName: 'anomaly', tone: 'ok' }));

    const toolbar = h('div', { class: 'filter-bar' },
      h('input', { type: 'search', value: queryText, placeholder: 'Tìm theo tên hoặc đăng nhập...', 'aria-label': 'Tìm người dùng', oninput: (e) => { queryText = e.target.value; draw(); } }),
      h('select', { 'aria-label': 'Vai trò', onchange: (e) => { roleFilter = e.target.value; draw(); } },
        h('option', { value: 'all', selected: roleFilter === 'all' }, 'Vai trò: Tất cả'),
        h('option', { value: 'Administrator', selected: roleFilter === 'Administrator' }, 'Administrator'),
        h('option', { value: 'Viewer', selected: roleFilter === 'Viewer' }, 'Viewer')),
      h('select', { 'aria-label': 'Trạng thái', onchange: (e) => { stateFilter = e.target.value; draw(); } },
        h('option', { value: 'all', selected: stateFilter === 'all' }, 'Trạng thái: Tất cả'),
        h('option', { value: 'active', selected: stateFilter === 'active' }, 'Hoạt động'),
        h('option', { value: 'inactive', selected: stateFilter === 'inactive' }, 'Đã khóa')),
      h('button', { type: 'button', class: 'btn teal', onclick: () => { showAddForm = !showAddForm; draw(); } }, icon('plus', 14), showAddForm ? 'Đóng form' : 'Thêm người dùng'));

    const addBox = showAddForm ? cell('Tạo tài khoản mới (lưu SQLite)', { iconName: 'plus' },
      h('form', {
        class: 'form-stack',
        onsubmit: async (e) => {
          e.preventDefault();
          try {
            const addedUser = fUser.trim();
            await api.createUserApi({
              username: addedUser,
              full_name: fName.trim(),
              phone: fPhone.trim() || null,
              email: fEmail.trim() || null,
              password: fPass,
              role: fRole,
              is_active: true,
            });
            showToast(`Đã thêm tài khoản ${addedUser} (${fRole}) thành công.`, 'ok');
            fUser = ''; fName = ''; fPhone = ''; fEmail = ''; fPass = ''; showAddForm = false;
            await reload();
          } catch (err) { showToast(err.message || 'Thêm tài khoản thất bại.', 'crit'); }
        },
      },
      h('div', { class: 'board' },
        h('div', { class: 'span-4 form-field' }, h('label', null, 'Tên đăng nhập *'), h('input', { required: true, value: fUser, placeholder: 'ops01', oninput: (e) => { fUser = e.target.value; } })),
        h('div', { class: 'span-4 form-field' }, h('label', null, 'Họ và tên *'), h('input', { required: true, value: fName, placeholder: 'Nguyễn Văn A', oninput: (e) => { fName = e.target.value; } })),
        h('div', { class: 'span-4 form-field' }, h('label', null, 'Số điện thoại (SĐT)'), h('input', { value: fPhone, placeholder: '0901234567', oninput: (e) => { fPhone = e.target.value; } })),
        h('div', { class: 'span-4 form-field' }, h('label', null, 'Email'), h('input', { type: 'email', value: fEmail, placeholder: 'ops01@ims.local', oninput: (e) => { fEmail = e.target.value; } })),
        h('div', { class: 'span-4 form-field' }, h('label', null, 'Mật khẩu * (>= 4 ký tự)'), h('input', { type: 'password', required: true, minLength: 4, value: fPass, oninput: (e) => { fPass = e.target.value; } })),
        h('div', { class: 'span-4 form-field' }, h('label', null, 'Vai trò *'),
          h('select', { onchange: (e) => { fRole = e.target.value; } },
            h('option', { value: 'Viewer', selected: fRole === 'Viewer' }, 'Viewer'),
            h('option', { value: 'Administrator', selected: fRole === 'Administrator' }, 'Administrator')))),
      h('div', { class: 'form-actions' },
        h('button', { type: 'submit', class: 'btn teal' }, 'Lưu vào SQLite')))) : null;

    const resetBox = resetTarget ? cell(`Đặt lại mật khẩu cho "${resetTarget.username}" (${resetTarget.role})`, { iconName: 'settings' },
      h('form', {
        class: 'form-stack',
        onsubmit: async (e) => {
          e.preventDefault();
          if (resetPass.length < 4) { showToast('Mật khẩu mới phải từ 4 ký tự trở lên.', 'crit'); return; }
          if (resetPass !== resetConfirm) { showToast('Xác nhận mật khẩu mới không khớp.', 'crit'); return; }
          try {
            const targetId = resetTarget.id;
            const targetName = resetTarget.username;
            await api.updateUserApi(targetId, { password: resetPass });
            if (authState.user?.id === targetId) {
              await signOut(`Đã đặt lại mật khẩu cho ${targetName}. Vui lòng đăng nhập lại.`, true);
              return;
            }
            showToast(`Đã đổi mật khẩu mới cho tài khoản ${targetName} thành công.`, 'ok');
            resetTarget = null; resetPass = ''; resetConfirm = '';
            await reload();
          } catch (err) { showToast(err.message || 'Đổi mật khẩu thất bại.', 'crit'); }
        },
      },
      h('div', { class: 'board' },
        h('div', { class: 'span-6 form-field' }, h('label', null, 'Mật khẩu mới *'), h('input', { type: 'password', required: true, minLength: 4, value: resetPass, oninput: (e) => { resetPass = e.target.value; } })),
        h('div', { class: 'span-6 form-field' }, h('label', null, 'Xác nhận mật khẩu mới *'), h('input', { type: 'password', required: true, minLength: 4, value: resetConfirm, oninput: (e) => { resetConfirm = e.target.value; } }))),
      h('div', { class: 'form-actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => { resetTarget = null; draw(); } }, 'Hủy'),
        h('button', { type: 'submit', class: 'btn teal' }, 'Lưu mật khẩu mới')))) : null;

    const rolesPanel = cell('Phân quyền người dùng', { iconName: 'settings' },
      h('div', { class: 'form-stack' },
        h('div', { class: 'callout' }, icon('stack', 16), h('div', null, h('strong', null, 'Administrator'),
          h('p', { class: 'small' }, 'Toàn quyền cấu hình hệ thống, quản lý người dùng, đặt lại mật khẩu, cấu hình ngưỡng/Telegram và xác nhận cảnh báo (Ack).'))),
        h('div', { class: 'callout', style: { background: 'var(--sunken)', borderColor: 'var(--line)', color: 'var(--ink-2)' } },
          icon('user', 16), h('div', null, h('strong', null, 'Viewer'),
            h('p', { class: 'small' }, 'Chỉ xem thông tin giám sát: Tổng quan, Máy chủ, Dịch vụ, Cảnh báo, Sự cố, Topology, Bất thường, Sức khỏe IMS và Hồ sơ cá nhân.')))));

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Quản lý người dùng'), h('p', null, 'Quản lý tài khoản, vai trò và đặt lại mật khẩu trong SQLite (/data/lab.db).')),
        pill('ok', loaded ? 'DỮ LIỆU THẬT SQLITE' : 'ĐANG TẢI')),
      kpis,
      addBox,
      resetBox,
      h('div', { class: 'split-grid' },
        h('div', { class: 'side-panel' }, toolbar, cell(`Danh sách tài khoản (${filtered.length})`, {}, dt.el)),
        rolesPanel));
  }

  reload();
  return root;
}

// ---------- 2. Cấu hình hệ thống ----------

export function settingsPage(ctx) {
  const root = h('div', { class: 'page' });
  let tab = 'collect';

  const draw = () => {
    if (!hasPerm('system:config')) {
      render(root, deniedCard('Cấu hình hệ thống', 'system:config'));
      return;
    }

    const promOk = api.health.prometheus.ok;
    const amOk = api.health.alertmanager.ok;
    const beOk = api.health.backend.ok;
    const wdOk = api.health.watchdog.ok;

    const tabs = tabsBar([
      ['collect', () => { tab = 'collect'; draw(); }, 'Thu thập dữ liệu'],
      ['conn', () => { tab = 'conn'; draw(); }, 'Kết nối'],
      ['storage', () => { tab = 'storage'; draw(); }, 'Lưu trữ'],
    ], tab);

    const connTable = dataTable([
      { key: 'name', label: 'Thành phần', cell: (r) => h('strong', null, r.name) },
      { key: 'addr', label: 'Địa chỉ nội bộ', cell: (r) => h('code', { class: 'small' }, r.addr) },
      { key: 'role', label: 'Vai trò trong IMS', cell: (r) => h('span', { class: 'tag-badge teal' }, r.role) },
      { key: 'st', label: 'Trạng thái', cell: (r) => pill(r.ok === true ? 'ok' : r.ok === false ? 'crit' : 'neutral', r.ok === true ? 'Đang kết nối' : r.ok === false ? 'Mất kết nối' : 'Chưa kiểm tra') },
    ], { rowKey: (r) => r.name });
    connTable.update([
      { name: 'Prometheus', addr: 'prometheus:9090', role: 'Collector', ok: promOk },
      { name: 'Alertmanager', addr: 'alertmanager:9093', role: 'Thông báo cảnh báo', ok: amOk },
      { name: 'Backend API', addr: 'backend:8000 (SQLite)', role: 'Tương quan & RBAC', ok: beOk },
      { name: 'Watchdog (VM2)', addr: 'host-02:9099', role: 'Canh stack giám sát', ok: wdOk },
    ]);

    const targets = live.targets || [];
    const countJob = (job) => {
      const sub = targets.filter((t) => t.labels.job?.includes(job));
      return `${sub.filter((t) => t.health === 'up').length}/${sub.length} UP`;
    };
    const targetsDt = dataTable([
      { key: 'name', label: 'Target', cell: (r) => h('strong', null, r.name) },
      { key: 'path', label: 'Đường dẫn', cell: (r) => h('code', { class: 'small' }, r.path) },
      { key: 'role', label: 'Vai trò kỳ vọng', cell: (r) => h('span', { class: 'tag-badge teal' }, r.role) },
      { key: 'live', label: 'Thực tế Lab', cell: (r) => pill(r.live.startsWith('0/') ? 'warn' : 'ok', r.live) },
      { key: 'desc', label: 'Mô tả', cell: (r) => r.desc },
    ], { rowKey: (r) => r.name });
    targetsDt.update([
      { name: 'Node Exporter', path: '/metrics (:9100)', role: 'Giám sát máy chủ (host)', live: countJob('node'), desc: 'Thu thập CPU, RAM, ổ đĩa, mạng của host-01 và host-02.' },
      { name: 'cAdvisor', path: '/metrics (:8080)', role: 'Giám sát container', live: countJob('cadvisor'), desc: 'Thu thập tài nguyên từng container Docker.' },
      { name: 'Blackbox Exporter', path: '/probe (:9115)', role: 'Giám sát dịch vụ & tính sẵn sàng', live: countJob('blackbox'), desc: 'Kiểm tra HTTP/HTTPS và cổng TCP theo chu kỳ.' },
    ]);

    let body = null;
    if (tab === 'conn') {
      body = cell('Kiểm tra kết nối các thành phần', { span: 12, iconName: 'topology' }, connTable.el);
    } else if (tab === 'storage') {
      body = cell('Cấu hình lưu trữ dữ liệu', { span: 12, iconName: 'host' },
        h('dl', { class: 'kv-list' },
          h('div', { class: 'kv-row' }, h('dt', null, 'Prometheus TSDB Retention'), h('dd', null, '15 ngày (volume prometheus-data)')),
          h('div', { class: 'kv-row' }, h('dt', null, 'Backend Sự cố & RBAC'), h('dd', null, 'SQLite /data/lab.db (volume backend-data, schema v4)')),
          h('div', { class: 'kv-row' }, h('dt', null, 'Alertmanager Silences / State'), h('dd', null, 'volume alertmanager-data'))));
    } else {
      body = h('div', { class: 'board' },
        cell('Cấu hình Prometheus (Collector)', { span: 5, iconName: 'settings' },
          h('div', { class: 'form-stack' },
            h('div', { class: 'kv-row' }, h('dt', null, 'Prometheus endpoint'), h('dd', null, h('code', { class: 'small' }, 'prometheus:9090'))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Scrape interval'), h('dd', null, `${SCRAPE_SECONDS} giây`)),
            h('div', { class: 'kv-row' }, h('dt', null, 'Scrape timeout'), h('dd', null, '10 giây')),
            h('div', { class: 'kv-row' }, h('dt', null, 'Ngưỡng dữ liệu mới nhất'), h('dd', null, `${SCRAPE_SECONDS * 4} giây`)),
            h('p', { class: 'note' }, 'Các tham số đọc từ infra/prometheus/prometheus.yml. Thay đổi cần sửa file cấu hình và nạp lại container.'))),
        cell('Kết nối hệ thống (Trạng thái thật)', { span: 7, iconName: 'topology' }, connTable.el),
        cell('Cấu hình targets (nguồn dữ liệu)', { span: 12, iconName: 'target' }, targetsDt.el));
    }

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Cấu hình hệ thống'), h('p', null, 'Thông số collector Prometheus và tình trạng kết nối nội bộ Lab N4.7.')),
        h('div', { style: { display: 'flex', gap: '8px' } },
          h('button', { type: 'button', class: 'btn', onclick: () => showToast(`Đã kiểm tra lúc ${new Date().toLocaleTimeString('vi-VN')}: Prometheus ${promOk ? 'OK' : 'DOWN'}, Backend ${beOk ? 'OK' : 'DOWN'}.`, promOk && beOk ? 'ok' : 'warn') }, icon('play', 14), 'Kiểm tra kết nối'),
          h('button', { type: 'button', class: 'btn teal', onclick: () => showToast('Prometheus/Alertmanager được quản lý qua YAML trong infra/ để đảm bảo CI/Git.', 'warn') }, 'Lưu cấu hình'))),
      tabs,
      body);
  };

  draw();
  ctx.onLive(draw);
  return root;
}

// ---------- 3. Thông báo Telegram (FC-52 · P2 – Đề xuất) ----------

const DEMO_TG_HISTORY = [
  { at: '15/12/2026 10:24:00', kind: 'Firing', target: 'demo-web', channel: 'Telegram', result: 'Chờ gửi (mẫu)', tone: 'warn' },
  { at: '15/12/2026 10:41:00', kind: 'Resolved', target: 'demo-web', channel: 'Telegram', result: 'Chờ gửi (mẫu)', tone: 'warn' },
  { at: '16/12/2026 08:15:00', kind: 'Firing', target: 'demo-db', channel: 'Telegram', result: 'Minh họa', tone: 'teal' },
  { at: '16/12/2026 08:37:00', kind: 'Resolved', target: 'demo-db', channel: 'Telegram', result: 'Minh họa', tone: 'teal' },
];

export function telegramPage() {
  const root = h('div', { class: 'page' });
  let templateText = '[{TRẠNG_THÁI}] {TÊN_CẢNH_BÁO} – {MỤC_TIÊU}\nMức độ: {MỨC_ĐỘ}\nThời gian: {THỜI_GIAN}';

  const draw = () => {
    if (!hasPerm('telegram:config')) {
      render(root, deniedCard('Thông báo Telegram', 'telegram:config'));
      return;
    }

    const dt = dataTable([
      { key: 'at', label: 'Thời gian', cell: (r) => r.at },
      { key: 'kind', label: 'Loại thông báo', cell: (r) => pill(r.kind === 'Firing' ? 'crit' : 'ok', r.kind) },
      { key: 'target', label: 'Mục tiêu', cell: (r) => h('strong', null, r.target) },
      { key: 'ch', label: 'Kênh', cell: (r) => r.channel },
      { key: 'res', label: 'Kết quả', cell: (r) => pill(r.tone, r.result) },
    ], { rowKey: (r) => `${r.at}-${r.kind}` });
    dt.update(DEMO_TG_HISTORY);

    const previewBubble = (badgeTone, title, sevText, timeStr) => h('div', {
      style: { padding: '12px 14px', borderRadius: '10px', background: 'var(--panel)', border: '1px solid var(--line)', boxShadow: 'var(--card-shadow)', display: 'grid', gap: '4px' },
    },
    h('strong', null, title),
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, h('span', { class: 'muted small' }, 'Mức độ:'), pill(badgeTone, sevText)),
    h('div', { class: 'muted small' }, `Thời gian: ${timeStr}`),
    h('div', { class: 'muted small' }, 'Mục tiêu: demo-web'));

    render(root,
      h('div', { class: 'page-head' },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
          h('h2', null, 'Thông báo Telegram'),
          h('span', { class: 'tag-badge teal' }, 'FC-52 · P2 – Đề xuất')),
        pill('warn', 'DỮ LIỆU MINH HỌA')),
      h('div', { class: 'board' },
        h('div', { class: 'span-6 side-panel' },
          cell('Kết nối Telegram Bot', { iconName: 'telegram' },
            h('form', { class: 'form-stack', onsubmit: (e) => e.preventDefault() },
              h('div', { class: 'form-field' }, h('label', null, 'Bot token'), h('input', { type: 'password', value: 'sample-token-placeholder', readOnly: true })),
              h('div', { class: 'form-field' }, h('label', null, 'Chat ID'), h('input', { value: '-100xxxxxxxxxx', readOnly: true })),
              h('div', { class: 'kv-row' }, h('dt', null, 'Trạng thái'), h('dd', null, pill('neutral', 'Chưa kết nối (mẫu)'))))),
          cell('Cấu hình thông báo', { iconName: 'alert' },
            h('div', { class: 'form-stack' },
              h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap' } },
                h('label', null, h('input', { type: 'checkbox', checked: true }), ' Firing (phát sinh sự cố)'),
                h('label', null, h('input', { type: 'checkbox', checked: true }), ' Resolved (phục hồi)')),
              h('div', { class: 'form-field' }, h('label', null, 'Mẫu nội dung'),
                h('textarea', { rows: 3, value: templateText, oninput: (e) => { templateText = e.target.value; } })),
              h('div', { style: { display: 'flex', gap: '8px' } },
                h('button', { type: 'button', class: 'btn', onclick: () => showToast('Tính năng gửi Telegram (FC-52) thuộc giai đoạn P2 mở rộng, chưa kết nối Bot thật.', 'warn') }, icon('telegram', 14), 'Gửi thử'),
                h('button', { type: 'button', class: 'btn teal', onclick: () => showToast('Đã lưu mẫu xem trước trên trình duyệt.', 'ok') }, 'Lưu cấu hình'))))),
        cell('Xem trước tin nhắn (mẫu)', { span: 6, iconName: 'telegram' },
          h('div', { style: { display: 'grid', gap: '12px', padding: '14px', borderRadius: '10px', background: 'var(--sunken)' } },
            previewBubble('crit', '[SỰ CỐ] EndpointDown – demo-web', 'Critical', '15/12/2026 10:24:00'),
            previewBubble('ok', '[PHỤC HỒI] EndpointDown – demo-web', 'Resolved', '15/12/2026 10:41:00')))),
      cell('Lịch sử thông báo (dữ liệu minh họa)', { span: 12 }, dt.el));
  };

  draw();
  return root;
}

// ---------- 4. Nhật ký hoạt động (SQLite audit_logs + Alertmanager) ----------

export function auditPage(ctx) {
  const root = h('div', { class: 'page' });
  let actorFilter = 'all';
  let resultFilter = 'all';
  let search = '';
  let selectedId = null;
  let auditRows = [];

  async function reload() {
    if (!hasPerm('audit:view')) {
      render(root, deniedCard('Nhật ký hoạt động quản trị', 'audit:view'));
      return;
    }
    try {
      auditRows = await api.listAuditLogsApi({ limit: 150 });
    } catch {
      auditRows = [];
    }
    draw();
  }

  function draw() {
    if (!hasPerm('audit:view')) {
      render(root, deniedCard('Nhật ký hoạt động quản trị', 'audit:view'));
      return;
    }

    const dbAudit = auditRows.map((a) => ({
      id: `AUD-${a.id}`,
      at: dateTime(parseTime(a.created_at), state.utc),
      actor: a.actor_username,
      role: a.actor_role,
      action: a.action,
      target: a.target,
      result: a.result === 'success' ? 'Thành công' : 'Từ chối',
      ok: a.result === 'success',
      desc: a.detail || '–',
    }));

    const liveAlerts = (live.history || []).slice(0, 8).map((r) => ({
      id: `ALT-${r.id}`,
      at: dateTime(parseTime(r.starts_at), state.utc),
      actor: 'Alertmanager',
      role: 'Hệ thống',
      action: r.status === 'firing' ? 'Ghi nhận Firing' : 'Ghi nhận Resolved',
      target: r.service || r.host || r.alertname,
      result: 'Thành công',
      ok: true,
      desc: alertTitle(r.labels),
    }));

    const combined = [...dbAudit, ...liveAlerts];
    const filtered = combined.filter((row) =>
      (actorFilter === 'all' || row.actor === actorFilter)
      && (resultFilter === 'all' || (resultFilter === 'ok' ? row.ok : !row.ok))
      && (!search || `${row.id} ${row.actor} ${row.action} ${row.target} ${row.desc}`.toLowerCase().includes(search.toLowerCase())));

    if (!selectedId || !filtered.some((r) => r.id === selectedId)) {
      selectedId = filtered[0]?.id || null;
    }

    const actors = [...new Set(combined.map((r) => r.actor))];
    const toolbar = h('div', { class: 'filter-bar' },
      h('select', { 'aria-label': 'Người thực hiện', onchange: (e) => { actorFilter = e.target.value; draw(); } },
        h('option', { value: 'all', selected: actorFilter === 'all' }, 'Người thực hiện: Tất cả'),
        actors.map((a) => h('option', { value: a, selected: actorFilter === a }, a))),
      h('select', { 'aria-label': 'Kết quả', onchange: (e) => { resultFilter = e.target.value; draw(); } },
        h('option', { value: 'all', selected: resultFilter === 'all' }, 'Kết quả: Tất cả'),
        h('option', { value: 'ok', selected: resultFilter === 'ok' }, 'Thành công'),
        h('option', { value: 'fail', selected: resultFilter === 'fail' }, 'Từ chối')),
      h('input', { type: 'search', value: search, placeholder: 'Tìm theo đối tượng, hành động...', 'aria-label': 'Tìm nhật ký', oninput: (e) => { search = e.target.value; draw(); } }),
      h('button', { type: 'button', class: 'btn', onclick: reload }, 'Làm mới'));

    const dt = dataTable([
      { key: 'at', label: 'Thời gian', cell: (r) => r.at },
      { key: 'actor', label: 'Nguồn / Người', cell: (r) => h('strong', null, r.actor) },
      { key: 'act', label: 'Hành động', cell: (r) => r.action },
      { key: 'target', label: 'Đối tượng', cell: (r) => r.target },
      { key: 'res', label: 'Kết quả', cell: (r) => pill(r.ok ? 'ok' : 'crit', r.result) },
    ], {
      rowKey: (r) => r.id,
      rowClass: (r) => (r.id === selectedId ? 'is-selected' : null),
      onRowClick: (r) => { selectedId = r.id; draw(); },
    });
    dt.update(filtered);

    const sel = filtered.find((r) => r.id === selectedId);
    const detailCard = cell('Chi tiết nhật ký', { iconName: 'audit' }, sel ? h('div', { class: 'form-stack' },
      h('dl', { class: 'kv-list' },
        h('div', { class: 'kv-row' }, h('dt', null, 'Mã sự kiện'), h('dd', null, sel.id)),
        h('div', { class: 'kv-row' }, h('dt', null, 'Thời gian'), h('dd', null, sel.at)),
        h('div', { class: 'kv-row' }, h('dt', null, 'Người thực hiện'), h('dd', null, sel.actor)),
        h('div', { class: 'kv-row' }, h('dt', null, 'Vai trò'), h('dd', null, sel.role)),
        h('div', { class: 'kv-row' }, h('dt', null, 'Đối tượng'), h('dd', null, sel.target)),
        h('div', { class: 'kv-row' }, h('dt', null, 'Kết quả'), h('dd', null, pill(sel.ok ? 'ok' : 'crit', sel.result)))),
      h('div', { class: 'callout' }, icon('audit', 16), h('span', null, sel.desc)))
      : h('p', { class: 'note' }, 'Chọn một dòng nhật ký bên trái để xem chi tiết.'));

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Nhật ký hoạt động'), h('p', null, 'Đọc thật từ bảng audit_logs (SQLite) kết hợp lịch sử cảnh báo Alertmanager.')),
        pill('ok', `${filtered.length} BẢN GHI THẬT`)),
      toolbar,
      h('div', { class: 'split-grid' },
        cell('Danh sách nhật ký', {}, dt.el),
        detailCard));
  }

  reload();
  ctx.onLive(draw);
  return root;
}
