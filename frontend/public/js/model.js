// Suy ra trạng thái hệ thống từ dữ liệu thô. Hàm thuần, có test ở frontend/tests/model.test.mjs.
//
// File này KHÔNG tự tìm nguyên nhân gốc. Nguyên nhân, ảnh hưởng và độ tin cậy lấy nguyên từ
// bộ tương quan của backend (GET /incidents); ở đây chỉ diễn giải thành câu và màu.

import { duration, list, parseTime } from './format.js';
import { serviceOfContainer } from './catalog.js';

/** Backend chờ 120 giây (QUIET trong engine.py); quá mốc này mà Alertmanager không còn cảnh báo thì coi là treo. */
export const STUCK_AFTER_SECONDS = 120;
/** Alertmanager gửi lại cảnh báo còn kích hoạt mỗi giờ (repeat_interval), nên quá lâu không nhận gì là treo. */
const REPEAT_SECONDS = 3600 + 300;

const isWatchdog = (labels) => labels.alertname === 'Watchdog';

// ---------- Topology ----------

/** Dịch vụ nghiệp vụ: đặt ở đúng một máy và máy đó không phải máy giám sát (giống is_app_service của backend). */
export function appServices(topology) {
  return Object.entries(topology.services)
    .filter(([, service]) => service.host && !topology.hosts[service.host]?.monitoring)
    .map(([name]) => name);
}

/** Thứ tự máy: máy mới đăng ký (custom) lên đầu, các máy mặc định giữ thứ tự cố định (máy thường trước, máy giám sát sau). */
export function hostOrder(topology) {
  const keys = Object.keys(topology.hosts);
  const custom = keys.filter((k) => topology.hosts[k]?.custom);
  const core = keys.filter((k) => !topology.hosts[k]?.custom).sort((a, b) =>
    Number(Boolean(topology.hosts[a].monitoring)) - Number(Boolean(topology.hosts[b].monitoring)) || a.localeCompare(b));
  return [...custom, ...core];
}

/**
 * Xếp dịch vụ thành cột theo hướng phụ thuộc: cột 0 là dịch vụ không ai cần tới (demo-web),
 * mỗi dịch vụ nằm bên phải mọi dịch vụ cần nó. Backend đã kiểm không có phụ thuộc vòng.
 */
