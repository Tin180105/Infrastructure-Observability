// Cảnh báo (FC-19, FC-20, FC-22): đang kích hoạt, lịch sử từng đợt, và các luật sinh ra chúng.

import { health, query } from '../api.js';
import { splitThreshold } from '../catalog.js';
import { meter } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { ago, clock, dateTime, duration, integer, parseTime, preciseSeconds, text, tick } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { alertTitle } from '../model.js';
import { href, state } from '../state.js';
import { saveFile } from '../ui/files.js';
import { plain } from '../ui/palette.js';
import { cell, dataTable, empty, externalLink, hostTag, phrase, problem, status } from '../ui/parts.js';

const TABS = [[undefined, '/canh-bao', 'Đang kích hoạt'], ['lich-su', '/canh-bao/lich-su', 'Lịch sử'], ['luat', '/canh-bao/luat', 'Luật']];
const SEVERITY = { critical: 'Nghiêm trọng', warning: 'Cần chú ý', none: 'Tín hiệu sống' };
const PERCENT_RULES = new Set(['HostHighCpu', 'HostHighMemory', 'HostDiskAlmostFull']);

export default function alerts(ctx, tab) {
  const [title, intro, body] = { 'lich-su': historyTab, luat: rulesTab }[tab]?.(ctx) || activeTab(ctx);
  const tabs = h('nav', { class: 'segments', 'aria-label': 'Xem cảnh báo theo' });
  const drawTabs = () => render(tabs, TABS.map(([id, path, label]) => h('a', { href: href(path), 'data-key': `tab-${id}`, 'aria-current': id === tab ? 'page' : null }, label)));
  drawTabs();
  ctx.onScope(drawTabs);
  return h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('div', null, h('h2', null, title), intro), tabs), body);
}

const inScope = (labels) => !state.host || labels.host === state.host;
const allRules = () => live.rules.flatMap((g) => g.rules.map((r) => ({ ...r, group: g.name })));

// ---------- Đang kích hoạt ----------

function activeTab(ctx) {
  const intro = h('p');
  const body = h('div', { class: 'board' });
  const draw = () => {
    const incidentOf = new Map();
    for (const i of live.incidents || []) if (i.state === 'open') for (const a of i.alerts) incidentOf.set(a.fingerprint, i.incident_id);
    const rules = new Map(allRules().map((r) => [r.name, r]));
    const rows = live.alerts.filter((a) => a.labels.alertname !== 'Watchdog' && inScope(a.labels));
    const firing = rows.filter((a) => a.state === 'firing').length;
    const blind = health.prometheus.ok === false;
    intro.textContent = !live.ready ? 'Đang đọc.' : blind ? 'Prometheus không trả lời, nên danh sách này có thể thiếu.' : rows.length
      ? `${integer(firing)} đang kích hoạt, ${integer(rows.length - firing)} đang chờ xác nhận.` : 'Mọi luật đang ở trạng thái bình thường.';
    if (!live.ready) return;
    if (!rows.length) { renderIfChanged(body, ['none', state.host, state.utc, blind, health.alertmanager.ok, lastEvaluation()], () => h('div', { class: 'cell span-12' }, blind ? blindNotice() : noAlert())); return; }
    body.__signature = null;
    render(body, rows.map((a) => alertRow(a, rules.get(a.labels.alertname), incidentOf.get(a.fingerprint))));
  };
  ctx.onLive(draw);
  ctx.onScope(draw);
  return ['Cảnh báo lúc này', intro, body];
}

const lastEvaluation = () => Math.max(0, ...live.rules.map((g) => parseTime(g.lastEvaluation) || 0));

/** Mất Prometheus thì không được nói là không có cảnh báo (BRL-15-01). */
const blindNotice = () => empty('Chưa biết có cảnh báo hay không', health.alertmanager.ok
  ? 'Prometheus không trả lời nên không luật nào được xét. Alertmanager không còn giữ cảnh báo cũ nào. Kiểm bằng: docker compose ps prometheus'
  : 'Cả Prometheus và Alertmanager đều không trả lời. Kiểm bằng: docker compose ps');

