// Cảnh báo (Ảnh 11): 4 thẻ KPI, tabs Đang hoạt động | Lịch sử | Luật cảnh báo, bảng bên trái + chi tiết cảnh báo & timeline bên phải + Tổng quan cấu hình luật.

import { ackAlertApi, createAlertRuleApi, deleteAlertRuleApi, health, listAlertRulesApi, updateAlertRuleApi } from '../api.js';
import { authState, hasPerm, signOut } from '../auth.js';
import { splitThreshold } from '../catalog.js';
import { meter } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h, render } from '../dom.js';
import { ago, clock, dateTime, duration, integer, parseTime, preciseSeconds, text, tick } from '../format.js';
import { icon } from '../icons.js';
import { live, refreshRulesNow } from '../live.js';
import { alertTitle } from '../model.js';
import { href, state } from '../state.js';
import { saveFile } from '../ui/files.js';
import { plain } from '../ui/palette.js';
import { cell, dataTable, empty, externalLink, hostTag, kpiCard, phrase, pill, tabsBar } from '../ui/parts.js';
import { showToast } from '../ui/toast.js';

const TABS = [[undefined, '/canh-bao', 'Đang hoạt động'], ['lich-su', '/canh-bao/lich-su', 'Lịch sử'], ['luat', '/canh-bao/luat', 'Luật cảnh báo']];
const SEVERITY = { critical: 'Critical', warning: 'Warning', none: 'Tín hiệu sống' };
const PERCENT_RULES = new Set(['HostHighCpu', 'HostHighMemory', 'HostDiskAlmostFull']);

export const RULE_WORDS = {
  HostHighCpu: (r) => `CPU > ${r.limit}% liên tục ${r.wait}`,
  HostHighMemory: (r) => `RAM > ${r.limit}% liên tục ${r.wait}`,
  HostDiskAlmostFull: (r) => `Disk > ${r.limit}% liên tục ${r.wait}`,
  ExporterDown: (r) => `Không có phản hồi từ exporter (${r.wait})`,
  EndpointDown: (r) => `Probe HTTP/TCP thất bại (${r.wait})`,
  Watchdog: () => 'Luôn kích hoạt (heartbeat tới VM2)',
  PrometheusTargetMissing: (r) => `Nhóm target biến mất (${r.wait})`,
  PrometheusNotificationErrors: (r) => `Lỗi gửi cảnh báo sang Alertmanager (${r.wait})`,
  AlertmanagerNotificationsFailed: () => 'Alertmanager gửi thông báo thất bại',
  StackConfigReloadFailed: (r) => `Không nạp lại được cấu hình (${r.wait})`,
};

const inScope = (labels) => !state.host || labels.host === state.host;
const allRules = () => {
  const groups = [...live.rules].sort(
    (a, b) => Number(String(b.file || '').endsWith('custom_alerts.yml')) - Number(String(a.file || '').endsWith('custom_alerts.yml')),
  );
  return groups.flatMap((g) => g.rules.map((r) => ({ ...r, group: g.name })));
};

const GROUP_METRICS = {
  host: [
    { id: 'cpu', label: 'CPU máy chủ (%)', unit: '%', def: '75', op: '>', step: 1, min: 0, max: 100, expr: '100 - (avg by (env, zone, rack, host, service, tier) (rate(node_cpu_seconds_total{mode="idle"}[1m])) * 100)' },
    { id: 'memory', label: 'RAM máy chủ (%)', unit: '%', def: '85', op: '>', step: 1, min: 0, max: 100, expr: '(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100' },
    { id: 'disk', label: 'Disk máy chủ (%)', unit: '%', def: '85', op: '>', step: 1, min: 0, max: 100, expr: '(1 - node_filesystem_avail_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"} / node_filesystem_size_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"}) * 100' },
    { id: 'host_down', label: 'Mất kết nối Exporter (up == 0)', fixed: true, expr: 'up == 0' },
    { id: 'custom', label: 'Biểu thức PromQL tùy chỉnh', custom: true },
  ],
  service: [
    { id: 'probe_latency', label: 'Độ trễ phản hồi dịch vụ (giây)', unit: 'giây', def: '1', op: '>', step: 0.1, min: 0, expr: 'max by (env, zone, rack, host, service, tier) (probe_duration_seconds)' },
    { id: 'http_status', label: 'Mã lỗi HTTP (>= 500)', unit: 'HTTP', def: '500', op: '>=', step: 1, min: 100, max: 599, expr: 'max by (env, zone, rack, host, service, tier) (probe_http_status_code)' },
    { id: 'container_cpu', label: 'CPU theo Container (%)', unit: '%', def: '80', op: '>', step: 1, min: 0, max: 400, expr: '100 * sum by (host, name) (rate(container_cpu_usage_seconds_total{name!=""}[1m]))' },
    { id: 'container_ram', label: 'RAM theo Container (MB)', unit: 'MB', def: '512', op: '>', step: 1, min: 1, expr: 'sum by (host, name) (container_memory_working_set_bytes{name!=""}) / 1048576' },
    { id: 'probe_down', label: 'Dịch vụ ngừng phản hồi (probe_success == 0)', fixed: true, expr: 'probe_success == 0' },
    { id: 'custom', label: 'Biểu thức PromQL tùy chỉnh', custom: true },
  ],
  stack: [
    { id: 'scrape_duration', label: 'Thời gian scrape target (giây)', unit: 'giây', def: '5', op: '>', step: 0.5, min: 0, expr: 'max by (host, job, service) (scrape_duration_seconds)' },
    { id: 'notify_failed', label: 'Lỗi gửi thông báo Alertmanager (5 phút)', unit: 'lần', def: '0', op: '>', step: 1, min: 0, expr: 'sum by (integration) (increase(alertmanager_notifications_failed_total[5m]))' },
    { id: 'target_down', label: 'Target IMS mất kết nối (up == 0)', fixed: true, expr: 'up == 0' },
    { id: 'custom', label: 'Biểu thức PromQL tùy chỉnh', custom: true },
  ],
};

