// Tổng quan: câu kết luận và chuỗi phụ thuộc ở trên, rồi tài nguyên, container, endpoint, diễn biến.

import { health, query, queryRange } from '../api.js';
import { NOW, chart, containerLabel, probeStrip, serviceOfContainer, splitThreshold } from '../catalog.js';
import { change, latest } from '../charts/data.js';
import { gauge, meter, mirrorSpark, spark, strip } from '../charts/small.js';
import { hostColor } from '../colors.js';
import { h, render, renderIfChanged } from '../dom.js';
import { dateTime, dayTime, duration, parseTime, text } from '../format.js';
import { levelMark } from '../icons.js';
import { live, ruleThreshold } from '../live.js';
import { alertTitle, appServices, serviceWord, WORD_LEVEL } from '../model.js';
import { href, state } from '../state.js';
import { liveBlock, whenReady } from '../ui/block.js';
import { dependencyMap } from '../ui/depmap.js';
import { loadChart, metricChart, whyNotApplicable } from '../ui/metric.js';
import { empty, hostTag, liveCell, phrase } from '../ui/parts.js';

export default function overview(ctx) {
  const root = h('div', { class: 'page' });
  whenReady(ctx, () => {
    render(root, hero(ctx), resources(ctx), lists(ctx), charts(ctx));
  });
  return root;
}

// ---------- Câu kết luận và chuỗi phụ thuộc ----------

function hero(ctx) {
  const headline = h('h2', { class: 'headline', 'aria-live': 'polite' });
  const detail = h('p', { class: 'headline-detail' });
  const mark = h('div', { class: 'headline-mark' });
  const action = h('div', { class: 'headline-action' });
  const facts = h('ul', { class: 'facts' });
  const box = h('div', { class: 'cell span-5 verdict' }, h('div', { class: 'verdict-main' }, mark, h('div', null, headline, detail, action)), facts);
  const map = dependencyMap(ctx);
  const caption = h('p', { class: 'note' });
  const chain = h('div', { class: 'cell span-7 chain' }, h('header', { class: 'cell-head' }, h('h3', null, 'Chuỗi phụ thuộc của ứng dụng'), h('a', { class: 'more-link', href: href('/phu-thuoc') }, 'Toàn bộ sơ đồ')), map.el, caption);

  ctx.onLive(() => {
    const { summary, topology, services } = live;
    box.dataset.level = summary.level;
    renderIfChanged(headline, summary.headline, () => phrase(summary.headline));
    detail.textContent = summary.detail;
    renderIfChanged(mark, summary.level, () => levelMark(summary.level, 26));
    renderIfChanged(action, summary.link, () => (summary.link
      ? h('a', { class: 'btn', href: href(summary.link) }, summary.link.startsWith('/su-co/') ? 'Mở sự cố' : 'Xem chi tiết') : null));
    renderIfChanged(facts, factList(), () => factList().map(([level, value, label]) => h('li', { class: level }, h('b', null, value), h('span', null, label))));

    // Mất Prometheus thì sơ đồ và số target, endpoint là của lần đọc cuối: làm mờ, không để trông như đang tốt.
    const old = health.prometheus.ok === false;
    map.el.classList.toggle('old', old);
    facts.classList.toggle('old', old);
    if (topology) {
      map.update({ topology, services, names: appServices(topology) });
      const carrying = [...services.values()].some((s) => s.role === 'affected');
      caption.textContent = old ? 'Sơ đồ đang giữ trạng thái của lần đọc cuối, có thể không còn đúng.' : topology.fallback
        ? 'Không đọc được topology từ backend nên chưa vẽ được quan hệ phụ thuộc.'
        : carrying ? 'Dây sáng đi theo chiều lỗi lan, từ gốc nghi ngờ tới dịch vụ bị ảnh hưởng.'
          : 'Mũi tên trỏ tới dịch vụ mà nó cần. Số là thời gian phản hồi lần thử gần nhất.';
    }
  });
  return h('div', { class: 'board' }, box, chain);
}