function noAlert() {
  const count = allRules().length;
  const known = count > 0;
  return empty(state.host ? `Không có cảnh báo nào trên ${state.host}` : 'Không có cảnh báo nào',
    known ? `Prometheus đang xét ${integer(count)} luật, lần gần nhất lúc ${clock(lastEvaluation(), state.utc)}. Tín hiệu sống Watchdog luôn kích hoạt nên không tính ở đây.`
      : 'Chưa đọc được luật từ Prometheus, nên chưa thể nói là bình thường.',
    h('a', { class: 'btn', href: href('/canh-bao/luat') }, 'Xem các luật'));
}

function alertRow(alert, rule, incidentId) {
  const pending = alert.state === 'pending';
  const level = pending ? 'watch' : alert.labels.severity === 'critical' ? 'critical' : 'warning';
  const waited = (Date.now() - alert.since) / 1000;
  const limit = rule ? splitThreshold(rule.query)?.threshold : null;
  const percent = PERCENT_RULES.has(alert.labels.alertname) && alert.value !== null;
  const title = alertTitle(alert.labels);
  // Lời mô tả của luật viết cho lúc đã kích hoạt ("trong hơn 30 giây"), nên lúc còn chờ thì dùng câu tóm tắt.
  const note = pending ? alert.annotations.summary : alert.annotations.description || alert.annotations.summary;
  return h('article', { class: 'cell span-12 alert-row', 'data-level': level },
    h('div', { class: 'alert-what' }, h('h3', null, status(level, title)), note && note !== title ? h('p', { class: 'muted' }, note) : null),
    h('div', { class: 'alert-value' }, percent ? [
      h('b', null, text('percent', alert.value)), h('span', { class: 'muted small' }, `ngưỡng ${tick('percent', limit)}`),
      meter({ value: alert.value, color: hostColor(alert.labels.host), threshold: limit })] : null),
    h('div', { class: 'alert-when' }, pending
      ? [h('span', null, `Chờ xác nhận ${duration(waited)}${rule?.duration ? ` trên ${duration(rule.duration)}` : ''}`),
        rule?.duration ? h('div', { class: 'progress' }, h('i', { style: { width: `${Math.min(100, (waited / rule.duration) * 100)}%` } })) : null]
      : alert.firedAt
        ? [h('span', null, `Kích hoạt ${ago((Date.now() - alert.firedAt) / 1000)}`), h('span', { class: 'muted small' }, `lúc ${dateTime(alert.firedAt, state.utc)}`)]
        : [h('span', null, 'Đang kích hoạt'), h('span', { class: 'muted small' }, `điều kiện đúng từ ${dateTime(alert.since, state.utc)}`)]),
    h('div', { class: 'alert-links' },
      alert.muted ? h('span', { class: 'muted' }, 'Đã tắt tiếng') : null,
      incidentId ? h('a', { class: 'btn', href: href(`/su-co/${incidentId}`), 'data-key': `alert-inc-${alert.fingerprint}` }, `Mở sự cố ${incidentId}`) : null,
      alert.annotations.runbook_url ? externalLink(alert.annotations.runbook_url, 'Cách xử lý') : null));
}

// ---------- Lịch sử ----------

