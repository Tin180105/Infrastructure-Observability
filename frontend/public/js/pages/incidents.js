// Sự cố (FC-17, FC-31 đến FC-34): kết quả của bộ tương quan, kèm bằng chứng và lý do.
// Mọi kết luận ở đây là NGHI NGỜ theo quan hệ phụ thuộc, không phải chứng minh (BRL-17-01, BRL-33-01).

import { health, queryRange } from '../api.js';
import { chart } from '../catalog.js';
import { mergeBands } from '../charts/data.js';
import { timeline } from '../charts/timeline.js';
import { h, render, renderIfChanged } from '../dom.js';
import { dateTime, duration, integer, list, parseTime, preciseSeconds, preciseTime } from '../format.js';
import { icon, levelMark } from '../icons.js';
import { live } from '../live.js';
import { alertTitle, appServices, explainConfidence, explainLink } from '../model.js';
import { href, state } from '../state.js';
import { stepFor } from '../time.js';
import { dependencyMap } from '../ui/depmap.js';
import { saveFile } from '../ui/files.js';
import { metricChart } from '../ui/metric.js';
import { cell, dataTable, empty, hostTag, phrase, problem, status } from '../ui/parts.js';

const nameOf = (entity) => entity.slice(entity.indexOf(':') + 1);
const stateWord = (i) => (i.stuck ? status('watch', 'Có thể bị treo') : i.state === 'open' ? status(i.severity, 'Đang mở') : status('ok', 'Đã đóng'));
const CONFIDENCE = { high: 'Cao', low: 'Thấp' };

// ---------- Danh sách ----------

export function incidentList(ctx) {
  let filter = 'all';
  const summary = h('p');
  const tabs = h('div', { class: 'segments', role: 'group', 'aria-label': 'Lọc theo trạng thái' });
  const table = dataTable([
    { key: 'id', label: 'Số', num: false, sort: (r) => r.incident_id, cell: (r) => r.incident_id, width: '4.5em' },
    { key: 'title', label: 'Sự cố', cell: (r) => h('a', { href: href(`/su-co/${r.incident_id}`), 'data-key': `inc-${r.incident_id}` }, phrase(r.title)) },
    { key: 'state', label: 'Trạng thái', sort: (r) => (r.state === 'open' ? 1 : 0), cell: stateWord },
    { key: 'opened', label: 'Mở lúc', num: true, sort: (r) => (r.state === 'open' ? 1e15 : 0) + r.openedAt, // đang mở luôn nằm trên
      cell: (r) => dateTime(r.openedAt, state.utc) },
    { key: 'length', label: 'Kéo dài', num: true, sort: (r) => r.seconds, cell: (r) => duration(r.seconds) },
    { key: 'alerts', label: 'Cảnh báo đã gom', num: true, sort: (r) => r.alert_ids.length, cell: (r) => integer(r.alert_ids.length) },
    { key: 'confidence', label: 'Độ tin cậy', sort: (r) => r.confidence, cell: (r) => CONFIDENCE[r.confidence] || r.confidence },
  ], { sortKey: 'opened', rowKey: (r) => r.incident_id, emptyState: empty('Chưa có sự cố nào', 'Khi có cảnh báo, backend gom các cảnh báo liên quan thành một sự cố và hiện ở đây. Thử bằng kịch bản S3: ./scenarios/s3_service_down.sh') });

  let shown = '';
  const draw = () => {
    const all = live.incidents;
    const counts = { all: all?.length || 0, open: (all || []).filter((i) => i.state === 'open').length };
    renderIfChanged(tabs, [filter, counts], () => [['all', 'Tất cả', counts.all], ['open', 'Đang mở', counts.open], ['resolved', 'Đã đóng', counts.all - counts.open]]
      .map(([key, label, count]) => h('button', { type: 'button', 'data-key': `f-${key}`, 'aria-pressed': String(filter === key), onclick: () => { filter = key; draw(); } }, label, h('span', { class: 'muted' }, integer(count)))));
    if (!all) { summary.textContent = live.ready ? 'Không đọc được backend, chưa có danh sách sự cố.' : 'Đang đọc.'; return; }
    const alerts = all.reduce((sum, i) => sum + i.alert_ids.length, 0);
    summary.textContent = health.backend.ok === false ? 'Không đọc được backend, danh sách dưới đây là của lần đọc cuối.' : all.length
      ? `${integer(alerts)} cảnh báo đã được gom thành ${integer(all.length)} sự cố${all.length === 100 ? ' (100 sự cố gần nhất)' : ''}.`
      : 'Backend gom các cảnh báo cùng nguyên nhân thành một sự cố.';
    const rows = all.filter((i) => filter === 'all' || i.state === filter);
    const key = JSON.stringify([rows.map((i) => [i.incident_id, i.state, i.stuck, i.alert_ids.length, i.state === 'open' ? Math.floor(i.seconds / 5) : 0]), state.utc]);
    if (key !== shown) { shown = key; table.update(rows); }
  };
  ctx.onLive(draw);
  ctx.onScope(draw);
  return h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('div', null, h('h2', null, 'Sự cố do bộ tương quan gom lại'), summary), tabs), h('div', { class: 'board' }, h('div', { class: 'cell span-12' }, table.el)));
}