function factList() {
  const { targets, services, watchdog } = live;
  const up = (targets || []).filter((t) => t.health === 'up').length;
  const answering = [...services.values()].filter((s) => s.up).length;
  return [
    targets ? [up === targets.length ? '' : 'bad', `${up}/${targets.length}`, 'target có số đo'] : ['unknown', '–', 'target, chưa đọc được'],
    services.size ? [answering === services.size ? '' : 'bad', `${answering}/${services.size}`, 'endpoint phản hồi'] : ['unknown', '–', 'endpoint, chưa đọc được'],
    !watchdog ? ['unknown', '–', 'Watchdog, chưa đọc được']
      : watchdog.state === 'up' ? ['', duration(watchdog.seconds_since_last), 'từ tín hiệu Watchdog gần nhất']
        : ['bad', watchdog.state === 'down' ? 'Mất' : 'Đang chờ', 'tín hiệu Watchdog trên VM2'],
  ];
}

// ---------- CPU, RAM, đĩa, lưu lượng ----------

function resources(ctx) {
  const cpu = liveCell('CPU', { span: 3 });
  const memory = liveCell('RAM', { span: 3 });
  const disk = liveCell('Ổ đĩa', { span: 3, action: h('a', { class: 'more-link', href: href('/so-do') }, 'Mọi số đo') });
  const flow = liveCell('Lưu lượng', { span: 3 });
  const board = h('div', { class: 'board' }, cpu.el, memory.el, disk.el, flow.el);

  liveBlock(ctx, board, {
    async load(win, signal) {
      const scope = { host: state.host };
      if (whyNotApplicable(chart('cpu'), state.host)) return null;
      const [c, m, d, n, io, size] = await Promise.all([
        ...['cpu', 'memory', 'disk', 'network', 'disk-io'].map((id) => loadChart(chart(id), scope, win, signal)),
        query(NOW.diskSize, { signal }),
      ]);
      return { cpu: c.series, memory: m.series, disk: d.series, network: n.series, io: io.series, size };
    },
    draw(data, win) {
      if (!data) {
        const why = whyNotApplicable(chart('cpu'), state.host);
        for (const c of [cpu, memory, disk, flow]) render(c.body, h('p', { class: 'note' }, why));
        return;
      }
      render(cpu.body, gaugeWithRows(data.cpu, win, 'CPU', 'HostHighCpu'));
      render(memory.body, gaugeWithRows(data.memory, win, 'RAM', 'HostHighMemory'));
      render(disk.body, diskRows(data, win));
      render(flow.body, flowRows('Mạng', data.network, win, ['nhận', 'gửi']), flowRows('Đọc ghi đĩa', data.io, win, ['đọc', 'ghi']));
    },
  });
  return board;
}

function gaugeWithRows(series, win, label, rule) {
  const threshold = ruleThreshold(rule, splitThreshold);
  const items = series.map((x) => ({ name: x.name, value: latest(x.points, win), color: x.color }));
  return [
    gauge({ items, threshold, label }),
    h('div', { class: 'rows' }, series.map((x) => {
      const delta = change(x.points);
      return h('div', { class: 'row-host' }, hostTag(x.host),
        spark({ ...win, points: x.points, color: x.color, max: 100, width: 90, height: 22, label: `${label} ${x.name}` }),
        h('b', { class: 'num' }, text('percent', latest(x.points, win))),
        h('span', { class: 'muted num', title: 'So với đầu khoảng đang xem' }, delta === null ? '' : `${delta >= 0 ? '+' : '−'}${text('percent', Math.abs(delta)).replace('%', '')}`));
    })),
  ];
}

