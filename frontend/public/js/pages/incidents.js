// Sự cố (Ảnh 10 — FC-17, FC-31..FC-34): danh sách sự cố + chi tiết với vòng đời 7 bước, cảnh báo liên quan, phân tích nguyên nhân, tác động và bằng chứng.

import { health, queryRange } from '../api.js';
import { chart } from '../catalog.js';
import { mergeBands } from '../charts/data.js';
import { timeline } from '../charts/timeline.js';
import { h, render, renderIfChanged } from '../dom.js';
import { dateTime, duration, integer, list, parseTime, preciseSeconds, preciseTime } from '../format.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { alertTitle, appServices, explainConfidence, explainLink } from '../model.js';
import { href, state } from '../state.js';
import { stepFor } from '../time.js';
import { dependencyMap } from '../ui/depmap.js';
import { saveFile } from '../ui/files.js';
import { metricChart } from '../ui/metric.js';
import { cell, dataTable, empty, hostTag, kpiCard, phrase, pill, tabsBar } from '../ui/parts.js';

const nameOf = (entity) => entity.slice(entity.indexOf(':') + 1);
const CONFIDENCE = { high: 'Cao', low: 'Thấp' };
const statePill = (i) => (i.stuck ? pill('warn', 'Có thể bị treo') : i.state === 'open' ? pill(i.severity === 'critical' ? 'crit' : 'warn', 'Đang phân tích') : pill('ok', 'Đã đóng'));

export function incidentList(ctx) {
  let filter = 'all';
  const kpiWrap = h('div');
  const tabsWrap = h('div');
  const bodyWrap = h('div');

  const table = dataTable([
    { key: 'id', label: 'Mã sự cố', sort: (r) => r.incident_id, cell: (r) => h('a', { href: href(`/su-co/${r.incident_id}`) }, h('strong', null, `INC-${String(r.incident_id).padStart(3, '0')}`)), width: '110px' },
    { key: 'title', label: 'Sự cố nghi ngờ', cell: (r) => h('a', { href: href(`/su-co/${r.incident_id}`) }, phrase(r.title)) },
    { key: 'state', label: 'Trạng thái', sort: (r) => (r.state === 'open' ? 1 : 0), cell: statePill },
    { key: 'opened', label: 'Phát hiện lúc', num: true, sort: (r) => (r.state === 'open' ? 1e15 : 0) + r.openedAt, cell: (r) => dateTime(r.openedAt, state.utc) },
    { key: 'length', label: 'Thời gian', num: true, sort: (r) => r.seconds, cell: (r) => duration(r.seconds) },
    { key: 'alerts', label: 'Cảnh báo gom', num: true, sort: (r) => r.alert_ids.length, cell: (r) => integer(r.alert_ids.length) },
    { key: 'confidence', label: 'Độ tin cậy', cell: (r) => pill(r.confidence === 'high' ? 'ok' : 'neutral', CONFIDENCE[r.confidence] || r.confidence) },
    { key: 'act', label: '', cell: (r) => h('a', { class: 'btn', href: href(`/su-co/${r.incident_id}`) }, 'Chi tiết') },
  ], {
    sortKey: 'opened',
    rowKey: (r) => r.incident_id,
    emptyState: empty('Chưa có sự cố nào', 'Khi có cảnh báo, backend tự gom thành sự cố theo topology.'),
  });

  const draw = () => {
    const all = live.incidents || [];
    const open = all.filter((i) => i.state === 'open');
    const resolved = all.filter((i) => i.state !== 'open');

    render(kpiWrap, h('div', { class: 'kpi-grid' },
      kpiCard({ title: 'Tổng sự cố', sub: 'Đã gom bởi Correlation', value: integer(all.length), iconName: 'incident', tone: 'teal' }),
      kpiCard({ title: 'Đang mở', sub: 'Cần theo dõi / xử lý', value: integer(open.length), iconName: 'alert', tone: open.length ? 'crit' : 'ok' }),
      kpiCard({ title: 'Đã phục hồi', sub: 'Đã đóng sự cố', value: integer(resolved.length), iconName: 'check', tone: 'ok' }),
      kpiCard({ title: 'Cảnh báo đã gom', sub: 'Tổng dòng cảnh báo liên kết', value: integer(all.reduce((s, i) => s + i.alert_ids.length, 0)), iconName: 'topology', tone: 'teal' })));

    render(tabsWrap, tabsBar([
      ['all', () => { filter = 'all'; draw(); }, 'Tất cả', all.length],
      ['open', () => { filter = 'open'; draw(); }, 'Đang mở', open.length],
      ['resolved', () => { filter = 'resolved'; draw(); }, 'Đã đóng', resolved.length],
    ], filter));

    const rows = all.filter((i) => filter === 'all' || i.state === filter);
    table.update(rows);
    render(bodyWrap, cell(`Danh sách sự cố (${rows.length})`, { span: 12 }, table.el));
  };

  ctx.onLive(draw);
  ctx.onScope(draw);
  draw();

  return h('div', { class: 'page' },
    h('div', { class: 'page-head' },
      h('div', null, h('h2', null, 'Quản lý sự cố'), h('p', null, 'Tự động gom các cảnh báo liên quan thành sự cố và suy luận nguyên nhân gốc nghi ngờ (BRL-17-01).')),
      pill('teal', 'CORRELATION ENGINE')),
    kpiWrap,
    tabsWrap,
    bodyWrap);
}