// ---------- Chi tiết ----------

export function incidentDetail(ctx, idText) {
  const id = Number(idText);
  const root = h('div', { class: 'page' });
  let built = false;
  const find = () => (live.incidents || []).find((i) => i.incident_id === id);
  ctx.onLive(() => {
    if (built || !live.ready || !live.topology) return;
    const incident = find();
    if (!incident) {
      render(root, back(), empty(live.incidents ? `Không có sự cố ${id}` : 'Không đọc được backend', live.incidents
        ? 'Chỉ giữ 100 sự cố gần nhất trên giao diện. Sự cố cũ hơn xem ở API: /incidents/<số>.' : 'Kiểm bằng: docker compose ps backend'));
      return;
    }
    built = true;
    render(root, back(), header(ctx, find), analysis(ctx, find), evidence(ctx, find), milestones(ctx, find), related(ctx, incident, find));
  });
  return root;
}

const back = () => h('a', { class: 'back', href: href('/su-co') }, icon('left', 14), 'Danh sách sự cố');

function header(ctx, find) {
  const main = h('div', { class: 'verdict-main' });
  const facts = h('dl', { class: 'fact-grid' });
  const el = h('div', { class: 'cell span-12 verdict incident-head' }, main, facts);
  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    const level = i.state === 'open' ? (i.stuck ? 'watch' : i.severity) : 'ok';
    el.dataset.level = i.state === 'open' ? level : 'closed';
    const old = health.backend.ok === false;
    renderIfChanged(main, [level, i.title, i.stuck, old, runbooks(i)], () => [h('div', { class: 'headline-mark' }, levelMark(level, 26)), h('div', null,
      h('h2', { class: 'headline' }, phrase(i.title)),
      old ? problem('Không đọc được backend. Trang này giữ kết quả của lần đọc cuối.') : null,
      i.stuck ? h('p', { class: 'headline-detail' }, 'Alertmanager không còn cảnh báo này nhưng backend chưa nhận bản báo hết, thường do lab bị tắt lúc đang có lỗi. Cách xử lý ở README mục 3, "Sự cố bị treo".')
        : i.state === 'open' ? h('p', { class: 'headline-detail' }, i.explained.length
          ? 'Đây là nguyên nhân nghi ngờ dựa trên quan hệ phụ thuộc. Xác nhận bằng log và trạng thái container trước khi xử lý.'
          : 'Chưa có cảnh báo nào khác để đối chiếu. Xem số đo ở cuối trang và cách xử lý trước khi can thiệp.') : null,
      h('div', { class: 'headline-action' }, runbooks(i).map(([name, url]) => h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener noreferrer' }, `Cách xử lý ${name}`, icon('external', 14))), h('button', { type: 'button', class: 'btn', onclick: () => exportJson(find()) }, icon('download', 15), 'Tải JSON làm minh chứng')))]);
    render(facts, [
      ['Sự cố', String(i.incident_id)], ['Trạng thái', stateWord(i)],
      ['Mở lúc', dateTime(i.openedAt, state.utc)], i.resolvedAt ? ['Đóng lúc', dateTime(i.resolvedAt, state.utc)] : null,
      [i.resolvedAt ? 'Kéo dài' : 'Đã mở', duration(i.seconds)], ['Cảnh báo đã gom', integer(i.alert_ids.length)], ['Độ tin cậy', CONFIDENCE[i.confidence] || i.confidence],
    ].filter(Boolean).map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))));
  });
  return h('div', { class: 'board' }, el);
}