function diskRows({ disk, size }, win) {
  const threshold = ruleThreshold('HostDiskAlmostFull', splitThreshold);
  const sizes = new Map(size.map((x) => [`${x.labels.host} ${x.labels.mountpoint}`, x.value]));
  const rows = disk.map((x) => ({ ...x, value: latest(x.points, win), mount: x.name.slice(x.host.length + 1), total: sizes.get(x.name) }))
    .filter((x) => x.value !== null).sort((a, b) => b.value - a.value);
  if (!rows.length) return empty('Không có số đo ổ đĩa', 'Kiểm Node Exporter ở trang Tự giám sát.');
  return h('div', { class: 'meter-list' }, rows.slice(0, 5).map((r) => h('div', { class: 'meter-row' },
    h('div', { class: 'meter-top' }, hostTag(r.host), h('span', { class: 'mount' }, r.mount), h('b', { class: 'num' }, text('percent', r.value))),
    meter({ value: r.value, color: hostColor(r.host), threshold }),
    h('div', { class: 'muted small' }, r.total ? `${text('bytes', (r.total * r.value) / 100)} trên ${text('bytes', r.total)}` : null))),
  rows.length > 5 ? h('p', { class: 'muted small' }, `và ${rows.length - 5} điểm gắn khác`) : null,
  h('p', { class: 'muted small' }, threshold === null ? null : `Vạch đứng: ngưỡng cảnh báo ${threshold}%`));
}

function flowRows(title, series, win, words) {
  const hosts = [...new Set(series.map((x) => x.host))].sort();
  return h('div', { class: 'flow' }, h('h4', null, title), hosts.map((host) => {
    const up = series.find((x) => x.host === host && x.side === 'up');
    const down = series.find((x) => x.host === host && x.side === 'down');
    return h('div', { class: 'flow-row' }, hostTag(host),
      mirrorSpark({ ...win, up: up?.points || [], down: down?.points || [], color: hostColor(host), label: `${title} ${host}` }),
      h('div', { class: 'flow-values' },
        h('span', null, h('small', { class: 'muted' }, words[0]), ' ', h('b', null, text('Bps', up ? latest(up.points, win) : null))),
        h('span', null, h('small', { class: 'muted' }, words[1]), ' ', h('b', null, text('Bps', down ? latest(down.points, win) : null)))));
  }));
}

// ---------- Danh sách xếp hạng ----------

function lists(ctx) {
  const cpu = liveCell('Container dùng CPU nhiều nhất', { span: 3 });
  const memory = liveCell('Container dùng RAM nhiều nhất', { span: 3 });
  const endpoints = liveCell('Endpoint', { span: 3, action: h('a', { class: 'more-link', href: href('/dich-vu') }, 'Tất cả dịch vụ') });
  const events = liveCell('Diễn biến gần đây', { span: 3, className: 'keep', action: h('a', { class: 'more-link', href: href('/canh-bao/lich-su') }, 'Lịch sử') });
  const board = h('div', { class: 'board' }, cpu.el, memory.el, endpoints.el, events.el);

  // Dải lên/xuống đọc mỗi 15 giây, còn trạng thái đọc mỗi 5 giây: vẽ lại khi trạng thái đổi,
  // để danh sách này không nói khác sơ đồ phụ thuộc ở trên.
  let strips = null;
  const drawEndpoints = () => {
    if (strips) renderIfChanged(endpoints.body, [strips.stripWin, state.host, state.utc, [...live.services.values()]], () => endpointList(strips));
  };
  ctx.onLive(drawEndpoints);

  liveBlock(ctx, board, {
    async load(win, signal) {
      const scope = { host: state.host };
      const stripStep = Math.max(win.step, Math.ceil((win.end - win.start) / 30 / 15) * 15);
      const end = Math.floor(win.end / stripStep) * stripStep;
      const stripWin = { start: end - stripStep * 30, end, step: stripStep };
      const [c, m, up] = await Promise.all([
        loadChart(chart('container-cpu'), scope, win, signal),
        loadChart(chart('container-memory'), scope, win, signal),
        queryRange(probeStrip({ host: state.host, step: stripStep }), { ...stripWin, start: stripWin.start + stripStep }, { signal }),
      ]);
      return { cpu: c.series, memory: m.series, strips: up, stripWin };
    },
    draw(data, win) {
      render(cpu.body, ranking(data.cpu, 'percent', win));
      render(memory.body, ranking(data.memory, 'bytes', win));
      strips = data;
      drawEndpoints();
    },
  });

  ctx.onLive(() => {
    const items = recentEvents();
    renderIfChanged(events.body, [items, state.utc], () => (live.history === null
      ? empty('Chưa đọc được lịch sử', 'Backend không trả lời. Kiểm: docker compose ps backend')
      : items.length ? h('ol', { class: 'events' }, items.map((e) => h('li', null,
        h('time', { title: dateTime(e.at, state.utc) }, dayTime(e.at, Date.now(), state.utc)), levelMark(e.level),
        h('span', null, e.done ? 'Đã hết: ' : null, phrase(e.title)))))
        : empty('Chưa có cảnh báo nào', 'Khi có cảnh báo, thời điểm bật và hết sẽ hiện ở đây.')));
  });
  return board;
}