// ---------- Chi tiết sự cố (Ảnh 10) ----------

export function incidentDetail(ctx, idText) {
  const id = Number(idText);
  const root = h('div', { class: 'page' });
  let built = false;
  const find = () => (live.incidents || []).find((i) => i.incident_id === id);

  ctx.onLive(() => {
    if (built || !live.ready || !live.topology) return;
    const incident = find();
    if (!incident) {
      render(root, back(), empty(live.incidents ? `Không có sự cố #${id}` : 'Không đọc được backend', 'Kiểm tra backend hoặc danh sách sự cố.'));
      return;
    }
    built = true;
    render(root,
      topHead(ctx, find),
      metaStrip(ctx, find),
      lifecycleCard(ctx, find),
      middleRow(ctx, find),
      impactAndEvidenceRow(ctx, find),
      timelineCard(ctx, find),
      related(ctx, incident, find));
  });
  return root;
}

const back = () => h('a', { class: 'back', href: href('/su-co') }, icon('left', 14), 'Danh sách sự cố');

function topHead(ctx, find) {
  const wrap = h('div');
  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    render(wrap, h('div', { class: 'page-head' },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
        back(),
        h('h2', null, `Chi tiết sự cố – INC-${String(i.incident_id).padStart(3, '0')}`),
        statePill(i)),
      h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        ['FC-31', 'FC-32', 'FC-33', 'FC-34'].map((fc) => h('span', { class: 'tag-badge teal' }, fc)),
        h('span', { class: `tag-badge ${i.severity === 'critical' ? 'crit' : 'warn'}` }, i.severity === 'critical' ? 'P0' : 'P1'),
        h('button', { type: 'button', class: 'btn', onclick: () => exportJson(i) }, icon('download', 14), 'Tải JSON'))));
  });
  return wrap;
}

function metaStrip(ctx, find) {
  const wrap = h('div');
  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    render(wrap, h('div', { class: 'cell' },
      h('dl', { class: 'fact-grid' },
        h('div', null, h('dt', null, 'Mã sự cố'), h('dd', null, `INC-${String(i.incident_id).padStart(3, '0')}`)),
        h('div', null, h('dt', null, 'Thời gian phát hiện'), h('dd', null, dateTime(i.openedAt, state.utc))),
        h('div', null, h('dt', null, 'Cập nhật / Đóng'), h('dd', null, i.resolvedAt ? dateTime(i.resolvedAt, state.utc) : 'Đang mở')),
        h('div', null, h('dt', null, 'Trạng thái'), h('dd', null, statePill(i))),
        h('div', null, h('dt', null, 'Độ tin cậy'), h('dd', null, CONFIDENCE[i.confidence] || i.confidence)),
        h('div', null, h('dt', null, 'Số cảnh báo'), h('dd', null, integer(i.alert_ids.length))))));
  });
  return wrap;
}

function lifecycleCard(ctx, find) {
  const body = h('div');
  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    const isResolved = i.state === 'resolved';
    const hasRoot = (i.roots || []).length > 0;
    const activeIdx = isResolved ? 6 : hasRoot ? 3 : 2;
    const steps = [
      ['Phát hiện', dateTime(i.openedAt, state.utc), 'Tạo sự cố từ cảnh báo'],
      ['Xác nhận', dateTime(i.openedAt, state.utc), 'Gắn mức độ ưu tiên'],
      ['Đang phân tích', 'Đang đối chiếu', 'Đánh giá topology'],
      ['Xác định nguyên nhân gốc', hasRoot ? list(i.roots.map((r) => nameOf(r.entity))) : 'Chưa xác định', 'Ứng viên RCA'],
      ['Khắc phục', isResolved ? 'Đã xử lý' : 'Chờ xử lý', 'Thực hiện runbook'],
      ['Khôi phục', isResolved ? dateTime(i.resolvedAt, state.utc) : 'Chưa có', 'Dịch vụ bình thường'],
      ['Đóng sự cố', isResolved ? 'Hoàn tất' : 'Chưa đóng', 'Kết thúc, tổng kết'],
    ];

    render(body, h('div', { class: 'stepper' }, steps.map(([name, timeTxt, sub], idx) => {
      const cls = isResolved || idx < activeIdx ? 'done' : idx === activeIdx ? 'current' : '';
      return h('div', { class: `step ${cls}` },
        h('div', { class: 'step-dot' }, cls === 'done' ? '✓' : String(idx + 1)),
        h('strong', null, name),
        h('small', null, timeTxt),
        h('small', null, sub));
    })));
  });
  return cell('Vòng đời sự cố (Full Lifecycle)', { span: 12, iconName: 'topology' }, body);
}