/** Đúng định dạng API của backend, thêm các dòng cảnh báo gốc, để đặt vào docs/evidence. */
function exportJson(i) {
  const { title, alerts, openedAt, resolvedAt, stuck, seconds, severity, ...incident } = i;
  void [title, openedAt, resolvedAt, stuck, seconds, severity];
  saveFile(`su-co-${i.incident_id}.json`, JSON.stringify({ exported_at: new Date().toISOString(), incident, alerts }, null, 2), 'application/json');
}

// ---------- Nguyên nhân, ảnh hưởng, lý do ----------

function analysis(ctx, find) {
  const map = dependencyMap(ctx);
  const mapNote = h('p', { class: 'note' });
  const scope = h('dl', { class: 'fact-grid incident-scope' });
  const reasons = h('div', { class: 'reasons' });

  ctx.onLive(() => {
    const i = find();
    if (!i) return;
    // Vẽ vai trò của ĐÚNG sự cố này. Đã đóng thì là vai trò lúc xảy ra, nên bỏ trạng thái và số hiện tại đi.
    const past = i.state === 'resolved';
    const roles = new Map();
    const mark = (name, role) => roles.set(name, past ? { service: name, role, word: role || 'clear' } : { ...live.services.get(name), role });
    for (const name of appServices(live.topology)) mark(name, null);
    for (const name of i.affected_potential) mark(name, 'potential');
    for (const name of i.affected_observed) mark(name, 'affected');
    for (const r of i.roots) if (r.entity.startsWith('service:')) mark(nameOf(r.entity), 'root');
    map.update({ topology: live.topology, services: roles, names: appServices(live.topology) });
    const shown = new Set(appServices(live.topology));
    const offMap = [...new Set(i.roots.filter((r) => !r.entity.startsWith('service:') || !shown.has(nameOf(r.entity)))
      .map((r) => (r.entity.startsWith('host:') ? `máy ${nameOf(r.entity)}` : nameOf(r.entity))))];
    renderIfChanged(scope, [i.roots, i.affected_observed, i.affected_potential], () => [
      ['Gốc nghi ngờ', list([...new Set(i.roots.map((r) => nameOf(r.entity)))])],
      ['Đã thấy bị ảnh hưởng', list(i.affected_observed) || 'Chưa có dịch vụ nào'],
      ['Có nguy cơ, chưa thấy hỏng', list(i.affected_potential) || 'Không có'],
    ].map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))));
    mapNote.textContent = [
      offMap.length ? `Gốc nghi ngờ là ${list(offMap)}, không nằm trong chuỗi ứng dụng vẽ ở trên.` : null,
      past ? 'Vai trò lúc xảy ra sự cố, không phải trạng thái hiện tại.' : null,
    ].filter(Boolean).join(' ');

    renderIfChanged(reasons, [i.roots, i.explained, i.confidence, i.affected_potential, i.hints], () => [
      h('ol', null,
        i.roots.map((r) => h('li', null, h('b', null, 'Gốc'), h('span', null, h('strong', null, nameOf(r.entity)), i.alert_ids.length > 1
          ? ': không cảnh báo nào khác trong sự cố giải thích được nó.' : ': chỉ có một cảnh báo, không có gì để đối chiếu.'))),
        i.explained.map((e) => h('li', null, h('b', { title: e.rule === 'R1' ? 'Luật R1: chuỗi phụ thuộc' : 'Luật R2: máy mất liên lạc' }, e.rule), h('span', null, explainLink(e, live.topology))))),
      h('p', null, h('strong', null, `Độ tin cậy ${(CONFIDENCE[i.confidence] || i.confidence).toLowerCase()}. `), explainConfidence(i)),
      i.hints.length ? h('p', null, h('strong', null, 'Có thể liên quan: '), i.hints.map((x, n) => [n ? ', ' : null, h('a', { href: href(`/su-co/${x.incident_id}`) }, `sự cố ${x.incident_id}`)]), '. Tài nguyên cao trên cùng máy, chưa đủ căn cứ để gộp (luật R3).') : null,
      i.explained.length ? h('p', { class: 'muted small' }, 'Thứ tự thời gian không dùng để chọn gốc, vì cảnh báo của dịch vụ bị ảnh hưởng có thể tới trước cảnh báo của gốc.') : null]);
  });
  return h('div', { class: 'board' },
    h('div', { class: 'cell span-7 chain' }, h('header', { class: 'cell-head' }, h('h3', null, 'Gốc nghi ngờ và phạm vi ảnh hưởng')), map.el, scope, mapNote),
    cell('Vì sao kết luận như vậy', { span: 5 }, reasons));
}