function historyTab(ctx) {
  let words = '';
  let only = 'all';
  const intro = h('p');
  const search = h('input', { type: 'search', placeholder: 'Lọc theo tên cảnh báo, máy, dịch vụ', 'aria-label': 'Lọc lịch sử cảnh báo', oninput: () => { words = search.value; draw(); } });
  const filters = h('div', { class: 'segments', role: 'group', 'aria-label': 'Lọc theo mức' });
  const table = dataTable([
    { key: 'at', label: 'Kích hoạt lúc', sort: (r) => r.start, cell: (r) => dateTime(r.start, state.utc) },
    { key: 'title', label: 'Cảnh báo', sort: (r) => r.title, cell: (r) => phrase(r.title) },
    { key: 'host', label: 'Máy', sort: (r) => r.host, cell: (r) => (live.topology?.hosts[r.host] ? hostTag(r.host) : r.host || h('span', { class: 'muted' }, 'không gắn máy')) },
    { key: 'severity', label: 'Mức', sort: (r) => r.severity, cell: (r) => SEVERITY[r.severity] || r.severity },
    { key: 'state', label: 'Trạng thái', sort: (r) => r.status, cell: (r) => (r.status === 'firing' ? status(r.severity === 'critical' ? 'critical' : 'warning', 'Đang kích hoạt') : status('ok', 'Đã hết')) },
    { key: 'length', label: 'Kéo dài', num: true, sort: (r) => r.seconds, cell: (r) => duration(r.seconds) },
    { key: 'sent', label: 'Gửi tới backend mất', num: true, sort: (r) => r.sent, cell: (r) => preciseSeconds(r.sent ?? NaN) },
    { key: 'incident', label: 'Sự cố', num: true, sort: (r) => r.incident, cell: (r) => (r.incident ? h('a', { href: href(`/su-co/${r.incident}`), 'data-key': `h-${r.id}` }, String(r.incident)) : '') },
  ], { sortKey: 'at', rowKey: (r) => r.id, emptyState: empty('Không có đợt cảnh báo nào khớp', 'Bỏ bớt bộ lọc, hoặc chạy một kịch bản lỗi trong scenarios/ để tạo cảnh báo thật.') });

  let rows = [];
  let shown = '';
  function draw() {
    if (!live.history) { intro.textContent = live.ready ? 'Không đọc được backend, chưa có lịch sử.' : 'Đang đọc.'; return; }
    const incidentOf = new Map((live.incidents || []).flatMap((i) => i.alert_ids.map((id) => [id, i.incident_id])));
    const wanted = plain(words).split(/\s+/).filter(Boolean);
    const all = live.history.filter((r) => inScope(r)).map((r) => {
      const [start, notify, end] = [parseTime(r.starts_at), parseTime(r.t_notify), parseTime(r.ends_at) ?? parseTime(r.t_resolved)];
      return {
        ...r, start, title: alertTitle(r.labels), incident: incidentOf.get(r.id) ?? null,
        seconds: ((r.status === 'firing' ? Date.now() : end) - start) / 1000, sent: notify ? (notify - start) / 1000 : null,
      };
    });
    rows = all.filter((r) => (only === 'all' || r.severity === only) && wanted.every((w) => plain(`${r.title} ${r.alertname} ${r.host} ${r.service}`).includes(w)));
    intro.textContent = health.backend.ok === false ? 'Không đọc được backend, danh sách dưới đây là của lần đọc cuối.' : `${integer(rows.length)} đợt${live.history.length >= 300 ? ' trong 300 đợt gần nhất' : ''}. Một đợt tính từ lúc kích hoạt tới lúc hết.`;
    renderIfChanged(filters, only, () => [['all', 'Mọi mức'], ['critical', SEVERITY.critical], ['warning', SEVERITY.warning]]
      .map(([key, label]) => h('button', { type: 'button', 'data-key': `s-${key}`, 'aria-pressed': String(only === key), onclick: () => { only = key; draw(); } }, label)));
    const key = JSON.stringify([rows.map((r) => [r.id, r.status, r.incident, r.status === 'firing' ? Math.floor(r.seconds / 5) : 0]), state.utc]);
    if (key !== shown) { shown = key; table.update(rows); }
  }
  ctx.onLive(draw);
  ctx.onScope(draw);

  const download = () => {
    const columns = ['id', 'alertname', 'host', 'service', 'severity', 'status', 'starts_at', 't_notify', 'ends_at', 't_resolved', 'incident'];
    const quote = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    saveFile('ims-lich-su-canh-bao.csv', [columns, ...rows.map((r) => columns.map((c) => r[c] ?? ''))].map((r) => r.map((v) => quote(String(v))).join(',')).join('\n'), 'text/csv');
  };
  return ['Các đợt cảnh báo đã lưu', intro, h('div', { class: 'board' }, h('div', { class: 'cell span-12' },
    h('div', { class: 'toolbar' }, search, filters, h('button', { type: 'button', class: 'btn', onclick: download }, icon('download', 15), 'Tải CSV')), table.el))];
}

