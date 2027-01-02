// Giám sát máy chủ: tabs Danh sách host | Chi tiết host | Quản lý & Nhóm + trang Đăng ký host.

import { createHostApi, deleteHostApi, query } from '../api.js';
import { hasPerm, signOut } from '../auth.js';
import { NOW, chart } from '../catalog.js';
import { latest } from '../charts/data.js';
import { spark } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h, render } from '../dom.js';
import { ago, duration, text } from '../format.js';
import { icon } from '../icons.js';
import { live, refreshTopologyNow } from '../live.js';
import { hostOrder, sharesMachineWith } from '../model.js';
import { href } from '../state.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { metricChart, loadChart } from '../ui/metric.js';
import { cell, dataTable, hostTag, pill, tabsBar } from '../ui/parts.js';
import { showToast } from '../ui/toast.js';

const STALE_SECONDS = 45;
const valueFor = (rows, host) => rows.find((r) => r.labels.host === host)?.value ?? null;

function hostStatusPill(hostState) {
  if (!hostState || hostState.reachable === null) return pill('neutral', 'No Data');
  if (hostState.incident) return pill('crit', 'Incident');
  if (hostState.reachable === false) return pill('crit', 'DOWN');
  const down = hostState.targets.filter((t) => t.health !== 'up').length;
  return down ? pill('warn', `${down} target lỗi`) : pill('ok', 'UP');
}

export function hostList(ctx) {
  return hostsWorkspace(ctx, null, 'detail');
}

export function hostTabList(ctx) {
  return hostsWorkspace(ctx, null, 'list');
}

export function hostManage(ctx) {
  return hostsWorkspace(ctx, null, 'manage');
}

export function hostDetail(ctx, name) {
  return hostsWorkspace(ctx, name, 'detail');
}