export function dependencyColumns(topology, names) {
  const included = new Set(names);
  const needs = (name) => (topology.services[name].depends_on || []).filter((d) => included.has(d));
  const depth = new Map(names.map((name) => [name, 0]));
  for (let pass = 0; pass < names.length; pass++) {
    let moved = false;
    for (const name of names) {
      for (const dependency of needs(name)) {
        if (depth.get(dependency) < depth.get(name) + 1) {
          depth.set(dependency, depth.get(name) + 1);
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  const columns = [];
  for (const name of names) (columns[depth.get(name)] ||= []).push(name);
  return columns.filter(Boolean);
}

/** Các cạnh đã khai báo trong topology.yml. Không tự suy ra cạnh nào khác (BRL-18-01). */
export function dependencyEdges(topology, names) {
  const included = new Set(names);
  return names.flatMap((from) => (topology.services[from].depends_on || [])
    .filter((to) => included.has(to)).map((to) => ({ from, to })));
}

/** Mọi dịch vụ cần tới name, trực tiếp hoặc qua dịch vụ khác: phạm vi có thể bị ảnh hưởng nếu name hỏng. */
export function dependents(topology, name) {
  const found = new Set();
  const queue = [name];
  while (queue.length) {
    const current = queue.shift();
    for (const [other, service] of Object.entries(topology.services)) {
      if ((service.depends_on || []).includes(current) && !found.has(other) && other !== name) {
        found.add(other);
        queue.push(other);
      }
    }
  }
  return [...found];
}

/** Đường ngắn nhất theo depends_on, ví dụ ["demo-web", "demo-app", "demo-db"]; null nếu không nối được. */
export function dependencyPath(topology, from, to) {
  const queue = [[from]];
  const seen = new Set([from]);
  while (queue.length) {
    const path = queue.shift();
    const last = path[path.length - 1];
    if (last === to) return path;
    for (const next of topology?.services[last]?.depends_on || []) {
      if (!seen.has(next)) { seen.add(next); queue.push([...path, next]); }
    }
  }
  return null;
}

/**
 * Dùng tạm khi backend không trả topology: dựng danh sách máy và dịch vụ từ nhãn của target.
 * Không có depends_on, vì quan hệ phụ thuộc chỉ được lấy từ topology.yml.
 */
export function topologyFromTargets(targets) {
  const topology = { hosts: {}, services: {}, fallback: true };
  for (const { labels } of targets) {
    if (!labels.host || !labels.service) continue;
    const host = (topology.hosts[labels.host] ||= { zone: labels.zone, rack: labels.rack, monitoring: labels.tier === 'monitoring' });
    host.monitoring &&= labels.tier === 'monitoring';
    const service = topology.services[labels.service];
    if (!service) topology.services[labels.service] = { host: labels.host, tier: labels.tier, depends_on: [] };
    else if (service.host && service.host !== labels.host) {
      topology.services[labels.service] = { hosts: [service.host, labels.host], tier: labels.tier, depends_on: [] };
    }
  }
  return topology;
}

// ---------- Cảnh báo ----------

export const ALERT_TITLES = {
  EndpointDown: (l) => `${l.service || l.instance} không phản hồi`,
  ExporterDown: (l) => `Mất số đo từ ${l.service || l.job}${l.host ? ` trên ${l.host}` : ''}`,
  HostHighCpu: (l) => `CPU cao trên ${l.host}`,
  HostHighMemory: (l) => `RAM cao trên ${l.host}`,
  HostDiskAlmostFull: (l) => `Ổ đĩa gần đầy trên ${l.host}${l.mountpoint ? ` (${l.mountpoint})` : ''}`,
  Watchdog: () => 'Tín hiệu sống của hệ thống giám sát',
  PrometheusTargetMissing: (l) => `Prometheus mất hết target của ${l.job}`,
  PrometheusNotificationErrors: () => 'Prometheus không gửi được cảnh báo tới Alertmanager',
  AlertmanagerNotificationsFailed: () => 'Alertmanager gửi thông báo thất bại',
  StackConfigReloadFailed: (l) => `${l.service || 'Hệ thống giám sát'} nạp cấu hình thất bại`,
};

export function alertTitle(labels) {
  const build = ALERT_TITLES[labels.alertname];
  return build ? build(labels) : labels.alertname || 'Cảnh báo không tên';
}

const labelKey = (labels) => JSON.stringify(Object.entries(labels).sort(([a], [b]) => (a < b ? -1 : 1)));

/**
 * Ghép cảnh báo của Prometheus (biết cả loại đang chờ xác nhận và giá trị đo) với Alertmanager
 * (biết mã fingerprint và việc bị tắt tiếng). Một nguồn hỏng thì dùng nguồn còn lại.
 *
 * Hai mốc khác nhau, không được lẫn:
 *   since    lúc điều kiện bắt đầu đúng (activeAt của Prometheus), trước khi hết thời gian "for"
 *   firedAt  lúc cảnh báo thật sự kích hoạt (startsAt của Alertmanager), khớp với t_firing ở backend
 */
export function mergeAlerts(fromPrometheus, fromAlertmanager) {
  const merged = new Map();
  for (const a of fromPrometheus || []) {
    merged.set(labelKey(a.labels), {
      labels: a.labels, annotations: a.annotations || {}, state: a.state,
      since: parseTime(a.activeAt), firedAt: null, value: Number(a.value), fingerprint: null, muted: false,
    });
  }
  for (const a of fromAlertmanager || []) {
    const key = labelKey(a.labels);
    const known = merged.get(key);
    const muted = a.status?.state === 'suppressed';
    if (known) {
      known.fingerprint = a.fingerprint;
      known.muted = muted;
      if (known.state === 'firing') known.firedAt = parseTime(a.startsAt);
    } else if (!fromPrometheus) {
      merged.set(key, {
        labels: a.labels, annotations: a.annotations || {}, state: 'firing',
        since: null, firedAt: parseTime(a.startsAt), value: null, fingerprint: a.fingerprint, muted,
      });
    }
  }
  const rank = { critical: 0, warning: 1 };
  return [...merged.values()].sort((a, b) =>
    Number(a.state === 'pending') - Number(b.state === 'pending')
    || (rank[a.labels.severity] ?? 2) - (rank[b.labels.severity] ?? 2)
    || (b.firedAt || b.since || 0) - (a.firedAt || a.since || 0));
}

// ---------- Sự cố ----------

const nameOf = (entity) => entity.slice(entity.indexOf(':') + 1);

function rootTitle(root, row) {
  const labels = row?.labels || { alertname: root.alertname };
  const name = nameOf(root.entity);
  switch (root.kind) {
    case 'service_down': return `${name} không phản hồi`;
    case 'host_unreachable': return `Không liên lạc được ${name}`;
    case 'exporter_down': return `Mất số đo từ ${name}`;
    default: return alertTitle({ service: root.entity.startsWith('service:') ? name : undefined, ...labels });
  }
}

/** Câu tóm tắt một sự cố: "demo-app không phản hồi, kéo theo demo-web". */
export function incidentTitle(incident, rowsById = new Map()) {
  const titles = [...new Set(incident.roots.map((r) => rootTitle(r, rowsById.get(r.alert_id))))];
  const main = titles.length > 1 ? `${titles.length} nguyên nhân có thể: ${list(titles)}` : titles[0] || `Sự cố ${incident.incident_id}`;
  return incident.affected_observed.length ? `${main}, kéo theo ${list(incident.affected_observed)}` : main;
}

/**
 * Vì sao bộ tương quan kết luận như vậy, viết theo luật R1, R2 của engine.py.
 * R1 đi qua nhiều bậc thì kể đủ các bậc: không được viết như thể có cạnh nối thẳng (BRL-18-01).
 */
export function explainLink(link, topology) {
  const effect = nameOf(link.entity);
  const cause = nameOf(link.by);
  if (link.rule === 'R1') {
    const path = dependencyPath(topology, effect, cause) || [effect, cause];
    const steps = path.slice(1).map((name, i) => `${path[i]} cần ${name}`);
    return `${list(steps)} (khai báo trong topology.yml), nên cảnh báo của ${effect} được giải thích bởi ${cause}.`;
  }
  if (link.kind === 'service_down') {
    return `${effect} chạy trên ${cause} hoặc cần dịch vụ trên máy này, nên ngừng phản hồi khi ${cause} mất liên lạc.`;
  }
  return `Tín hiệu này thuộc ${cause}, nên mất theo máy.`;
}

export function explainConfidence(incident) {
  if (incident.confidence === 'high') {
    return incident.explained.length ? 'Mọi cảnh báo trong sự cố đều được giải thích bởi một gốc duy nhất.'
      : 'Chỉ có một cảnh báo và nó chỉ thẳng vào một máy hoặc dịch vụ có trong topology.';
  }
  const kinds = new Set(incident.roots.map((r) => r.kind));
  if (new Set(incident.roots.map((r) => r.entity + r.alertname)).size > 1) return 'Có nhiều cảnh báo không giải thích được lẫn nhau, nên chưa chọn được một gốc.';
  if (kinds.has('exporter_down')) return 'Chỉ mất số đo từ một exporter; có thể exporter hỏng chứ không phải máy hỏng.';
  if (kinds.has('unmapped')) return 'Cảnh báo không khớp máy hoặc dịch vụ nào trong topology.';
  return 'Bằng chứng còn ít.';
}

/**
 * Gắn thêm thông tin để hiển thị cho từng sự cố.
 * activeFingerprints: Set mã cảnh báo Alertmanager đang giữ, hoặc null nếu không đọc được Alertmanager.
 * unmatchedSince: Map incident_id -> lúc bắt đầu thấy sự cố mở mà Alertmanager không còn cảnh báo (hàm này cập nhật).
 */
export function enrichIncidents(incidents, rows, activeFingerprints, unmatchedSince, nowMs) {
  const rowsById = new Map((rows || []).map((r) => [r.id, r]));
  return incidents.map((incident) => {
    const alerts = incident.alert_ids.map((id) => rowsById.get(id)).filter(Boolean);
    const openedAt = parseTime(incident.opened_at);
    const resolvedAt = parseTime(incident.resolved_at);
    let stuck = false;
    if (incident.state === 'open' && activeFingerprints && alerts.length === incident.alert_ids.length) {
      const matched = alerts.some((a) => a.status === 'firing' && activeFingerprints.has(a.fingerprint));
      if (matched) unmatchedSince.delete(incident.incident_id);
      else {
        if (!unmatchedSince.has(incident.incident_id)) unmatchedSince.set(incident.incident_id, nowMs);
        const silent = (nowMs - parseTime(incident.updated_at)) / 1000;
        stuck = silent > REPEAT_SECONDS || (nowMs - unmatchedSince.get(incident.incident_id)) / 1000 > STUCK_AFTER_SECONDS;
      }
    }
    return {
      ...incident,
      title: incidentTitle(incident, rowsById),
      alerts, openedAt, resolvedAt, stuck,
      seconds: ((resolvedAt ?? nowMs) - openedAt) / 1000,
      severity: alerts.some((a) => a.severity === 'critical') || !alerts.length ? 'critical' : 'warning',
    };
  });
}

// ---------- Trạng thái dịch vụ ----------

/**
 * Trạng thái từng dịch vụ có probe, cộng vai trò trong sự cố đang mở.
 * up: true/false/null (null = không có số đo, KHÔNG phải là hỏng).
 * role: 'root' | 'affected' | 'potential' | null
 */
export function serviceStates({ probes, latency, codes, incidents }) {
  const states = new Map();
  for (const p of probes || []) {
    const { service, host, instance } = p.labels;
    states.set(service, { service, host, instance, up: p.value === null ? null : p.value >= 1, latency: null, code: null, role: null, incidentId: null });
  }
  for (const l of latency || []) if (states.has(l.labels.service)) states.get(l.labels.service).latency = l.value;
  for (const c of codes || []) if (states.has(c.labels.service)) states.get(c.labels.service).code = c.value;

  const assign = (service, role, incident) => {
    if (!states.has(service)) states.set(service, { service, host: null, instance: null, up: null, latency: null, code: null, role: null, incidentId: null });
    const s = states.get(service);
    if (!s.role) Object.assign(s, { role, incidentId: incident.incident_id });
  };
  const open = (incidents || []).filter((i) => i.state === 'open' && !i.stuck);
  for (const i of open) for (const r of i.roots) if (r.entity.startsWith('service:')) assign(nameOf(r.entity), 'root', i);
  for (const i of open) for (const name of i.affected_observed) assign(name, 'affected', i);
  for (const i of open) for (const name of i.affected_potential) assign(name, 'potential', i);
  return states;
}

export const SERVICE_WORDS = {
  root: 'Gốc nghi ngờ', affected: 'Bị ảnh hưởng', potential: 'Có nguy cơ', down: 'Không phản hồi', up: 'Phản hồi', none: 'Không có số đo',
  clear: 'Không có cảnh báo', // chỉ dùng khi xem lại sự cố đã đóng
};

/** Trạng thái để tô màu và ghi chữ của một dịch vụ. */
export function serviceWord(s) {
  if (!s) return 'none';
  if (s.word) return s.word;
  if (s.role === 'root' || s.role === 'affected') return s.role;
  if (s.up === false) return 'down';
  if (s.role === 'potential') return 'potential';
  return s.up === null ? 'none' : 'up';
}

export const WORD_LEVEL = { root: 'critical', affected: 'warning', potential: 'watch', down: 'critical', up: 'ok', none: 'unknown', clear: 'ok' };

/**
 * Trạng thái một dịch vụ tại một máy, [mức, chữ]. Có probe thì theo probe; không thì theo target của nó.
 * Target mất số đo không có nghĩa là dịch vụ đã dừng (BRL-08-01).
 */
export function placeState({ services, targets }, host, name) {
  const probed = services.get(name);
  if (probed && probed.host === host) {
    const word = serviceWord(probed);
    return [WORD_LEVEL[word], SERVICE_WORDS[word]];
  }
  const target = (targets || []).find((t) => t.labels.host === host && t.labels.service === name && !t.labels.job.startsWith('blackbox-'));
  if (!target) return ['unknown', 'Không có số đo'];
  return target.health === 'up' ? ['ok', 'Có số đo'] : ['critical', 'Không lấy được số đo'];
}

// ---------- Máy ----------

export function hostStates({ topology, targets, incidents }) {
  const states = new Map();
  for (const [host, info] of Object.entries(topology.hosts)) {
    const own = (targets || []).filter((t) => t.labels.host === host && !t.labels.job.startsWith('blackbox-'));
    const node = own.find((t) => t.labels.job === 'node');
    const root = (incidents || []).find((i) => i.state === 'open' && !i.stuck && i.roots.some((r) => r.entity === `host:${host}`));
    states.set(host, {
      host, ...info, targets: own,
      hasNode: Boolean(node) || !info.monitoring,
      // up=0 chỉ nói rằng không lấy được số đo, không kết luận máy tắt (BRL-08-01).
      reachable: node ? node.health === 'up' : info.monitoring ? own.some((t) => t.health === 'up') || (own.length ? false : null) : null,
      incident: root || null,
    });
  }
  return states;
}

/** Máy logic chạy chung máy ảo với máy nào (monitoring-01 và host-01 cùng ở vm1). */
export function sharesMachineWith(topology, host) {
  const vm = topology.hosts[host]?.vm;
  return vm ? Object.keys(topology.hosts).filter((other) => other !== host && topology.hosts[other].vm === vm) : [];
}

// ---------- Kết luận chung ----------

/**
 * Câu trạng thái ở đầu trang Tổng quan.
 * Nguyên tắc: mất nguồn dữ liệu thì nói là không biết, không bao giờ báo bình thường (BRL-15-01).
 */
export function summarize({ health, alerts, incidents, services, targets, watchdog, nowMs }) {
  const down = Object.entries(health).filter(([, h]) => h.ok === false).map(([key]) => key);
  const open = (incidents || []).filter((i) => i.state === 'open');
  const real = open.filter((i) => !i.stuck);
  const stuck = open.filter((i) => i.stuck);
  const firing = (alerts || []).filter((a) => a.state === 'firing' && !isWatchdog(a.labels) && !a.muted);
  const pending = (alerts || []).filter((a) => a.state === 'pending');
  const noAnswer = [...(services?.values() || [])].filter((s) => s.up === false);
  const badTargets = (targets || []).filter((t) => t.health !== 'up');

  const result = (level, headline, detail, link = null) => ({ level, headline, detail, link, firing: firing.length, pending: pending.length, open: real.length });

  if (health.prometheus.ok === null) return result('unknown', 'Đang đọc trạng thái hệ thống', 'Lần đọc đầu tiên mất một hai giây.');

  if (health.prometheus.ok === false) {
    const last = health.prometheus.lastOk;
    return result('unknown', 'Mất kết nối tới Prometheus, chưa biết trạng thái hệ thống',
      last ? `Số đo trên màn hình dừng ở ${duration((nowMs - last) / 1000)} trước. Kiểm bằng: docker compose ps prometheus`
        : 'Chưa đọc được số đo nào. Kiểm bằng: docker compose ps prometheus');
  }

  if (real.length) {
    const worst = [...real].sort((a, b) => Number(b.severity === 'critical') - Number(a.severity === 'critical') || b.openedAt - a.openedAt)[0];
    const others = real.length > 1 ? ` Còn ${real.length - 1} sự cố khác đang mở.` : '';
    return result(worst.severity, worst.title,
      `Sự cố ${worst.incident_id}, mở ${duration(worst.seconds)} trước, gom ${worst.alert_ids.length} cảnh báo.${others}`, `/su-co/${worst.incident_id}`);
  }

  if (firing.length) {
    const critical = firing.find((a) => a.labels.severity === 'critical');
    const first = critical || firing[0];
    return result(critical ? 'critical' : 'warning', alertTitle(first.labels),
      down.includes('backend') ? 'Không đọc được backend nên chưa có kết luận nguyên nhân.' : 'Cảnh báo vừa kích hoạt, backend đang chờ nhận để gom thành sự cố.', '/canh-bao');
  }

  if (noAnswer.length || pending.length) {
    const what = noAnswer.length ? `${list(noAnswer.map((s) => s.service))} không phản hồi` : list([...new Set(pending.map((a) => alertTitle(a.labels)))].slice(0, 2));
    return result('watch', what, 'Đang chờ xác nhận: lỗi phải kéo dài đủ thời gian trong luật thì mới thành cảnh báo.', '/canh-bao');
  }

  if (down.length) {
    const names = { alertmanager: 'Alertmanager', backend: 'backend', watchdog: 'Watchdog trên VM2' };
    return result('watch', `Không đọc được ${list(down.map((k) => names[k] || k))}`,
      down.includes('backend') || down.includes('alertmanager')
        ? 'Số đo vẫn có, nhưng cảnh báo hoặc kết luận sự cố có thể đang thiếu.'
        : 'Hệ thống giám sát vẫn chạy; mất phần kiểm tra độc lập từ máy thứ hai.', '/tu-giam-sat');
  }

  if (badTargets.length) {
    return result('watch', `${badTargets.length} target chưa lấy được số đo`, list([...new Set(badTargets.map((t) => `${t.labels.job} trên ${t.labels.host}`))]), '/tu-giam-sat');
  }

  if (watchdog?.state === 'down') {
    return result('watch', 'Watchdog trên VM2 không nhận được tín hiệu', 'Đường gửi cảnh báo ra ngoài đang đứt. Xem trang Tự giám sát.', '/tu-giam-sat');
  }

  if (stuck.length) {
    return result('watch', `Sự cố ${list(stuck.map((i) => String(i.incident_id)))} có thể đang bị treo`,
      'Alertmanager không còn cảnh báo này nhưng backend chưa nhận bản báo hết. Cách xử lý: README mục 3.', `/su-co/${stuck[0].incident_id}`);
  }

  return result('ok', 'Không có sự cố', 'Mọi endpoint đang phản hồi và không có cảnh báo nào kích hoạt.');
}

// ---------- Container ----------

/** Ghép các truy vấn container thành một bảng; container mất số đo vẫn giữ dòng, giá trị là null. */
export function containerRows({ cpu, memory, rx, tx, start, seen }) {
  const rows = new Map();
  const key = (l) => `${l.host}/${l.name}`;
  const row = (l) => {
    if (!rows.has(key(l))) {
      rows.set(key(l), { host: l.host, name: l.name, service: serviceOfContainer(l.name), cpu: null, memory: null, rx: null, tx: null, start: null, lastSeen: null, live: false });
    }
    return rows.get(key(l));
  };
  for (const s of seen || []) row(s.labels).lastSeen = s.value;
  for (const [field, series] of Object.entries({ cpu, memory, rx, tx, start })) for (const s of series || []) row(s.labels)[field] = s.value;
  for (const r of rows.values()) r.live = r.memory !== null;
  return [...rows.values()];
}