// ---------- Luật ----------

/** Điều kiện của luật viết thành câu; ngưỡng và thời gian chờ lấy từ chính luật nên không bao giờ lệch. */
const RULE_WORDS = {
  HostHighCpu: (r) => `CPU của máy vượt ${r.limit}% liên tục ${r.wait}.`,
  HostHighMemory: (r) => `RAM đang dùng vượt ${r.limit}% liên tục ${r.wait}.`,
  HostDiskAlmostFull: (r) => `Một điểm gắn đã dùng quá ${r.limit}% liên tục ${r.wait}.`,
  ExporterDown: (r) => `Prometheus không lấy được số đo từ một target trong ${r.wait}. Điều này chưa có nghĩa là máy đã tắt.`,
  EndpointDown: (r) => `Blackbox gọi thử mà endpoint không trả lời trong ${r.wait}.`,
  Watchdog: () => 'Luôn kích hoạt. VM2 không còn nhận được tín hiệu này nghĩa là đường cảnh báo đã hỏng.',
  PrometheusTargetMissing: (r) => `Cả một nhóm target biến mất khỏi cấu hình trong ${r.wait}.`,
  PrometheusNotificationErrors: (r) => `Prometheus gửi cảnh báo tới Alertmanager bị lỗi trong ${r.wait}.`,
  AlertmanagerNotificationsFailed: () => 'Alertmanager gửi thông báo tới backend hoặc VM2 bị lỗi.',
  StackConfigReloadFailed: (r) => `Prometheus hoặc Alertmanager không nạp được cấu hình mới trong ${r.wait}, đang chạy cấu hình cũ.`,
};
const GROUP_WORDS = { host: 'Máy và exporter', service: 'Endpoint', stack: 'Chính hệ thống giám sát' };
const RULE_STATE = { inactive: ['ok', 'Bình thường'], pending: ['watch', 'Chờ xác nhận'], firing: ['critical', 'Đang kích hoạt'] };

function rulesTab(ctx) {
  const intro = h('p', null, 'Khai báo trong infra/prometheus/rules/alerts.yml. Trang này chỉ xem, muốn đổi thì sửa file rồi nạp lại Prometheus.');
  const body = h('div', { class: 'metric-sections' });
  const values = new Map(); // tên luật -> giá trị hiện tại của vế trái
  const slots = new Map();  // tên luật -> phần tử chứa giá trị

  const draw = () => renderIfChanged(body, [live.rules.map((g) => [g.name, g.rules.map((r) => [r.name, r.state, r.health, r.query])]), live.ready], () => {
    if (!live.rules.length) return empty(live.ready ? 'Chưa đọc được luật' : 'Đang đọc luật', live.ready ? 'Prometheus không trả lời. Kiểm: docker compose ps prometheus' : null);
    slots.clear();
    return live.rules.map((g) => h('section', null, h('h2', null, GROUP_WORDS[g.name] || g.name),
      h('div', { class: `board${g.rules.length % 2 ? ' odd' : ''}` }, g.rules.map((r) => ruleCell(r, slots)))));
  });

  const drawValues = () => {
    for (const [name, slot] of slots) render(slot, ruleValue(name, values.get(name)));
  };
  const loadValues = async () => {
    await Promise.all(allRules().filter((r) => PERCENT_RULES.has(r.name)).map(async (r) => {
      const parts = splitThreshold(r.query);
      if (!parts) return;
      try { values.set(r.name, { limit: parts.threshold, rows: await query(parts.left, { signal: ctx.signal }) }); } catch { values.delete(r.name); }
    }));
    if (!ctx.signal.aborted) drawValues();
  };
  ctx.every(15, loadValues);
  let first = !live.rules.length; // mở thẳng trang này thì luật tới sau, phải đọc giá trị ngay khi có luật
  ctx.onLive(() => {
    draw();
    drawValues();
    if (first && live.rules.length) { first = false; loadValues(); }
  });
  ctx.onScope(drawValues);
  return ['Luật cảnh báo', intro, body];
}