export function hostRegister() {
  const root = h('div', { class: 'page' });
  let fHost = 'host-03';
  let fIp = '192.168.109.51';
  let fPort = '9100';
  let fVm = 'vm3';
  let fZone = 'zone-a';
  let fRack = 'rack-04';
  let saving = false;

  const renderPage = () => {
    if (!hasPerm('target:manage')) {
      render(root,
        h('div', { class: 'page-head' },
          h('div', null, h('h2', null, 'Đăng ký host mới'), h('p', null, 'Thêm máy chủ vào danh sách giám sát & sinh cấu hình Prometheus/Topology.')),
          h('a', { class: 'btn', href: href('/may-chu') }, icon('left', 14), 'Quay lại Máy chủ')),
        cell('Thêm, sửa, xóa đối tượng giám sát', { iconName: 'alert' },
          h('div', { class: 'form-stack' },
            h('div', { class: 'callout crit' }, icon('alert', 16), h('span', null, 'Chức năng "Thêm, sửa, xóa đối tượng giám sát" chỉ dành cho Administrator (Viewer ❌).')),
            h('div', null, h('button', { type: 'button', class: 'btn teal', onclick: () => signOut() }, 'Đăng nhập Administrator')))));
      return;
    }

    const codeEl = h('div', { class: 'code-preview' });

    const yamlText = () =>
      `# 1) Thêm vào infra/prometheus/prometheus.yml\n`
      + `- targets: ['${(fIp || '192.168.109.51').trim()}:${(fPort || '9100').trim()}']\n`
      + `  labels:\n`
      + `    host: ${(fHost || 'host-03').trim()}\n`
      + `    service: node-exporter\n`
      + `    zone: ${(fZone || 'zone-a').trim()}\n`
      + `    rack: ${(fRack || 'rack-04').trim()}\n\n`
      + `# 2) Thêm vào infra/topology.yml\n`
      + `${(fHost || 'host-03').trim()}: {zone: ${(fZone || 'zone-a').trim()}, rack: ${(fRack || 'rack-04').trim()}, vm: ${(fVm || 'vm3').trim()}}`;

    const updateYaml = () => { codeEl.textContent = yamlText(); };
    updateYaml();

    const form = h('form', {
      class: 'form-stack',
      onsubmit: async (e) => {
        e.preventDefault();
        if (saving) return;
        const name = fHost.trim();
        const ip = fIp.trim();
        const portNum = Number(fPort.trim() || '9100');
        if (!name || !ip) {
          showToast('Vui lòng nhập đầy đủ Tên host và IP máy chủ.', 'warn');
          return;
        }
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
          showToast('Cổng Node Exporter phải từ 1 đến 65535.', 'warn');
          return;
        }
        saving = true;
        renderPage();
        try {
          await createHostApi({
            name,
            ip,
            port: portNum,
            vm: fVm.trim() || 'vm3',
            zone: fZone.trim() || 'zone-a',
            rack: fRack.trim() || 'rack-04',
          });
          await refreshTopologyNow();
          try { if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(yamlText()); } catch { /* noop */ }
          showToast(`Đã đăng ký host "${name}" thành công.`, 'ok');
          location.hash = '/may-chu/danh-sach';
          return;
        } catch (err) {
          showToast(err.message || 'Không đăng ký được host.', 'crit');
        }
        saving = false;
        renderPage();
      },
    },
    h('div', { class: 'board' },
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Tên host *'), h('input', { required: true, value: fHost, placeholder: 'host-03', oninput: (e) => { fHost = e.target.value; updateYaml(); } })),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'IP máy chủ *'), h('input', { required: true, value: fIp, placeholder: '192.168.109.51', oninput: (e) => { fIp = e.target.value; updateYaml(); } })),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Cổng Node Exporter'), h('input', { type: 'number', min: 1, max: 65535, value: fPort, placeholder: '9100', oninput: (e) => { fPort = e.target.value; updateYaml(); } })),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Nhóm / VM'), h('input', { value: fVm, placeholder: 'vm3', oninput: (e) => { fVm = e.target.value; updateYaml(); } })),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Zone'), h('input', { value: fZone, placeholder: 'zone-a', oninput: (e) => { fZone = e.target.value; updateYaml(); } })),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Rack'), h('input', { value: fRack, placeholder: 'rack-04', oninput: (e) => { fRack = e.target.value; updateYaml(); } })),
      h('div', { class: 'span-12 form-field' }, h('label', null, 'Cấu hình YAML (Prometheus & Topology)'), codeEl)),
    h('div', { class: 'form-actions' },
      h('a', { class: 'btn', href: href('/may-chu') }, 'Hủy'),
      h('button', { type: 'submit', class: 'btn teal', disabled: saving }, icon('plus', 14), saving ? 'Đang đăng ký...' : 'Đăng ký host')));

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Đăng ký host mới'), h('p', null, 'Lưu máy chủ mới vào hệ thống giám sát và sinh sẵn cấu hình YAML Prometheus & Topology.')),
        h('a', { class: 'btn', href: href('/may-chu') }, icon('left', 14), 'Quay lại Máy chủ')),
      cell('Thông tin máy chủ cần đăng ký', { iconName: 'plus' }, form));
  };

  renderPage();
  return root;
}