// ---------- Dòng thời gian ----------

/** Khoảng vẽ: từ 2 phút trước cảnh báo đầu tiên tới 1 phút sau khi đóng, không vượt quá hiện tại. */
function incidentWindow(i) {
  const start = Math.floor(Math.min(i.openedAt, ...i.alerts.map((a) => parseTime(a.starts_at))) / 1000) - 120;
  const now = Math.floor(Date.now() / 1000);
  return { start, end: i.resolvedAt ? Math.min(now, Math.ceil(i.resolvedAt / 1000) + 60) : now };
}

function evidence(ctx, find) {
  const body = h('div', { class: 'cell-body' });
  let probes = null;
  let step = 15;

  const involved = (i) => [...new Set(i.alerts.filter((a) => a.alertname === 'EndpointDown').map((a) => a.service))];
  const draw = () => {
    const i = find();
    if (!i || !i.alerts.length) { render(body, empty('Không còn dòng cảnh báo gốc', 'Backend chỉ trả 300 cảnh báo gần nhất cho giao diện.')); return; }
    const { start, end } = incidentWindow(i);
    const nowSec = Date.now() / 1000;
    const rootIds = new Set(i.roots.map((r) => r.alert_id));
    const rows = [...i.alerts].sort((a, b) => Number(rootIds.has(b.id)) - Number(rootIds.has(a.id)) || a.id - b.id).map((a) => {
      const cells = a.alertname === 'EndpointDown' && probes ? probes.get(a.service) || [] : null;
      return {
        label: [h('strong', null, a.service && a.alertname === 'EndpointDown' ? a.service : alertTitle(a.labels)), h('span', { class: 'muted small' }, rootIds.has(a.id) ? 'gốc nghi ngờ' : 'được giải thích')],
        cells, cellSeconds: step,
        bars: [{
          from: parseTime(a.starts_at) / 1000, to: a.status === 'firing' ? nowSec : (parseTime(a.ends_at) ?? parseTime(a.t_resolved)) / 1000,
          // Gốc mang màu đúng mức của luật, không tự nâng lên đỏ (BRL-20-01); phần được giải thích luôn vàng như trên sơ đồ.
          level: rootIds.has(a.id) && a.severity === 'critical' ? 'critical' : 'warning', open: a.status === 'firing', title: alertTitle(a.labels),
          marks: [{ t: a.t_notify && parseTime(a.t_notify) / 1000, label: 'Backend nhận cảnh báo' }, { t: a.t_resolved && parseTime(a.t_resolved) / 1000, label: 'Backend nhận báo hết' }],
        }],
      };
    });
    render(body, timeline({ rows, start, end, utc: state.utc }),
      h('ul', { class: 'timeline-key' },
        probes?.size ? h('li', null, h('i', { class: 'k-down' }), 'lần thử không phản hồi') : null,
        h('li', null, h('i', { class: `k-root ${i.severity}` }), 'cảnh báo gốc'),
        i.explained.length ? h('li', null, h('i', { class: 'k-explained' }), 'cảnh báo được giải thích') : null,
        h('li', null, h('i', { class: 'k-mark' }), 'backend nhận tin')));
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
    } catch { /* thiếu số đo thì vẫn vẽ phần cảnh báo */ }
    if (!ctx.signal.aborted) draw();
  };
  load();
  ctx.every(5, async () => { const i = find(); if (i?.state === 'open') await load(); });
  ctx.onScope((changed) => { if (changed.has('utc')) draw(); });
  let lastState = find()?.state;
  ctx.onLive(() => { const now = find()?.state; if (now !== lastState) { lastState = now; load(); } });
  const probed = find()?.alerts.some((a) => a.alertname === 'EndpointDown');
  return h('div', { class: 'board' }, cell('Diễn biến', { note: probed
    ? 'Mỗi dòng là một cảnh báo. Hàng trên là kết quả thử endpoint, hàng dưới là lúc cảnh báo kích hoạt; chỗ lệch giữa hai hàng là thời gian luật chờ xác nhận.'
    : 'Mỗi dòng là một cảnh báo, tính từ lúc kích hoạt tới lúc hết.' }, body));
}