function ruleCell(rule, slots) {
  const isWatchdog = rule.name === 'Watchdog';
  const [level, words] = isWatchdog && rule.state === 'firing' ? ['ok', 'Luôn kích hoạt'] : RULE_STATE[rule.state] || ['unknown', rule.state];
  const limit = splitThreshold(rule.query)?.threshold;
  const sentence = RULE_WORDS[rule.name]?.({ limit: integer(limit), wait: duration(rule.duration) }) || rule.annotations?.summary || '';
  const slot = h('div', { class: 'rule-value' });
  slots.set(rule.name, slot);
  return cell(rule.name, { span: 6, action: status(level === 'critical' && rule.labels?.severity === 'warning' ? 'warning' : level, words) },
    h('p', null, sentence), slot,
    rule.health === 'err' ? problem(`Prometheus không tính được luật này: ${rule.lastError}`) : null,
    h('dl', { class: 'rule-facts' },
      h('div', null, h('dt', null, 'Mức'), h('dd', null, SEVERITY[rule.labels?.severity] || 'chưa khai')),
      h('div', null, h('dt', null, 'Chờ xác nhận'), h('dd', null, rule.duration ? duration(rule.duration) : 'không chờ')),
      rule.annotations?.runbook_url ? h('div', null, h('dt', null, 'Khi xảy ra'), h('dd', null, externalLink(rule.annotations.runbook_url, 'Cách xử lý'))) : null),
    h('details', { class: 'rule-code' }, h('summary', null, 'Biểu thức PromQL'), h('pre', null, rule.query.trim())));
}

/** Đang cách ngưỡng bao xa: số thật ngay lúc này, để thấy luật có đang sống không. */
function ruleValue(name, value) {
  if (PERCENT_RULES.has(name)) {
    if (!value) return null;
    if (!value.rows.length) return h('span', { class: 'muted' }, 'Không có số đo.');
    return h('div', { class: 'meter-list' }, [...value.rows].sort((a, b) => a.labels.host.localeCompare(b.labels.host) || b.value - a.value).slice(0, 6).map((r) => h('div', { class: 'meter-row inline' },
      hostTag(r.labels.host, false), h('span', { class: 'mount muted' }, r.labels.mountpoint || ''), meter({ value: r.value, color: hostColor(r.labels.host), threshold: value.limit }), h('b', { class: 'num' }, text('percent', r.value)))));
  }
  if (name === 'EndpointDown' && live.services.size) {
    const all = [...live.services.values()].filter((s) => s.instance);
    return `${integer(all.filter((s) => s.up).length)} trên ${integer(all.length)} endpoint đang phản hồi.`;
  }
  if (name === 'ExporterDown' && live.targets) return `${integer(live.targets.filter((t) => t.health === 'up').length)} trên ${integer(live.targets.length)} target đang có số đo.`;
  if (name === 'Watchdog' && live.watchdog?.seconds_since_last !== undefined && live.watchdog?.seconds_since_last !== null) return `VM2 nhận tín hiệu gần nhất cách đây ${duration(live.watchdog.seconds_since_last)}.`;
  return null;
}