function middleRow(ctx, find) {
  const alertTable = dataTable([
    { key: 'id', label: 'ID', cell: (a) => h('strong', null, `ALT-${a.id}`) },
    { key: 'at', label: 'Thời gian', cell: (a) => dateTime(parseTime(a.starts_at), state.utc) },
    { key: 'obj', label: 'Đối tượng', cell: (a) => a.service || a.host || '–' },
    { key: 'sev', label: 'Mức độ', cell: (a) => pill(a.severity === 'critical' ? 'crit' : 'warn', a.severity) },
    { key: 'st', label: 'Trạng thái', cell: (a) => pill(a.status === 'firing' ? 'crit' : 'ok', a.status === 'firing' ? 'Đã liên kết' : 'Đã hết') },
  ], { rowKey: (a) => a.id });

  const map = dependencyMap(ctx);
  const analysisBox = h('div', { class: 'form-stack' });

  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    alertTable.update(i.alerts || []);

    const past = i.state === 'resolved';
    const roles = new Map();
    const mark = (name, role) => roles.set(name, past ? { service: name, role, word: role || 'clear' } : { ...live.services.get(name), role });
    for (const name of appServices(live.topology)) mark(name, null);
    for (const name of i.affected_potential) mark(name, 'potential');
    for (const name of i.affected_observed) mark(name, 'affected');
    for (const r of i.roots) if (r.entity.startsWith('service:')) mark(nameOf(r.entity), 'root');
    map.update({ topology: live.topology, services: roles, names: appServices(live.topology) });

    render(analysisBox,
      map.el,
      h('div', { class: 'kv-list' },
        h('div', { class: 'kv-row' }, h('dt', null, 'Ứng viên nguyên nhân (Candidate Cause)'), h('dd', null, pill('teal', list([...new Set(i.roots.map((r) => nameOf(r.entity)))]) || '–'))),
        h('div', { class: 'kv-row' }, h('dt', null, 'Độ tin cậy RCA'), h('dd', null, CONFIDENCE[i.confidence] || i.confidence))),
      h('div', { class: 'callout' }, icon('incident', 16), h('span', null, explainConfidence(i))),
      i.explained.length ? h('ol', { class: 'reasons' }, i.explained.map((e) => h('li', null, h('b', null, e.rule), h('span', null, explainLink(e, live.topology))))) : null);
  });

  return h('div', { class: 'board' },
    cell('Cảnh báo liên quan (Correlated Alerts)', { span: 6, iconName: 'alert' }, alertTable.el),
    cell('Phân tích nguyên nhân', { span: 6, iconName: 'topology' }, analysisBox));
}

function impactAndEvidenceRow(ctx, find) {
  const impactBody = h('div', { class: 'form-stack' });
  const evTable = dataTable([
    { key: 'kind', label: 'Loại', cell: (a) => (a.alertname === 'EndpointDown' ? 'Probe' : 'Metric') },
    { key: 'obj', label: 'Đối tượng', cell: (a) => h('strong', null, a.service || a.host || '–') },
    { key: 'msg', label: 'Nội dung', cell: (a) => alertTitle(a.labels) },
    { key: 'at', label: 'Thời gian', cell: (a) => preciseTime(parseTime(a.starts_at), state.utc) },
  ], { rowKey: (a) => a.id });

  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    evTable.update(i.alerts || []);
    render(impactBody,
      h('div', { class: 'callout crit' }, icon('alert', 16),
        h('span', null, h('strong', null, 'Tác động quan sát được: '), i.affected_observed.length ? list(i.affected_observed) : 'Chưa ghi nhận lan truyền tới dịch vụ khác.')),
      h('div', { class: 'callout' }, icon('topology', 16),
        h('span', null, h('strong', null, 'Tác động tiềm ẩn: '), i.affected_potential.length ? list(i.affected_potential) : 'Không có dịch vụ phụ thuộc thêm.')),
      runbooks(i).length ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        runbooks(i).map(([name, url]) => h('a', { class: 'btn teal', href: url, target: '_blank', rel: 'noopener noreferrer' }, `Runbook ${name}`, icon('external', 14)))) : null);
  });

  return h('div', { class: 'board' },
    cell('Tác động quan sát được & Tiềm ẩn', { span: 6, iconName: 'service' }, impactBody),
    cell('Bằng chứng (Evidence)', { span: 6, iconName: 'book' }, evTable.el));
}