// ---------- Mốc thời gian ----------

function milestones(ctx, find) {
  const code = (label, name) => h('span', null, label, h('code', null, name));
  const table = dataTable([
    { key: 'title', label: 'Cảnh báo', cell: (a) => phrase(alertTitle(a.labels)) },
    { key: 'host', label: 'Máy', cell: (a) => (a.host && live.topology?.hosts[a.host] ? hostTag(a.host) : a.host || '') },
    { key: 'firing', label: code('Kích hoạt', 't_firing'), num: true, cell: (a) => preciseTime(parseTime(a.starts_at), state.utc) },
    { key: 'notify', label: code('Backend nhận', 't_notify'), num: true, cell: (a) => preciseTime(parseTime(a.t_notify), state.utc) },
    { key: 'sent', label: 'Gửi mất', num: true, cell: (a) => preciseSeconds((parseTime(a.t_notify) - parseTime(a.starts_at)) / 1000 || NaN) },
    { key: 'ends', label: code('Hết lỗi', 'ends_at'), num: true, cell: (a) => (a.status === 'firing' ? 'chưa hết' : preciseTime(parseTime(a.ends_at), state.utc)) },
    { key: 'resolved', label: code('Nhận báo hết', 't_resolved'), num: true, cell: (a) => (a.status === 'firing' ? 'chưa có' : preciseTime(parseTime(a.t_resolved), state.utc)) },
  ], { rowKey: (a) => a.id, emptyState: empty('Không còn dòng cảnh báo gốc', null) });
  let shown = '';
  const draw = () => {
    const rows = find()?.alerts || [];
    const key = JSON.stringify([rows, state.utc]);
    if (key !== shown) { shown = key; table.update(rows); }
  };
  ctx.onLive(draw);
  ctx.onScope(draw);
  return h('div', { class: 'board' }, cell('Các mốc thời gian', {
    note: 'Giờ theo đồng hồ VM1. Muốn có thời gian phát hiện thì cần thêm lúc gây lỗi (t_inject) trong log của script kịch bản. Số ở đây là của một lượt, không thay cho số đo chính thức.',
  }, table.el));
}

// ---------- Số đo liên quan ----------

/** [tên luật, link runbook] của các cảnh báo trong sự cố, lấy từ runbook_url khai trong alerts.yml. */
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
  const kinds = new Set(incident.alerts.map((a) => a.alertname));
  const charts = [
    ...services.slice(0, 2).map((service) => ['container-cpu', { service, host: '', title: `CPU của container ${service}` }]),
    ...hosts.slice(0, 1).flatMap((host) => (kinds.has('HostHighMemory') ? ['memory'] : kinds.has('HostDiskAlmostFull') ? ['disk'] : ['cpu', 'container-cpu']).map((id) => [id, { host }])),
  ];
  return charts.length ? h('div', { class: 'board' }, charts.map(([id, options]) => metricChart(ctx, chart(id), { span: charts.length === 1 ? 12 : 6, lazy: true, window: win, bands, ...options }))) : null;
}
