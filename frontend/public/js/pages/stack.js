// Tự giám sát (FC-15, FC-28, FC-29): hệ thống giám sát có đang chạy đúng không, và cảnh báo có đi được tới nơi không.

import * as api from '../api.js';
import { chart, containerLabel, serviceOfContainer } from '../catalog.js';
import { latest } from '../charts/data.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { ago, clock, dateTime, duration, integer, parseTime, text } from '../format.js';
import { live } from '../live.js';
import { alertTitle, appServices } from '../model.js';
import { state } from '../state.js';
import { windowOf } from '../time.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { loadChart, metricChart } from '../ui/metric.js';
import { cell, dataTable, empty, hostTag, liveCell, pageHead, status } from '../ui/parts.js';

/** Container phục vụ bài lab, không thuộc hệ thống giám sát. */
const LAB_ONLY = new Set(['ubuntu-target']);

export default function stackPage(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => render(root,
    pageHead('Hệ thống giám sát có đang chạy đúng không', 'Hệ thống giám sát hỏng thì mọi thứ trông vẫn yên ổn, nên nó cũng phải được theo dõi.'),
    pipeline(ctx),
    h('div', { class: 'board' }, usage(ctx), watchdogEvents(ctx)),
    h('div', { class: 'board' }, targetTable(ctx)),
    h('div', { class: 'board' }, ['scrape-duration', 'notifications', 'samples', 'series'].map((id) => metricChart(ctx, chart(id), { span: 6, lazy: true, host: '' })))));
  return root;
}

// ---------- Đường đi của cảnh báo ----------