const findPresetMeta = (group, id) => (GROUP_METRICS[group] || GROUP_METRICS.host).find((m) => m.id === id) || GROUP_METRICS[group][0];
const buildPresetExpr = (group, id, op, threshold) => {
  const m = findPresetMeta(group, id);
  if (m.custom) return '';
  if (m.fixed) return m.expr;
  return `${m.expr} ${op} ${threshold === '' ? '0' : threshold}`;
};

const ruleSummaryText = (r) =>
  RULE_WORDS[r.name]?.({ limit: integer(splitThreshold(r.query)?.threshold), wait: duration(r.duration) })
  || r.annotations?.description
  || r.annotations?.summary
  || '–';

export default function alerts(ctx, tab, editNameParam = '') {
  const root = h('div', { class: 'page' });
  let selectedFp = null;
  let sevFilter = 'all';
  let searchWords = '';

  let yamlRules = null;
  let loadingYaml = false;
  let confirmTarget = null;
  let confirmText = '';

  // Add-rule form state
  let newName = '';
  let newGroup = 'host';
  let newPreset = 'cpu';
  let newOp = '>';
  let newThreshold = '75';
  let newExpr = buildPresetExpr('host', 'cpu', '>', '75');
  let newExprCustom = false;
  let newFor = '2m';
  let newSeverity = 'warning';
  let newSummary = '';
  let newDesc = '';
  let savingRule = false;

  // Edit-rule form state
  let loadedEditName = '';
  let editTarget = null;
  let editThreshold = '';
  let editExpr = '';
  let editExprCustom = false;
  let editFor = '';
  let editSeverity = 'warning';
  let editSummary = '';
  let editDesc = '';

  const isRuleFormPage = tab === 'luat/them' || tab === 'luat/sua';

  function hydrateEditTarget(r) {
    editTarget = r;
    loadedEditName = r.name;
    editThreshold = r.threshold !== null && r.threshold !== undefined ? String(r.threshold) : '';
    editExpr = r.expr || r.query?.trim() || '';
    editExprCustom = false;
    editFor = r.for_duration || '';
    editSeverity = r.severity || r.labels?.severity || 'warning';
    editSummary = r.summary || r.annotations?.summary || '';
    editDesc = r.description || r.annotations?.description || '';
  }

  async function ensureYamlRules(force = false) {
    if (loadingYaml && !force) return;
    if (yamlRules !== null && !force) return;
    loadingYaml = true;
    try {
      yamlRules = await listAlertRulesApi();
    } catch (e) {
      showToast(e.message || 'Không tải được danh sách luật từ backend.', 'crit');
    }
    loadingYaml = false;
    if (tab === 'luat' || tab === 'luat/sua') renderPage();
  }

  const kpiWrap = h('div');
  const tabsWrap = h('div');
  const bodyWrap = h('div');

  function renderPage() {
    const activeRows = live.alerts.filter((a) => a.labels.alertname !== 'Watchdog' && inScope(a.labels));
    const firingRows = activeRows.filter((a) => a.state === 'firing');
    const warnCount = firingRows.filter((a) => a.labels.severity === 'warning').length;
    const critCount = firingRows.filter((a) => a.labels.severity === 'critical').length;
    const pendingCount = activeRows.filter((a) => a.state === 'pending').length;

    render(kpiWrap, h('div', { class: 'kpi-grid' },
      kpiCard({ title: 'Đang kích hoạt', sub: 'Chưa phục hồi', value: integer(firingRows.length), iconName: 'alert', tone: firingRows.length ? 'crit' : 'ok' }),
      kpiCard({ title: 'Warning', sub: 'Mức cảnh báo', value: integer(warnCount), iconName: 'incident', tone: warnCount ? 'warn' : 'neutral' }),
      kpiCard({ title: 'Critical', sub: 'Mức nghiêm trọng', value: integer(critCount), iconName: 'incident', tone: critCount ? 'crit' : 'neutral' }),
      kpiCard({ title: 'Chờ xác nhận', sub: 'Trạng thái pending', value: integer(pendingCount), iconName: 'clock', tone: pendingCount ? 'warn' : 'ok' })));

    const activeTab = tab?.startsWith('luat') ? 'luat' : tab;
    render(tabsWrap, tabsBar(TABS.map(([id, p, label]) => [id, href(p), label, id === undefined ? firingRows.length : null]), activeTab));

    if (tab === 'lich-su') renderHistory();
    else if (tab === 'luat/them') renderAddRulePage();
    else if (tab === 'luat/sua') renderEditRulePage();
    else if (tab === 'luat') renderRulesOnly();
    else renderActive(activeRows);
  }

  function renderActive(rows) {
    const incidentOf = new Map();
    for (const i of live.incidents || []) if (i.state === 'open') for (const a of i.alerts) incidentOf.set(a.fingerprint, i.incident_id);
    const rules = new Map(allRules().map((r) => [r.name, r]));

    const visible = rows.filter((a) => sevFilter === 'all' || a.labels.severity === sevFilter || (sevFilter === 'pending' && a.state === 'pending'));
    if (!selectedFp || !visible.some((a) => a.fingerprint === selectedFp)) {
      selectedFp = visible[0]?.fingerprint || null;
    }

    const sevSel = h('select', { 'aria-label': 'Mức độ', onchange: (e) => { sevFilter = e.target.value; renderPage(); } },
      h('option', { value: 'all', selected: sevFilter === 'all' }, 'Tất cả mức độ'),
      h('option', { value: 'critical', selected: sevFilter === 'critical' }, 'Critical'),
      h('option', { value: 'warning', selected: sevFilter === 'warning' }, 'Warning'),
      h('option', { value: 'pending', selected: sevFilter === 'pending' }, 'Pending'));

    const table = dataTable([
      { key: 'name', label: 'Tên cảnh báo', sort: (r) => r.labels.alertname, cell: (r) => h('strong', null, r.labels.alertname) },
      { key: 'target', label: 'Đối tượng', sort: (r) => r.labels.service || r.labels.host || '', cell: (r) => r.labels.service || r.labels.host || r.labels.instance || '–' },
      { key: 'sev', label: 'Mức độ', sort: (r) => r.labels.severity, cell: (r) => pill(r.labels.severity === 'critical' ? 'crit' : 'warn', SEVERITY[r.labels.severity] || r.labels.severity) },
      { key: 'state', label: 'Trạng thái', sort: (r) => r.state, cell: (r) => pill(r.state === 'firing' ? 'crit' : 'warn', r.state === 'firing' ? 'Firing' : 'Pending') },
    ], {
      sortKey: 'since',
      rowKey: (r) => r.fingerprint,
      rowClass: (r) => (r.fingerprint === selectedFp ? 'is-selected' : null),
      onRowClick: (r) => { selectedFp = r.fingerprint; renderPage(); },
      emptyState: empty(health.prometheus.ok === false ? 'Prometheus không trả lời' : 'Không có cảnh báo đang hoạt động',
        'Tất cả luật hiện ở trạng thái bình thường (Watchdog không tính là lỗi).',
        h('a', { class: 'btn', href: href('/canh-bao/luat') }, 'Xem các luật')),
    });
    table.update(visible);

    // Rules summary table below
    const rulesSummary = dataTable([
      { key: 'name', label: 'Tên luật', cell: (r) => h('strong', null, r.name) },
      { key: 'cond', label: 'Điều kiện', cell: ruleSummaryText },
      { key: 'wait', label: 'Thời gian duy trì', cell: (r) => (r.duration ? duration(r.duration) : 'Không chờ') },
      { key: 'sev', label: 'Mức độ', cell: (r) => pill(r.labels?.severity === 'critical' ? 'crit' : r.labels?.severity === 'warning' ? 'warn' : 'neutral', SEVERITY[r.labels?.severity] || 'Info') },
    ], { rowKey: (r) => r.name });
    const promByName = new Map(allRules().map((r) => [r.name, r]));
    const orderedSummary = yamlRules
      ? yamlRules.map((yr) => promByName.get(yr.name) || { name: yr.name, query: yr.expr, duration: null, labels: { severity: yr.severity }, annotations: { summary: yr.summary, description: yr.description } })
      : allRules();
    rulesSummary.update(orderedSummary.slice(0, 8));
    if (yamlRules === null) ensureYamlRules();

    const selected = visible.find((a) => a.fingerprint === selectedFp);
    const incId = selected ? incidentOf.get(selected.fingerprint) : null;
    const rule = selected ? rules.get(selected.labels.alertname) : null;
    const dbRow = selected ? (live.history || []).find((hRow) => hRow.fingerprint === selected.fingerprint && hRow.status === 'firing') : null;
    const canAck = hasPerm('alert:ack');

    const rightPanel = cell(selected ? selected.labels.alertname : 'Chi tiết cảnh báo', {
      span: 4,
      iconName: 'alert',
      action: selected ? pill(selected.labels.severity === 'critical' ? 'crit' : 'warn', SEVERITY[selected.labels.severity] || 'Alert') : null,
    }, selected ? h('div', { class: 'form-stack' },
      h('dl', { class: 'kv-list' },
        h('div', { class: 'kv-row' }, h('dt', null, 'Máy chủ / Endpoint'), h('dd', null, selected.labels.service || selected.labels.host || selected.labels.instance || '–')),
        h('div', { class: 'kv-row' }, h('dt', null, 'Mô tả'), h('dd', null, alertTitle(selected.labels))),
        selected.value !== null ? h('div', { class: 'kv-row' }, h('dt', null, 'Giá trị hiện tại'), h('dd', null, PERCENT_RULES.has(selected.labels.alertname) ? text('percent', selected.value) : String(selected.value))) : null,
        h('div', { class: 'kv-row' }, h('dt', null, 'Kích hoạt lúc'), h('dd', null, dateTime(selected.firedAt || selected.since, state.utc))),
        dbRow?.acked_by ? h('div', { class: 'kv-row' }, h('dt', null, 'Đã xác nhận (Ack)'), h('dd', null, pill('ok', `${dbRow.acked_by}`))) : null,
        h('div', { class: 'kv-row' }, h('dt', null, 'Trạng thái'), h('dd', null, pill(selected.state === 'firing' ? 'crit' : 'warn', selected.state === 'firing' ? 'Firing' : 'Pending')))),
      h('p', { class: 'note' }, selected.annotations?.description || selected.annotations?.summary || ''),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        dbRow && canAck && !dbRow.acked_by ? h('button', {
          type: 'button',
          class: 'btn teal',
          onclick: async () => {
            try {
              await ackAlertApi(dbRow.id, `Ack bởi ${authState.user?.username}`);
              dbRow.acked_by = authState.user?.username;
              showToast('Đã xác nhận cảnh báo (Ack) thành công.', 'ok');
              renderPage();
            } catch (e) {
              showToast(e.message || 'Không xác nhận được cảnh báo.', 'crit');
            }
          },
        }, icon('check', 14), 'Xác nhận cảnh báo (Ack)') : dbRow && !canAck ? h('button', {
          type: 'button',
          class: 'btn',
          onclick: () => signOut(),
        }, 'Ack (Chỉ Administrator)') : null,
        incId ? h('a', { class: 'btn', href: href(`/su-co/${incId}`) }, `Mở sự cố #${incId}`) : null,
        selected.annotations?.runbook_url ? externalLink(selected.annotations.runbook_url, 'Xem Runbook') : null),
      h('strong', { class: 'small', style: { marginTop: '6px' } }, 'Dòng thời gian'),
      h('div', { class: 'v-timeline' },
        h('div', { class: 'v-tl-item' }, h('span', { class: 'v-tl-dot crit' }), h('div', null, h('strong', { class: 'small' }, 'Cảnh báo kích hoạt (Firing)'), h('div', { class: 'muted small' }, dateTime(selected.firedAt || selected.since, state.utc)))),
        rule?.duration ? h('div', { class: 'v-tl-item' }, h('span', { class: 'v-tl-dot warn' }), h('div', null, h('strong', { class: 'small' }, 'Vượt thời gian duy trì'), h('div', { class: 'muted small' }, `Ngưỡng chờ ${duration(rule.duration)}`))) : null,
        h('div', { class: 'v-tl-item' }, h('span', { class: 'v-tl-dot ok' }), h('div', null, h('strong', { class: 'small' }, 'Giám sát trước đó'), h('div', { class: 'muted small' }, 'Trạng thái bình thường')))))
      : h('p', { class: 'note' }, 'Chọn một cảnh báo ở bảng bên trái để xem chi tiết & dòng thời gian.'));

    render(bodyWrap, h('div', { class: 'split-grid' },
      h('div', { class: 'side-panel' },
        h('div', { class: 'filter-bar' },
          h('div', { class: 'filter-field' }, h('label', null, 'Mức độ:'), sevSel),
          h('span', { class: 'note', style: { marginLeft: 'auto' } }, 'Bấm vào một dòng để xem chi tiết bên phải.')),
        cell('Danh sách cảnh báo đang hoạt động', {}, table.el),
        cell('Tổng quan cấu hình luật cảnh báo', {
          action: h('a', { class: 'more-link', href: href('/canh-bao/luat') }, hasPerm('alert:threshold_config') ? 'Chỉnh ngưỡng & Thêm luật' : 'Xem chi tiết PromQL'),
        }, rulesSummary.el)),
      rightPanel));
  }

  function renderHistory() {
    if (!live.history) {
      render(bodyWrap, cell('Lịch sử cảnh báo', {}, empty('Chưa đọc được lịch sử từ backend', 'Kiểm tra backend container.')));
      return;
    }
    const incidentOf = new Map((live.incidents || []).flatMap((i) => i.alert_ids.map((id) => [id, i.incident_id])));
    const wanted = plain(searchWords).split(/\s+/).filter(Boolean);
    const rows = live.history.filter((r) => inScope(r)).map((r) => {
      const [start, notify, end] = [parseTime(r.starts_at), parseTime(r.t_notify), parseTime(r.ends_at) ?? parseTime(r.t_resolved)];
      return {
        ...r,
        start,
        title: alertTitle(r.labels),
        incident: incidentOf.get(r.id) ?? null,
        seconds: ((r.status === 'firing' ? Date.now() : end) - start) / 1000,
        sent: notify ? (notify - start) / 1000 : null,
      };
    }).filter((r) => wanted.every((w) => plain(`${r.title} ${r.alertname} ${r.host} ${r.service}`).includes(w)));

    const table = dataTable([
      { key: 'at', label: 'Kích hoạt lúc', sort: (r) => r.start, cell: (r) => dateTime(r.start, state.utc) },
      { key: 'title', label: 'Cảnh báo', sort: (r) => r.title, cell: (r) => phrase(r.title) },
      { key: 'host', label: 'Máy', cell: (r) => (live.topology?.hosts[r.host] ? hostTag(r.host) : r.host || '–') },
      { key: 'sev', label: 'Mức', cell: (r) => pill(r.severity === 'critical' ? 'crit' : 'warn', SEVERITY[r.severity] || r.severity) },
      { key: 'st', label: 'Trạng thái', cell: (r) => pill(r.status === 'firing' ? 'crit' : 'ok', r.status === 'firing' ? 'Firing' : 'Đã hết') },
      { key: 'len', label: 'Kéo dài', num: true, cell: (r) => duration(r.seconds) },
      { key: 'inc', label: 'Sự cố', num: true, cell: (r) => (r.incident ? h('a', { href: href(`/su-co/${r.incident}`) }, `#${r.incident}`) : '–') },
    ], { sortKey: 'at', rowKey: (r) => r.id });
    table.update(rows);

    const search = h('input', { type: 'search', value: searchWords, placeholder: 'Lọc theo tên cảnh báo, máy, dịch vụ', oninput: (e) => { searchWords = e.target.value; renderHistory(); } });
    render(bodyWrap, cell(`Các đợt cảnh báo đã lưu (${rows.length})`, {},
      h('div', { class: 'toolbar' }, search,
        h('button', {
          type: 'button', class: 'btn',
          onclick: () => saveFile('ims-lich-su-canh-bao.csv', rows.map((r) => `${r.id},${r.alertname},${r.host},${r.severity},${r.status}`).join('\n'), 'text/csv'),
        }, icon('download', 15), 'Tải CSV')),
      table.el));
  }

  function renderRulesOnly() {
    ensureYamlRules();
    const canConfig = hasPerm('alert:threshold_config');
    const promMap = new Map(allRules().map((r) => [r.name, r]));
    const rows = (yamlRules || allRules().map((r) => {
      const parsed = splitThreshold(r.query);
      return {
        name: r.name,
        group: r.group,
        source_file: 'alerts.yml',
        editable: r.name !== 'Watchdog',
        deletable: false,
        expr: r.query?.trim() || '',
        threshold: parsed ? parsed.threshold : null,
        op: parsed ? '>' : null,
        for_duration: r.duration ? `${r.duration}s` : null,
        severity: r.labels?.severity || 'warning',
        summary: r.annotations?.summary || '',
        description: r.annotations?.description || '',
      };
    })).map((r) => {
      const liveRule = promMap.get(r.name);
      return {
        ...r,
        query: liveRule?.query || r.expr,
        duration: liveRule?.duration ?? null,
        state: liveRule?.state || 'inactive',
      };
    });

    const cols = [
      { key: 'name', label: 'Tên luật', cell: (r) => h('div', { class: 'row-actions' }, h('strong', null, r.name), r.source_file === 'custom_alerts.yml' ? h('span', { class: 'tag-badge teal' }, 'Tùy chỉnh') : null) },
      { key: 'grp', label: 'Nhóm', cell: (r) => h('span', { class: 'tag-badge' }, r.group) },
      { key: 'cond', label: 'Mô tả điều kiện', cell: (r) => RULE_WORDS[r.name]?.({ limit: r.threshold ?? integer(splitThreshold(r.query)?.threshold), wait: r.for_duration || duration(r.duration) }) || r.description || r.summary || '–' },
      { key: 'wait', label: 'Duy trì', cell: (r) => r.for_duration || (r.duration ? duration(r.duration) : 'Không chờ') },
      { key: 'sev', label: 'Mức độ', cell: (r) => pill(r.severity === 'critical' ? 'crit' : r.severity === 'warning' ? 'warn' : 'neutral', SEVERITY[r.severity] || 'Info') },
      { key: 'st', label: 'Trạng thái', cell: (r) => pill(r.state === 'firing' && r.name !== 'Watchdog' ? 'crit' : r.state === 'pending' ? 'warn' : 'ok', r.name === 'Watchdog' ? 'Heartbeat' : r.state === 'firing' ? 'Firing' : 'OK') },
      { key: 'expr', label: 'PromQL', cell: (r) => h('code', { class: 'small' }, (r.expr || r.query || '').trim()) },
    ];
    if (canConfig) {
      cols.push({
        key: 'act',
        label: 'Thao tác',
        cell: (r) => {
          if (!r.editable) return h('span', { class: 'muted small' }, 'Mặc định');
          return h('div', { class: 'row-actions' },
            h('a', { class: 'btn teal', href: href(`/canh-bao/luat/sua/${encodeURIComponent(r.name)}`) }, 'Sửa ngưỡng'),
            h('button', {
              type: 'button',
              class: 'btn danger-outline',
              onclick: () => {
                confirmTarget = r;
                confirmText = '';
                renderPage();
              },
            }, 'Xóa'));
        },
      });
    }

    const dt = dataTable(cols, { rowKey: (r) => r.name });
    dt.update(rows);

    let confirmModal = null;
    if (canConfig && confirmTarget) {
      const targetRule = confirmTarget;
      const closeConfirm = () => {
        if (savingRule) return;
        confirmTarget = null;
        confirmText = '';
        renderPage();
      };
      const delBtn = h('button', {
        type: 'submit',
        class: 'btn danger',
        disabled: savingRule || confirmText.trim() !== targetRule.name,
      }, savingRule ? 'Đang xóa...' : 'Xóa');

      const confirmInput = h('input', {
        required: true,
        autocomplete: 'off',
        value: confirmText,
        placeholder: targetRule.name,
        oninput: (e) => {
          confirmText = e.target.value;
          delBtn.disabled = savingRule || confirmText.trim() !== targetRule.name;
        },
      });

      confirmModal = h('div', {
        class: 'confirm-backdrop',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': 'Xác nhận xóa luật cảnh báo',
        onclick: (e) => { if (e.target === e.currentTarget) closeConfirm(); },
      },
      h('div', { class: 'confirm-modal' },
        h('div', { class: 'confirm-modal-head' },
          h('h3', null, icon('alert', 18), 'Xác nhận xóa luật cảnh báo'),
          h('button', { type: 'button', class: 'login-close-btn', 'aria-label': 'Đóng', onclick: closeConfirm }, icon('cross', 15))),
        h('p', { style: { fontSize: '0.9rem', color: 'var(--ink)' } },
          'Bạn có chắc chắn muốn xóa luật cảnh báo ',
          h('span', { class: 'confirm-rule-chip' }, targetRule.name),
          ' không?'),
        h('form', {
          class: 'form-stack',
          onsubmit: async (e) => {
            e.preventDefault();
            if (savingRule || confirmText.trim() !== targetRule.name) return;
            savingRule = true;
            delBtn.disabled = true;
            try {
              const res = await deleteAlertRuleApi(targetRule.name);
              confirmTarget = null;
              confirmText = '';
              showToast(`Đã xóa luật "${targetRule.name}" thành công${res.reloaded ? ' và nạp lại Prometheus.' : '.'}`, 'ok');
              await refreshRulesNow();
              await ensureYamlRules(true);
            } catch (err) {
              showToast(err.message || 'Xóa luật cảnh báo thất bại.', 'crit');
            }
            savingRule = false;
            renderPage();
          },
        },
        h('div', { class: 'form-field' },
          h('label', null, `Nhập chính xác "${targetRule.name}" để xác nhận xóa *`),
          confirmInput),
        h('div', { class: 'form-actions' },
          h('button', { type: 'button', class: 'btn', onclick: closeConfirm }, 'Hủy'),
          delBtn))));
    }

    render(bodyWrap, h('div', { class: 'form-stack' },
      !canConfig ? h('div', { class: 'callout' }, icon('user', 16), h('span', null, 'Chế độ chỉ đọc (Viewer). Chỉ Administrator mới được chỉnh ngưỡng hoặc thêm/xóa luật cảnh báo.')) : null,
      cell(`Toàn bộ luật cảnh báo (${rows.length})`, {
        note: 'Lưu trong infra/prometheus/rules/ và tự động nạp nóng Prometheus.',
        action: canConfig ? h('a', { class: 'btn teal', href: href('/canh-bao/luat/them') }, icon('plus', 14), 'Thêm luật cảnh báo') : null,
      }, dt.el),
      confirmModal));
  }

  function renderAddRulePage() {
    if (!hasPerm('alert:threshold_config')) {
      render(bodyWrap, cell('Không có quyền truy cập', {
        iconName: 'alert',
        action: h('a', { class: 'btn', href: href('/canh-bao/luat') }, icon('left', 14), 'Quay lại Luật cảnh báo'),
      }, h('p', { class: 'note' }, 'Chỉ Administrator mới được thêm luật cảnh báo mới.')));
      return;
    }

    const presetList = GROUP_METRICS[newGroup] || GROUP_METRICS.host;
    const activeMeta = findPresetMeta(newGroup, newPreset);
    const addExprInput = h('input', {
      required: true,
      value: newExpr,
      placeholder: 'up == 0',
      oninput: (e) => { newExpr = e.target.value; newExprCustom = true; },
    });

    const resetAddDefaults = (group) => {
      newGroup = group;
      const first = (GROUP_METRICS[group] || GROUP_METRICS.host)[0];
      newPreset = first.id;
      newOp = first.op || '>';
      newThreshold = first.def ?? '';
      newExprCustom = false;
      newExpr = buildPresetExpr(group, first.id, newOp, newThreshold);
    };

    const form = h('form', {
      class: 'form-stack',
      onsubmit: async (e) => {
        e.preventDefault();
        if (savingRule) return;
        savingRule = true;
        renderPage();
        try {
          const useCustomExpr = Boolean(activeMeta.custom) || newExprCustom;
          const needsThreshold = !useCustomExpr && !activeMeta.fixed;
          const payload = {
            name: newName.trim(),
            group: newGroup,
            preset: useCustomExpr ? 'custom' : newPreset,
            op: newOp,
            threshold: needsThreshold ? Number(newThreshold) : null,
            expr: useCustomExpr ? newExpr.trim() : null,
            for_duration: newFor.trim() || null,
            severity: newSeverity,
            summary: newSummary.trim(),
            description: newDesc.trim(),
          };
          const res = await createAlertRuleApi(payload);
          showToast(`Đã thêm luật "${res.rule.name}" thành công${res.reloaded ? ' và nạp lại Prometheus.' : '.'}`, 'ok');
          newName = ''; newSummary = ''; newDesc = '';
          resetAddDefaults('host');
          savingRule = false;
          await refreshRulesNow();
          location.hash = '/canh-bao/luat';
          return;
        } catch (err) {
          showToast(err.message || 'Không tạo được luật cảnh báo.', 'crit');
        }
        savingRule = false;
        renderPage();
      },
    },
    h('div', { class: 'board' },
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Tên luật * (không dấu)'), h('input', { required: true, value: newName, placeholder: newGroup === 'service' ? 'ServiceHighLatency' : newGroup === 'stack' ? 'StackSlowScrape' : 'HostCpuHigh75', oninput: (e) => { newName = e.target.value; } })),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Nhóm *'),
        h('select', { onchange: (e) => { resetAddDefaults(e.target.value); renderPage(); } },
          h('option', { value: 'host', selected: newGroup === 'host' }, 'host (Máy chủ)'),
          h('option', { value: 'service', selected: newGroup === 'service' }, 'service (Dịch vụ)'),
          h('option', { value: 'stack', selected: newGroup === 'stack' }, 'stack (Hệ thống IMS)'))),
      h('div', { class: 'span-4 form-field' }, h('label', null, 'Loại chỉ số *'),
        h('select', {
          onchange: (e) => {
            newPreset = e.target.value;
            const meta = findPresetMeta(newGroup, newPreset);
            newOp = meta.op || '>';
            newThreshold = meta.def ?? '';
            newExprCustom = false;
            newExpr = buildPresetExpr(newGroup, newPreset, newOp, newThreshold);
            renderPage();
          },
        },
        presetList.map((m) => h('option', { value: m.id, selected: newPreset === m.id }, m.label)))),
      !activeMeta.custom && !activeMeta.fixed ? h('div', { class: 'span-3 form-field' }, h('label', null, 'So sánh'),
        h('select', {
          onchange: (e) => {
            newOp = e.target.value;
            if (!newExprCustom) {
              newExpr = buildPresetExpr(newGroup, newPreset, newOp, newThreshold);
              addExprInput.value = newExpr;
            }
          },
        },
        ['>', '>=', '<', '<=', '=='].map((op) => h('option', { value: op, selected: newOp === op }, op)))) : null,
      !activeMeta.custom && !activeMeta.fixed ? h('div', { class: 'span-3 form-field' }, h('label', null, `Ngưỡng (${activeMeta.unit}) *`),
        h('input', {
          type: 'number',
          min: activeMeta.min ?? 0,
          ...(activeMeta.max !== undefined ? { max: activeMeta.max } : {}),
          step: activeMeta.step ?? 1,
          inputMode: activeMeta.step && activeMeta.step < 1 ? 'decimal' : 'numeric',
          required: true,
          value: newThreshold,
          placeholder: activeMeta.def || '75',
          oninput: (e) => {
            newThreshold = e.target.value;
            if (!newExprCustom) {
              newExpr = buildPresetExpr(newGroup, newPreset, newOp, newThreshold);
              addExprInput.value = newExpr;
            }
          },
        })) : null,
      h('div', { class: 'span-3 form-field' }, h('label', null, 'Thời gian duy trì'), h('input', { value: newFor, placeholder: '2m (hoặc 30s)', oninput: (e) => { newFor = e.target.value; } })),
      h('div', { class: 'span-3 form-field' }, h('label', null, 'Mức độ *'),
        h('select', { onchange: (e) => { newSeverity = e.target.value; } },
          h('option', { value: 'warning', selected: newSeverity === 'warning' }, 'Warning'),
          h('option', { value: 'critical', selected: newSeverity === 'critical' }, 'Critical'))),
      h('div', { class: 'span-12 form-field' },
        h('label', null, activeMeta.custom ? 'Biểu thức PromQL *' : 'Biểu thức PromQL (tự cập nhật theo Ngưỡng nếu không sửa)'),
        addExprInput),
      h('div', { class: 'span-6 form-field' }, h('label', null, 'Tóm tắt (Summary)'), h('input', { value: newSummary, placeholder: 'CPU vượt ngưỡng trên {{ $labels.host }}', oninput: (e) => { newSummary = e.target.value; } })),
      h('div', { class: 'span-6 form-field' }, h('label', null, 'Mô tả chi tiết'), h('input', { value: newDesc, placeholder: 'Mô tả cảnh báo hiển thị cho người vận hành', oninput: (e) => { newDesc = e.target.value; } }))),
    h('div', { class: 'form-actions' },
      h('a', { class: 'btn', href: href('/canh-bao/luat') }, 'Hủy'),
      h('button', { type: 'submit', class: 'btn teal', disabled: savingRule }, savingRule ? 'Đang lưu...' : 'Tạo luật cảnh báo')));

    render(bodyWrap, cell('Thêm luật cảnh báo mới (lưu YAML & nạp Prometheus)', {
      iconName: 'plus',
      action: h('a', { class: 'btn', href: href('/canh-bao/luat') }, icon('left', 14), 'Quay lại Luật cảnh báo'),
    }, form));
  }

  function renderEditRulePage() {
    if (!hasPerm('alert:threshold_config')) {
      render(bodyWrap, cell('Không có quyền truy cập', {
        iconName: 'alert',
        action: h('a', { class: 'btn', href: href('/canh-bao/luat') }, icon('left', 14), 'Quay lại Luật cảnh báo'),
      }, h('p', { class: 'note' }, 'Chỉ Administrator mới được sửa ngưỡng luật cảnh báo.')));
      return;
    }

    ensureYamlRules();
    const list = yamlRules || [];
    const found = list.find((r) => r.name === editNameParam);
    if (found && loadedEditName !== found.name) {
      hydrateEditTarget(found);
    }

    if (!found) {
      render(bodyWrap, cell(`Chỉnh sửa luật "${editNameParam}"`, {
        iconName: 'settings',
        action: h('a', { class: 'btn', href: href('/canh-bao/luat') }, icon('left', 14), 'Quay lại Luật cảnh báo'),
      }, h('p', { class: 'note' }, yamlRules === null ? 'Đang tải thông tin luật cảnh báo...' : `Không tìm thấy luật "${editNameParam}" hoặc luật này không thể chỉnh sửa.`)));
      return;
    }

    if (!editTarget.editable) {
      render(bodyWrap, cell(`Luật "${editTarget.name}" không thể chỉnh sửa`, {
        iconName: 'alert',
        action: h('a', { class: 'btn', href: href('/canh-bao/luat') }, icon('left', 14), 'Quay lại Luật cảnh báo'),
      }, h('p', { class: 'note' }, 'Luật mặc định hệ thống (Watchdog) không cho phép sửa đổi.')));
      return;
    }

    const editExprInput = h('input', {
      required: true,
      value: editExpr,
      oninput: (e) => { editExpr = e.target.value; editExprCustom = true; },
    });

    const form = h('form', {
      class: 'form-stack',
      onsubmit: async (e) => {
        e.preventDefault();
        if (savingRule) return;
        savingRule = true;
        renderPage();
        try {
          const payload = {
            for_duration: editFor.trim(),
            clear_for: !editFor.trim(),
            severity: editSeverity,
            summary: editSummary.trim(),
            description: editDesc.trim(),
          };
          if (editTarget.threshold !== null && !editExprCustom) {
            payload.threshold = Number(editThreshold);
          } else {
            payload.expr = editExpr.trim();
          }
          const res = await updateAlertRuleApi(editTarget.name, payload);
          showToast(`Đã cập nhật luật "${res.rule.name}"${res.rule.threshold !== null ? ` (ngưỡng ${res.rule.threshold})` : ''} thành công.`, 'ok');
          savingRule = false;
          await refreshRulesNow();
          location.hash = '/canh-bao/luat';
          return;
        } catch (err) {
          showToast(err.message || 'Không cập nhật được luật.', 'crit');
        }
        savingRule = false;
        renderPage();
      },
    },
    h('div', { class: 'board' },
      editTarget.threshold !== null ? h('div', { class: 'span-4 form-field' },
        h('label', null, `Ngưỡng (${editTarget.op || '>'}) *`),
        h('input', {
          type: 'number',
          min: 0,
          ...(PERCENT_RULES.has(editTarget.name) ? { max: 100 } : {}),
          step: 1,
          inputMode: 'numeric',
          required: true,
          value: editThreshold,
          oninput: (e) => {
            editThreshold = e.target.value;
            const parsed = splitThreshold(editTarget.expr);
            if (!editExprCustom && parsed) {
              editExpr = `${parsed.left} ${editTarget.op || '>'} ${editThreshold}`;
              editExprInput.value = editExpr;
            }
          },
        })) : null,
      h('div', { class: 'span-4 form-field' },
        h('label', null, 'Thời gian duy trì (for)'),
        h('input', { value: editFor, placeholder: '2m (để trống = không chờ)', oninput: (e) => { editFor = e.target.value; } })),
      h('div', { class: 'span-4 form-field' },
        h('label', null, 'Mức độ *'),
        h('select', { onchange: (e) => { editSeverity = e.target.value; } },
          h('option', { value: 'warning', selected: editSeverity === 'warning' }, 'Warning'),
          h('option', { value: 'critical', selected: editSeverity === 'critical' }, 'Critical'))),
      h('div', { class: 'span-12 form-field' },
        h('label', null, editTarget.threshold !== null ? 'Biểu thức PromQL (tự cập nhật theo Ngưỡng nếu không sửa)' : 'Biểu thức PromQL *'),
        editExprInput),
      h('div', { class: 'span-6 form-field' },
        h('label', null, 'Tóm tắt (Summary)'),
        h('input', { value: editSummary, oninput: (e) => { editSummary = e.target.value; } })),
      h('div', { class: 'span-6 form-field' },
        h('label', null, 'Mô tả (Description)'),
        h('input', { value: editDesc, oninput: (e) => { editDesc = e.target.value; } }))),
    h('div', { class: 'form-actions' },
      h('a', { class: 'btn', href: href('/canh-bao/luat') }, 'Hủy'),
      h('button', { type: 'submit', class: 'btn teal', disabled: savingRule }, savingRule ? 'Đang lưu...' : 'Lưu & Áp dụng')));

    render(bodyWrap, cell(`Chỉnh sửa luật "${editTarget.name}" (${editTarget.source_file})`, {
      iconName: 'settings',
      action: h('a', { class: 'btn', href: href('/canh-bao/luat') }, icon('left', 14), 'Quay lại Luật cảnh báo'),
    }, form));
  }

  ctx.onLive(() => {
    if (isRuleFormPage || (tab === 'luat' && confirmTarget)) return;
    renderPage();
  });
  ctx.onScope(renderPage);
  renderPage();

  const pageTitleText = tab === 'luat/them'
    ? 'Thêm luật cảnh báo'
    : tab === 'luat/sua'
      ? `Sửa ngưỡng: ${editNameParam}`
      : 'Cảnh báo';
  const pageSubText = tab === 'luat/them'
    ? 'Tạo luật cảnh báo mới, lưu vào YAML và nạp nóng Prometheus.'
    : tab === 'luat/sua'
      ? 'Chỉnh sửa ngưỡng, thời gian duy trì, mức độ và biểu thức PromQL.'
      : 'Theo dõi cảnh báo đang kích hoạt, lịch sử các đợt và cấu hình luật Prometheus.';

  render(root,
    h('div', { class: 'page-head' },
      h('div', null, h('h2', null, pageTitleText), h('p', null, pageSubText)),
      pill('teal', 'PROMETHEUS & ALERTMANAGER')),
    isRuleFormPage ? null : kpiWrap,
    tabsWrap,
    bodyWrap);
  return root;
}