function hostsWorkspace(ctx, routeHost, initialTab) {
  const root = h('div', { class: 'page' });
  let tab = initialTab;
  let pickedHost = routeHost || null;
  let confirmTarget = null;
  let confirmText = '';
  let deletingHost = false;

  whenReady(ctx, () => {
    const headRight = h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } });
    const tabsWrap = h('div');
    const statusStripWrap = h('div');
    const kpiWrap = h('div');
    const chartsWrap = h('div');
    const bottomWrap = h('div');
    const modalRoot = h('div');
    document.body.append(modalRoot);
    ctx.cleanup(() => modalRoot.remove());

    let cached = { cpu: [], mem: [], disk: [], net: [], uptime: [], os: [], age: [], targets: [] };
    let lastWin = { start: 0, end: 1, step: 15 };
    let lastLiveSig = '';
    let lastAgeBucket = '';

    const getHosts = () => hostOrder(live.topology);
    const ensurePickedHost = (hosts) => {
      const realHosts = hosts.filter((n) => !live.topology.hosts[n]?.monitoring);
      if (!pickedHost || !live.topology.hosts[pickedHost]) pickedHost = realHosts[0] || hosts[0];
      return { hosts, realHosts };
    };
    const hostSignature = (hosts) => JSON.stringify([
      tab,
      pickedHost,
      hosts.map((n) => {
        const hs = live.hosts.get(n);
        return [n, Boolean(live.topology.hosts[n]?.custom), hs?.reachable ?? null, Boolean(hs?.incident), hs?.targets?.length ?? 0];
      }),
    ]);

    function renderConfirmModal() {
      if (!hasPerm('target:manage') || !confirmTarget) {
        render(modalRoot, null);
        return;
      }
      const targetName = confirmTarget;
      const closeConfirm = () => {
        if (deletingHost) return;
        confirmTarget = null;
        confirmText = '';
        renderConfirmModal();
      };
      const delBtn = h('button', {
        type: 'submit',
        class: 'btn danger',
        disabled: deletingHost || confirmText.trim() !== targetName,
      }, deletingHost ? 'Đang xóa...' : 'Xóa');

      const confirmInput = h('input', {
        required: true,
        autocomplete: 'off',
        value: confirmText,
        placeholder: targetName,
        oninput: (e) => {
          confirmText = e.target.value;
          delBtn.disabled = deletingHost || confirmText.trim() !== targetName;
        },
      });

      render(modalRoot, h('div', {
        class: 'confirm-backdrop',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': 'Xác nhận xóa host',
        onclick: (e) => { if (e.target === e.currentTarget) closeConfirm(); },
      },
      h('div', { class: 'confirm-modal' },
        h('div', { class: 'confirm-modal-head' },
          h('h3', null, icon('alert', 18), 'Xác nhận xóa máy chủ'),
          h('button', { type: 'button', class: 'login-close-btn', 'aria-label': 'Đóng', onclick: closeConfirm }, icon('cross', 15))),
        h('p', { style: { fontSize: '0.9rem', color: 'var(--ink)' } },
          'Bạn có chắc chắn muốn xóa máy chủ ',
          h('span', { class: 'confirm-rule-chip' }, targetName),
          ' không?'),
        h('form', {
          class: 'form-stack',
          onsubmit: async (e) => {
            e.preventDefault();
            if (deletingHost || confirmText.trim() !== targetName) return;
            deletingHost = true;
            delBtn.disabled = true;
            try {
              await deleteHostApi(targetName);
              confirmTarget = null;
              confirmText = '';
              showToast(`Đã xóa host "${targetName}" thành công.`, 'ok');
              await refreshTopologyNow();
              renderStatic();
            } catch (err) {
              showToast(err.message || 'Xóa host thất bại.', 'crit');
            }
            deletingHost = false;
            renderConfirmModal();
            renderDynamic();
          },
        },
        h('div', { class: 'form-field' },
          h('label', null, `Nhập chính xác "${targetName}" để xác nhận xóa *`),
          confirmInput),
        h('div', { class: 'form-actions' },
          h('button', { type: 'button', class: 'btn', onclick: closeConfirm }, 'Hủy'),
          delBtn)))));
      queueMicrotask(() => confirmInput.focus({ preventScroll: true }));
    }

    function renderStatic() {
      const { hosts } = ensurePickedHost(getHosts());
      render(tabsWrap, tabsBar([
        ['list', () => { tab = 'list'; renderStatic(); renderDynamic(); }, 'Danh sách host', hosts.length],
        ['detail', () => { tab = 'detail'; renderStatic(); renderDynamic(); }, 'Chi tiết host'],
        ['manage', () => { tab = 'manage'; renderStatic(); renderDynamic(); }, 'Quản lý & Nhóm'],
      ], tab));

      render(headRight,
        h('a', { class: 'btn teal', href: href('/may-chu/dang-ky') }, icon('plus', 15), 'Đăng ký host'));
    }

    function renderDynamic() {
      const { hosts, realHosts } = ensurePickedHost(getHosts());
      const info = live.topology.hosts[pickedHost];
      const hs = live.hosts.get(pickedHost);
      const osName = cached.os.find((r) => r.labels.host === pickedHost)?.labels.pretty_name || (info?.monitoring ? 'Monitoring Logic' : 'Ubuntu Linux');
      const ageSec = valueFor(cached.age, pickedHost);
      const upSec = valueFor(cached.uptime, pickedHost);

      if (tab === 'manage') {
        statusStripWrap.hidden = true;
        kpiWrap.hidden = true;
        chartsWrap.hidden = true;
        bottomWrap.hidden = false;
        render(statusStripWrap, null);
        render(kpiWrap, null);
        render(chartsWrap, null);
        renderManageTab(hosts, realHosts);
        return;
      }

      if (tab === 'list') {
        statusStripWrap.hidden = true;
        kpiWrap.hidden = true;
        chartsWrap.hidden = true;
        bottomWrap.hidden = false;
        render(statusStripWrap, null);
        render(kpiWrap, null);
        render(chartsWrap, null);
        renderHostTable(hosts);
        return;
      }

      statusStripWrap.hidden = false;
      kpiWrap.hidden = false;
      chartsWrap.hidden = false;
      bottomWrap.hidden = true;
      render(bottomWrap, null);

      // Tab Chi tiết host
      render(statusStripWrap, h('div', { class: 'host-strip' },
        h('div', { class: 'host-strip-left' },
          h('span', { class: 'host-strip-name' }, h('i', { class: 'swatch', style: { '--c': hostColor(pickedHost) } }), pickedHost),
          hostStatusPill(hs),
          h('span', { class: 'host-strip-sep' }, '|'),
          h('span', { class: 'muted' }, info?.custom && info?.ip ? `${info.ip}:${info.port || 9100}` : osName),
          h('span', { class: 'host-strip-sep' }, '|'),
          h('span', { class: 'muted' }, ageSec === null ? 'Chưa có số đo mới' : `Cập nhật ${ago(ageSec)}`),
          h('span', { class: 'host-strip-sep' }, '|'),
          h('span', { class: 'muted' }, `Uptime: ${upSec === null ? '–' : duration(upSec)}`)),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          hasPerm('target:manage') && info?.custom
            ? h('button', {
              type: 'button',
              class: 'btn danger-outline',
              onclick: () => { confirmTarget = pickedHost; confirmText = ''; renderConfirmModal(); },
            }, icon('cross', 14), 'Xóa host')
            : null,
          h('a', { class: 'btn', href: href('/so-do', { host: pickedHost }) }, icon('metric', 14), 'Xem mọi số đo'))));

      if (info?.monitoring) {
        const partner = sharesMachineWith(live.topology, pickedHost)[0];
        render(kpiWrap, h('div', { class: 'callout' }, icon('host', 16),
          h('span', null, `${pickedHost} là máy logic gom stack giám sát${partner ? `, chạy chung máy ảo với ${partner}` : ''}. Xem CPU, RAM, Disk trên ${partner || 'host-01'}.`)));
        render(chartsWrap, null);
      } else {
        const cpuPts = cached.cpu.find((s) => s.host === pickedHost)?.points || [];
        const memPts = cached.mem.find((s) => s.host === pickedHost)?.points || [];
        const diskTop = cached.disk.filter((s) => s.host === pickedHost).map((s) => ({ ...s, val: latest(s.points, lastWin) })).sort((a, b) => (b.val ?? -1) - (a.val ?? -1))[0];
        const netUp = cached.net.find((s) => s.host === pickedHost && s.side === 'up')?.points || [];

        const mini = (title, val, pts, ic, max = 100) => h('div', { class: 'mini-kpi' },
          h('div', { class: 'mini-kpi-top' }, h('span', { class: 'mini-kpi-title' }, icon(ic, 16), title)),
          h('div', { class: 'mini-kpi-main' },
            h('span', { class: 'mini-kpi-num' }, val),
            h('div', { class: 'mini-kpi-spark' }, spark({ ...lastWin, points: pts, color: hostColor(pickedHost), max, label: title }))));

        render(kpiWrap, h('div', { class: 'kpi-grid' },
          mini('CPU', text('percent', latest(cpuPts, lastWin)), cpuPts, 'metric'),
          mini('RAM', text('percent', latest(memPts, lastWin)), memPts, 'service'),
          mini('Disk (cao nhất)', text('percent', diskTop?.val ?? null), diskTop?.points || [], 'host'),
          mini('Network (nhận)', text('Bps', latest(netUp, lastWin)), netUp, 'topology', null)));

        render(chartsWrap, h('div', { class: 'board' },
          ['cpu', 'memory', 'disk', 'network'].map((id) => metricChart(ctx, chart(id), { span: 6, host: pickedHost, height: 185 }))));
      }

      lastLiveSig = hostSignature(hosts);
    }

    function renderHostTable(allHosts) {
      const canManage = hasPerm('target:manage');
      const dt = dataTable([
        { key: 'name', label: 'Host', cell: (r) => h('div', { class: 'row-actions' }, hostTag(r.name, false), r.info.custom ? h('span', { class: 'tag-badge teal' }, 'Tùy chỉnh') : null) },
        { key: 'group', label: 'Nhóm', cell: (r) => (r.info.monitoring ? 'Monitoring' : `Lab (${r.info.vm || 'vm'})`) },
        { key: 'rack', label: 'Rack / Zone', cell: (r) => (r.info.custom && r.info.ip ? `${r.info.rack} · ${r.info.zone} (${r.info.ip})` : `${r.info.rack} · ${r.info.zone}`) },
        { key: 'status', label: 'Trạng thái', cell: (r) => hostStatusPill(r.hs) },
        { key: 'updated', label: 'Cập nhật', cell: (r) => (r.age === null ? '–' : r.age <= STALE_SECONDS ? ago(r.age) : `Cũ (${ago(r.age)})`) },
        {
          key: 'act',
          label: 'Hành động',
          cell: (r) => h('div', { class: 'row-actions' },
            h('button', { type: 'button', class: 'btn', onclick: () => { pickedHost = r.name; tab = 'detail'; renderStatic(); renderDynamic(); scrollTo(0, 0); } }, 'Xem chi tiết'),
            canManage && r.info.custom
              ? h('button', {
                type: 'button',
                class: 'btn danger-outline',
                onclick: () => { confirmTarget = r.name; confirmText = ''; renderConfirmModal(); },
              }, 'Xóa')
              : null),
        },
      ], {
        rowKey: (r) => r.name,
        rowClass: (r) => (r.name === pickedHost ? 'is-selected' : null),
        onRowClick: (r) => { pickedHost = r.name; tab = 'detail'; renderStatic(); renderDynamic(); },
      });
      dt.update(allHosts.map((name) => ({ name, info: live.topology.hosts[name], hs: live.hosts.get(name), age: valueFor(cached.age, name) })));

      render(bottomWrap, cell(`Danh sách host (${allHosts.length})`, {
        span: 12,
        action: h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, pill('ok', 'UP'), pill('crit', 'DOWN'), pill('neutral', 'No Data'), pill('warn', 'Stale')),
      }, dt.el));
      lastLiveSig = hostSignature(allHosts);
    }

    function renderManageTab(hosts, realHosts) {
      if (!hasPerm('target:manage')) {
        render(bottomWrap, cell('Thêm, sửa, xóa đối tượng giám sát', { span: 12, iconName: 'alert' },
          h('div', { class: 'form-stack' },
            h('div', { class: 'callout crit' }, icon('alert', 16), h('span', null, 'Chức năng "Thêm, sửa, xóa đối tượng giám sát" chỉ dành cho Administrator (Viewer ❌).')),
            h('div', null, h('button', { type: 'button', class: 'btn teal', onclick: () => signOut() }, 'Đăng nhập Administrator')))));
        return;
      }

      const cols = [
        { key: 'host', label: 'Tên host', cell: (r) => h('div', { class: 'row-actions' }, hostTag(r.name, false), r.info.custom ? h('span', { class: 'tag-badge teal' }, 'Tùy chỉnh') : null) },
        { key: 'zone', label: 'Zone / Rack', cell: (r) => (r.info.custom && r.info.ip ? `${r.info.zone} · ${r.info.rack} (${r.info.ip}:${r.info.port || 9100})` : `${r.info.zone} · ${r.info.rack}`) },
        { key: 'vm', label: 'Nhóm', cell: (r) => h('span', { class: 'tag-badge' }, r.info.monitoring ? 'Monitoring' : (r.info.vm || 'VM')) },
        { key: 'scrape', label: 'Trạng thái', cell: (r) => hostStatusPill(r.hs) },
        {
          key: 'act',
          label: 'Thao tác',
          cell: (r) => (r.info.custom
            ? h('button', {
              type: 'button',
              class: 'btn danger-outline',
              onclick: () => { confirmTarget = r.name; confirmText = ''; renderConfirmModal(); },
            }, 'Xóa')
            : h('span', { class: 'muted small' }, 'Mặc định')),
        },
      ];
      const dt = dataTable(cols, { rowKey: (r) => r.name });
      dt.update(hosts.map((name) => ({ name, info: live.topology.hosts[name], hs: live.hosts.get(name) })));

      const groupTable = dataTable([
        { key: 'g', label: 'Nhóm', cell: (r) => h('span', { class: `tag-badge ${r.tone}` }, r.name) },
        { key: 'desc', label: 'Mô tả', cell: (r) => r.desc },
        { key: 'count', label: 'Số máy chủ', num: true, cell: (r) => String(r.count) },
      ], { rowKey: (r) => r.name });
      groupTable.update([
        { name: 'Lab N4.7', tone: 'teal', desc: 'Nhóm máy chủ được cấp phép giám sát trong Lab N4.7.', count: realHosts.length },
        { name: 'Monitoring', tone: '', desc: 'Nhóm chạy Prometheus, Alertmanager, Grafana, Backend.', count: hosts.length - realHosts.length },
      ]);

      render(bottomWrap, h('div', { class: 'board' },
        cell('Quản lý danh sách máy chủ', { span: 12 }, dt.el),
        cell('Danh sách nhóm', { span: 12 }, groupTable.el)));
      lastLiveSig = hostSignature(hosts);
    }

    const loader = h('div');
    liveBlock(ctx, loader, {
      async load(win, signal) {
        const scope = { host: '' };
        const [cpu, mem, disk, net, uptime, os, age] = await Promise.all([
          ...['cpu', 'memory', 'disk', 'network'].map((id) => loadChart(chart(id), scope, win, signal)),
          query(NOW.uptime, { signal }).catch(() => []),
          query(NOW.osInfo, { signal }).catch(() => []),
          query(NOW.sampleAge, { signal }).catch(() => []),
        ]);
        return { cpu: cpu.series, mem: mem.series, disk: disk.series, net: net.series, uptime, os, age, win };
      },
      draw(data, win) {
        cached = data;
        lastWin = win;
        if (confirmTarget || deletingHost || tab === 'manage') return;
        const hosts = getHosts();
        const ageBucket = JSON.stringify(hosts.map((n) => {
          const a = valueFor(data.age, n);
          return a === null ? null : a > STALE_SECONDS ? 'stale' : 'fresh';
        }));
        if (tab === 'list' && hostSignature(hosts) === lastLiveSig && ageBucket === lastAgeBucket) return;
        lastAgeBucket = ageBucket;
        renderDynamic();
      },
    });

    renderStatic();
    renderDynamic();
    renderConfirmModal();
    ctx.onLive(() => {
      if (confirmTarget || deletingHost) return;
      const hosts = getHosts();
      if (hostSignature(hosts) === lastLiveSig) return;
      renderStatic();
      renderDynamic();
    });
    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Giám sát máy chủ'), h('p', null, 'Theo dõi tài nguyên phần cứng, trạng thái scrape và thông tin chi tiết từng máy.')),
        headRight),
      tabsWrap,
      statusStripWrap,
      kpiWrap,
      chartsWrap,
      bottomWrap,
      loader);
  });
  return root;
}