function pipeline(ctx) {
  const flow = h('div', { class: 'pipe' });
  const board = h('div', { class: 'board' }, cell('Đường đi của một cảnh báo', {
    note: 'Backend hỏng thì VM2 vẫn nhận được cảnh báo về hệ thống giám sát. Prometheus hoặc Alertmanager hỏng thì VM2 mất tín hiệu Watchdog và tự ghi STACK_DOWN.',
  }, flow));
  let extra = {}; // số liệu đọc riêng cho trang này
  let backend = null;

  const draw = () => {
    const { targets, watchdog, rules } = live;
    const up = (targets || []).filter((t) => t.health === 'up').length;
    const ok = (key) => (api.health[key].ok === null ? 'unknown' : api.health[key].ok ? 'ok' : 'critical');
    const answer = (key, good) => ({ ok: good, critical: 'Không trả lời', unknown: 'Đang đọc' })[ok(key)];
    const evaluated = Math.max(0, ...rules.map((g) => parseTime(g.lastEvaluation) || 0));
    const backendLevel = ok('backend') === 'ok' && backend && backend.db !== 'up' ? 'critical' : ok('backend');
    const dog = !watchdog ? [ok('watchdog') === 'unknown' ? 'unknown' : 'critical', answer('watchdog', '')]
      : { up: ['ok', 'Đang nhận tín hiệu'], waiting: ['watch', 'Chưa nhận tín hiệu lần nào'], down: ['critical', 'Mất tín hiệu'] }[watchdog.state];
    const range = duration(extra.seconds || 900);
    const link = (sent, failed, what, fork = false) => {
      const bad = failed > 0.5;
      const unknown = sent === null || sent === undefined;
      return h('div', { class: `pipe-link${bad ? ' bad' : ''}${fork ? ' fork' : ''}` }, h('div', null, h('b', null, unknown ? '–' : integer(Math.round(sent))), h('span', null, what),
        failed === null || failed === undefined || unknown ? null : h('span', { class: bad ? 'bad' : 'muted' }, bad ? `${integer(Math.round(failed))} lần lỗi` : 'không lỗi')));
    };
    const stage = (name, level, words, ...facts) => h('div', { class: 'stage', 'data-level': level }, h('strong', null, name), status(level, words), facts.filter(Boolean).map((f) => h('span', { class: 'muted small' }, f)));
    const stale = api.health.prometheus.ok === false;

    render(flow,
      stage('Nguồn số đo', !targets || stale ? 'unknown' : up === targets.length ? 'ok' : 'critical', !targets || stale ? 'Không đọc được' : `${up}/${targets.length} target có số đo`,
        extra.scrape === null || extra.scrape === undefined ? null : `${text('percent', extra.scrape)} lần lấy thành công trong ${range}`),
      link(extra.samples, null, 'mẫu mỗi giây'),
      stage('Prometheus', ok('prometheus'), answer('prometheus', 'Đang chạy'),
        extra.promVersion && `Phiên bản ${extra.promVersion}`, evaluated ? `Xét ${integer(rules.reduce((n, g) => n + g.rules.length, 0))} luật, gần nhất ${clock(evaluated, state.utc)}` : null,
        extra.storage ? `Dữ liệu chiếm ${text('bytes', extra.storage)}` : null),
      link(extra.sent, extra.sentErrors, `cảnh báo gửi trong ${range}`),
      stage('Alertmanager', ok('alertmanager'), answer('alertmanager', 'Đang chạy'), extra.amVersion && `Phiên bản ${extra.amVersion}`, 'Gom, chống lặp rồi gửi đi'),
      link(extra.notified, extra.failed, `lần gửi webhook trong ${range}`, true),
      h('div', { class: 'pipe-end' },
        stage('Backend', backendLevel, ok('backend') === 'ok' ? (backend && backend.db !== 'up' ? 'Không mở được cơ sở dữ liệu' : 'Đang chạy') : answer('backend', ''),
          live.history ? `Đã lưu ${live.history.length >= 300 ? 'hơn ' : ''}${integer(live.history.length)} đợt cảnh báo` : null),
        stage('Watchdog trên VM2', ...dog, watchdog ? `Tín hiệu gần nhất ${ago(watchdog.seconds_since_last)}, quá ${integer(watchdog.timeout)} giây là mất` : 'Kiểm trên VM2: docker logs n47-watchdog')));
  };

  ctx.onLive(draw);
  ctx.every(10, async () => { try { backend = await api.backendHealth({ signal: ctx.signal }); } catch { backend = null; } if (!ctx.signal.aborted) draw(); });
  // Không dùng liveBlock ở đây: mất Prometheus thì khối này vẫn phải sáng, vì nó cho biết khâu nào hỏng.
  const load = async () => {
    const win = windowOf(state, Date.now());
    const seconds = win.end - win.start;
    const one = async (expr) => (await api.query(expr, { signal: ctx.signal, time: win.end }))[0] || null;
    try {
      const [scrape, samples, sent, sentErrors, notified, failed, promInfo, amInfo, storage] = await Promise.all([
        one(`100 * avg(avg_over_time(up[${seconds}s]))`),
        one(`sum(rate(prometheus_tsdb_head_samples_appended_total[${Math.max(60, Math.min(seconds, 3600))}s]))`),
        one(`sum(increase(prometheus_notifications_sent_total[${seconds}s]))`), one(`sum(increase(prometheus_notifications_errors_total[${seconds}s]))`),
        one(`sum(increase(alertmanager_notifications_total[${seconds}s]))`), one(`sum(increase(alertmanager_notifications_failed_total[${seconds}s]))`),
        one('prometheus_build_info'), one('alertmanager_build_info'),
        one('sum(prometheus_tsdb_storage_blocks_bytes) + sum(prometheus_tsdb_wal_storage_size_bytes) + sum(prometheus_tsdb_head_chunks_storage_size_bytes)'),
      ]);
      const v = (r) => r?.value ?? null;
      extra = { seconds, scrape: v(scrape), samples: v(samples), sent: v(sent), sentErrors: v(sentErrors), notified: v(notified), failed: v(failed), promVersion: promInfo?.labels.version, amVersion: amInfo?.labels.version, storage: v(storage) };
    } catch { extra = { seconds }; }
    if (!ctx.signal.aborted) draw();
  };
  ctx.every(15, load);
  ctx.onScope((changed) => { if (['range', 'from', 'to'].some((k) => changed.has(k))) load(); else draw(); });
  return board;
}