function ranking(series, unit, win) {
  const rows = series.map((x) => ({ ...x, value: latest(x.points, win) })).filter((x) => x.value !== null).sort((a, b) => b.value - a.value).slice(0, 7);
  if (!rows.length) return empty('Không có số đo container', 'Kiểm cAdvisor ở trang Tự giám sát.');
  const top = Math.max(rows[0].value, 1e-9);
  return h('ol', { class: 'ranking' }, rows.map((r) => h('li', null,
    h('a', { href: href(`/dich-vu/${serviceOfContainer(r.name)}`), 'data-key': `rank-${unit}-${r.name}` }, containerLabel(r.name)),
    h('b', { class: 'num' }, text(unit, r.value)),
    h('i', { class: 'bar', style: { width: `${(r.value / top) * 100}%`, '--c': hostColor(r.host) } }))));
}

function endpointList({ strips, stripWin }) {
  const rows = [...live.services.values()].filter((s) => s.host && (!state.host || s.host === state.host));
  if (!rows.length) return empty('Không có endpoint', state.host ? `Không có endpoint nào được thử trên ${state.host}.` : null);
  return h('ul', { class: 'endpoints' }, rows.map((r) => {
    const points = strips.find((x) => x.labels.service === r.service)?.points || [];
    const level = WORD_LEVEL[serviceWord(r)];
    return h('li', null,
      h('a', { href: href(`/dich-vu/${r.service}`), 'data-key': `ep-${r.service}` }, levelMark(level), r.service),
      h('b', { class: 'num' }, r.up === false ? 'Không phản hồi' : text('seconds', r.latency)),
      strip({ points, ...stripWin, utc: state.utc, label: r.service }));
  }), h('li', { class: 'muted small' }, `Mỗi vạch: ${duration(stripWin.step)}`));
}

/** Mỗi đợt cảnh báo cho hai mốc: lúc kích hoạt và lúc hết. */
function recentEvents() {
  return (live.history || []).filter((r) => !state.host || r.host === state.host).flatMap((r) => {
    const title = alertTitle(r.labels);
    const events = [{ at: parseTime(r.starts_at), level: r.severity === 'critical' ? 'critical' : 'warning', title, done: false }];
    if (r.status === 'resolved') events.push({ at: parseTime(r.ends_at) ?? parseTime(r.t_resolved), level: 'ok', title, done: true });
    return events;
  }).sort((a, b) => b.at - a.at).slice(0, 7);
}

// ---------- Biểu đồ ----------

const charts = (ctx) => h('div', { class: 'board' },
  ['cpu', 'memory', 'network', 'latency'].map((id) => metricChart(ctx, chart(id), { span: 6, lazy: true })));