function exportJson(i) {
  const { title, alerts, openedAt, resolvedAt, stuck, seconds, severity, ...incident } = i;
  void [title, openedAt, resolvedAt, stuck, seconds, severity];
  saveFile(`su-co-${i.incident_id}.json`, JSON.stringify({ exported_at: new Date().toISOString(), incident, alerts }, null, 2), 'application/json');
}

function incidentWindow(i) {
  const start = Math.floor(Math.min(i.openedAt, ...i.alerts.map((a) => parseTime(a.starts_at))) / 1000) - 120;
  const now = Math.floor(Date.now() / 1000);
  return { start, end: i.resolvedAt ? Math.min(now, Math.ceil(i.resolvedAt / 1000) + 60) : now };
}

function timelineCard(ctx, find) {
  const body = h('div', { class: 'cell-body' });
  let probes = null;
  let step = 15;
  const involved = (i) => [...new Set(i.alerts.filter((a) => a.alertname === 'EndpointDown').map((a) => a.service))];

  const draw = () => {
    const i = find();
    if (!i || !i.alerts.length) { render(body, empty('Không còn dòng cảnh báo gốc', null)); return; }
    const { start, end } = incidentWindow(i);
    const nowSec = Date.now() / 1000;
    const rootIds = new Set(i.roots.map((r) => r.alert_id));
    const rows = [...i.alerts].map((a) => ({
      label: [h('strong', null, a.service && a.alertname === 'EndpointDown' ? a.service : alertTitle(a.labels)), h('span', { class: 'muted small' }, rootIds.has(a.id) ? 'gốc nghi ngờ' : 'được giải thích')],
      cells: a.alertname === 'EndpointDown' && probes ? probes.get(a.service) || [] : null,
      cellSeconds: step,
      bars: [{
        from: parseTime(a.starts_at) / 1000,
        to: a.status === 'firing' ? nowSec : (parseTime(a.ends_at) ?? parseTime(a.t_resolved)) / 1000,
        level: rootIds.has(a.id) && a.severity === 'critical' ? 'critical' : 'warning',
        open: a.status === 'firing',
        title: alertTitle(a.labels),
        marks: [{ t: a.t_notify && parseTime(a.t_notify) / 1000, label: 'Backend nhận' }],
      }],
    }));
    render(body, timeline({ rows, start, end, utc: state.utc }));
  };

  const load = async () => {
    const i = find();
    const services = i ? involved(i) : [];
    if (!services.length) { draw(); return; }
    const { start, end } = incidentWindow(i);
    step = stepFor(end - start, 180);
    try {
      const from = Math.floor(start / step) * step + step;
      const result = await queryRange(`min by (service) (min_over_time(probe_success{service=~"${services.join('|')}"}[${step}s]))`, { start: from, end: Math.ceil(end / step) * step, step }, { signal: ctx.signal });
      probes = new Map(result.map((r) => [r.labels.service, r.points]));
    } catch { /* fallback */ }
    if (!ctx.signal.aborted) draw();
  };
  load();
  ctx.onScope((changed) => { if (changed.has('utc')) draw(); });
  return h('div', { class: 'board' }, cell('Diễn biến cảnh báo & Probe theo thời gian', { span: 12 }, body));
}

function runbooks(incident) {
  const urls = new Map(live.rules.flatMap((g) => g.rules).map((r) => [r.name, r.annotations?.runbook_url]));
  return [...new Set(incident.alerts.map((a) => a.alertname))].filter((name) => urls.get(name)).map((name) => [name, urls.get(name)]);
}

function related(ctx, incident, find) {
  const win = () => {
    const { start, end } = incidentWindow(find() || incident);
    return { start: start - 180, end, step: stepFor(end - start + 180, 200) };
  };
  const bands = () => mergeBands((find()?.alerts || []).map((a) => ({
    from: parseTime(a.starts_at) / 1000, to: (parseTime(a.ends_at) ?? Date.now()) / 1000, level: a.severity === 'critical' ? 'critical' : 'warning', title: alertTitle(a.labels),
  })));
  const services = [...new Set(incident.alerts.filter((a) => a.alertname === 'EndpointDown').map((a) => a.service))];
  const hosts = [...new Set(incident.roots.filter((r) => r.entity.startsWith('host:')).map((r) => nameOf(r.entity)))];
  const charts = [
    ...services.slice(0, 2).map((service) => ['container-cpu', { service, host: '', title: `CPU container ${service}` }]),
    ...hosts.slice(0, 1).map((host) => ['cpu', { host }]),
  ];
  return charts.length ? h('div', { class: 'board' }, charts.map(([id, options]) => metricChart(ctx, chart(id), { span: charts.length === 1 ? 12 : 6, lazy: true, window: win, bands, ...options }))) : null;
}