// ---------- Tài nguyên hệ thống giám sát tự dùng ----------

function usage(ctx) {
  const box = liveCell('Hệ thống giám sát tự dùng bao nhiêu', { span: 7, note: 'Cộng mọi container giám sát trên cả hai máy. CPU tính theo phần trăm của một nhân.' });
  liveBlock(ctx, box.body, {
    async load(win, signal) {
      const [cpu, memory] = await Promise.all(['container-cpu', 'container-memory'].map((id) => loadChart(chart(id), { host: '' }, win, signal)));
      return { cpu: cpu.series, memory: memory.series };
    },
    draw(data, win) {
      const app = new Set(live.topology ? appServices(live.topology) : []);
      const mine = (x) => x.labels.name.startsWith('n47-') && !app.has(serviceOfContainer(x.labels.name)) && !LAB_ONLY.has(serviceOfContainer(x.labels.name));
      const rows = new Map();
      for (const [field, series] of Object.entries(data)) {
        for (const x of series.filter(mine)) {
          const key = `${x.host}/${x.labels.name}`;
          rows.set(key, { host: x.host, name: containerLabel(x.labels.name), cpu: null, memory: null, ...rows.get(key), [field]: latest(x.points, win) });
        }
      }
      const items = [...rows.values()].filter((r) => r.memory !== null).sort((a, b) => b.memory - a.memory);
      if (!items.length) { render(box.body, empty('Không có số đo container', 'cAdvisor không trả lời.')); return; }
      const total = (field) => items.reduce((sum, r) => sum + (r[field] || 0), 0);
      const top = items[0].memory;
      render(box.body, h('div', { class: 'usage-total' }, h('div', null, h('b', null, text('percent', total('cpu'))), h('span', { class: 'muted' }, 'CPU')), h('div', null, h('b', null, text('bytes', total('memory'))), h('span', { class: 'muted' }, 'RAM'))),
        h('ol', { class: 'usage-list' }, items.map((r) => h('li', null, h('span', null, r.name), h('span', { class: 'track' }, h('i', { style: { width: `${(r.memory / top) * 100}%`, '--c': hostColor(r.host) } })),
          h('b', { class: 'num' }, text('bytes', r.memory)), h('span', { class: 'num muted' }, `${text('percent', r.cpu)} CPU`)))));
    },
  });
  return box.el;
}

// ---------- Watchdog ----------

const EVENT_WORDS = { START: ['unknown', 'Watchdog khởi động'], STACK_UP: ['ok', 'Có tín hiệu'], STACK_DOWN: ['critical', 'Mất tín hiệu'] };

/** [mức, chữ, phần thêm]. Sự kiện ALERT ghi dạng "TênLuật firing (dịch vụ)", xem watchdog/receiver.py. */
function eventWords({ event, detail }) {
  const alert = event === 'ALERT' && /^(\S+) (firing|resolved) \((.*)\)$/.exec(detail);
  if (alert) return [alert[2] === 'firing' ? 'warning' : 'ok', alert[2] === 'firing' ? 'Cảnh báo' : 'Đã hết', alertTitle({ alertname: alert[1], service: alert[3] })];
  return [...(EVENT_WORDS[event] || ['unknown', event]), detail];
}

function watchdogEvents(ctx) {
  const box = liveCell('Nhật ký Watchdog trên VM2', { span: 5, note: 'Đọc thẳng từ VM2, không đi qua Prometheus hay backend.' });
  ctx.onLive(() => {
    const events = live.watchdog?.events ? [...live.watchdog.events].reverse().slice(0, 9) : null;
    renderIfChanged(box.body, [events, state.utc], () => (!events ? empty('Không đọc được Watchdog', 'Trang này gọi host-02:9099. Kiểm trên VM2: docker compose -f infra/host2/docker-compose.host2.yml ps')
      : events.length ? h('ol', { class: 'events' }, events.map((e) => {
        const [level, words, detail] = eventWords(e);
        return h('li', null, h('time', null, dateTime(parseTime(e.time), state.utc)), status(level, words), h('span', { class: 'muted' }, detail));
      })) : empty('Chưa có sự kiện nào', null)));
  });
  return box.el;
}

// ---------- Target ----------

const ERRORS = [
  [/connection refused/i, 'Máy có trả lời nhưng cổng không mở, thường do container đã dừng'],
  [/no such host|server misbehaving/i, 'Không phân giải được tên, thường do container không chạy'],
  [/context deadline exceeded|i\/o timeout/i, 'Quá thời gian chờ, thường do máy tắt hoặc tường lửa chặn'],
  [/no route to host/i, 'Không có đường tới máy, kiểm mạng giữa hai VM'],
];
const explain = (error) => ERRORS.find(([pattern]) => pattern.test(error))?.[1] || error;

function targetTable(ctx) {
  const table = dataTable([
    { key: 'job', label: 'Nhóm (job)', sort: (r) => `${r.labels.job} ${r.labels.instance}`, cell: (r) => h('span', { class: 'nowrap' }, r.labels.job) },
    { key: 'service', label: 'Dịch vụ', sort: (r) => r.labels.service, cell: (r) => h('span', { class: 'nowrap' }, r.labels.service) },
    { key: 'host', label: 'Máy', sort: (r) => r.labels.host, cell: (r) => hostTag(r.labels.host) },
    { key: 'instance', label: 'Địa chỉ', cell: (r) => h('span', { class: 'muted' }, r.labels.instance) },
    { key: 'health', label: 'Tình trạng', sort: (r) => r.health, cell: (r) => (r.health === 'up' ? status('ok', 'Có số đo') : r.health === 'down' ? h('span', { title: r.lastError }, status('critical', 'Không lấy được'), h('div', { class: 'muted small' }, explain(r.lastError || ''))) : status('unknown', 'Chưa lấy lần nào')) },
    { key: 'ratio', label: 'Tỉ lệ thành công', num: true, sort: (r) => r.ratio, cell: (r) => text('percent', r.ratio === null ? null : r.ratio * 100) },
    { key: 'took', label: 'Mất', num: true, sort: (r) => r.lastScrapeDuration, cell: (r) => text('seconds', r.lastScrapeDuration) },
    { key: 'last', label: 'Lần gần nhất', num: true, sort: (r) => r.lastScrape, cell: (r) => clock(parseTime(r.lastScrape), state.utc) },
  ], { sortKey: 'job', descending: false, rowKey: (r) => `${r.labels.job}/${r.labels.instance}`, emptyState: empty('Không đọc được danh sách target', 'Prometheus không trả lời.') });
  const box = cell('Nơi lấy số đo', { note: 'Với hai nhóm blackbox, có số đo nghĩa là Blackbox chạy được phép thử, còn endpoint sống hay không xem ở trang Dịch vụ.' }, table.el);
  const ratios = new Map();
  const key = (labels) => `${labels.job}/${labels.instance}`;
  let shown = '';
  const draw = () => {
    const rows = (live.targets || []).map((t) => ({ ...t, ratio: ratios.get(key(t.labels)) ?? null }));
    const signature = JSON.stringify([rows.map((r) => [key(r.labels), r.health, r.lastScrape, r.ratio]), state.utc]);
    if (signature !== shown) { shown = signature; table.update(rows); }
  };
  ctx.onLive(draw);
  liveBlock(ctx, h('div'), {
    load: (win, signal) => api.query(`avg_over_time(up[${win.end - win.start}s])`, { signal, time: win.end }),
    draw(rows) { ratios.clear(); for (const r of rows) ratios.set(key(r.labels), r.value); draw(); },
  });
  return box;
}
