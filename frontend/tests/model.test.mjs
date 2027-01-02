import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  STUCK_AFTER_SECONDS, alertTitle, appServices, containerRows, dependencyColumns, dependencyEdges, dependencyPath, dependents,
  enrichIncidents, explainConfidence, explainLink, hostOrder, hostStates, incidentTitle, mergeAlerts, placeState, serviceStates,
  serviceWord, sharesMachineWith, summarize, topologyFromTargets,
} from '../public/js/model.js';

const T0 = Date.parse('2026-12-25T07:44:00Z');
const at = (seconds) => new Date(T0 + seconds * 1000).toISOString();

const topology = {
  hosts: {
    'monitoring-01': { zone: 'zone-a', rack: 'rack-01', vm: 'vm1', monitoring: true },
    'host-01': { zone: 'zone-a', rack: 'rack-02', vm: 'vm1' },
    'host-02': { zone: 'zone-a', rack: 'rack-03', vm: 'vm2' },
  },
  services: {
    'demo-web': { host: 'host-01', tier: 'web', depends_on: ['demo-app'] },
    'demo-app': { host: 'host-01', tier: 'application', depends_on: ['demo-db'] },
    'demo-db': { host: 'host-02', tier: 'database', depends_on: [] },
    'node-exporter': { hosts: ['host-01', 'host-02'], tier: 'infrastructure' },
    prometheus: { host: 'monitoring-01', tier: 'monitoring' },
  },
};
const APP = appServices(topology);

const down = (service, host = 'host-01') => ({ alertname: 'EndpointDown', severity: 'critical', service, host });
const row = (id, labels, firing = true) => ({
  id, labels, alertname: labels.alertname, severity: labels.severity, service: labels.service, host: labels.host,
  status: firing ? 'firing' : 'resolved', starts_at: at(8), t_notify: at(18), ends_at: firing ? null : at(68), t_resolved: firing ? null : at(78), fingerprint: `f${id}`,
});
/** Kịch bản S3: demo-app dừng, demo-web hỏng theo. */
const s3 = (firing = true) => ({
  incident_id: 5, state: firing ? 'open' : 'resolved', confidence: 'high', opened_at: at(18), updated_at: at(33), resolved_at: firing ? null : at(93), alert_ids: [5, 6],
  roots: [{ alert_id: 5, alertname: 'EndpointDown', entity: 'service:demo-app', kind: 'service_down' }],
  explained: [{ alert_id: 6, alertname: 'EndpointDown', entity: 'service:demo-web', kind: 'service_down', rule: 'R1', by: 'service:demo-app' }],
  affected_observed: ['demo-web'], affected_potential: [], hints: [],
});
const ROWS = [row(5, down('demo-app')), row(6, down('demo-web'))];
const probe = (service, value, host = 'host-01') => ({ labels: { service, host, instance: `http://${service}/health` }, value });
const healthy = () => Object.fromEntries(['prometheus', 'alertmanager', 'backend', 'watchdog'].map((k) => [k, { ok: true, lastOk: T0, error: null }]));
const upTargets = [{ labels: { job: 'node', host: 'host-01' }, health: 'up' }];

// ---------- Topology ----------

test('chuỗi phụ thuộc chỉ gồm các cạnh đã khai báo (BRL-18-01)', () => {
  assert.deepEqual(APP, ['demo-web', 'demo-app', 'demo-db']);
  assert.deepEqual(dependencyColumns(topology, APP), [['demo-web'], ['demo-app'], ['demo-db']]);
  assert.deepEqual(dependencyEdges(topology, APP), [{ from: 'demo-web', to: 'demo-app' }, { from: 'demo-app', to: 'demo-db' }]);
  assert.deepEqual(dependents(topology, 'demo-db'), ['demo-app', 'demo-web']);
  assert.deepEqual(dependents(topology, 'demo-web'), []);
  assert.deepEqual(dependencyPath(topology, 'demo-web', 'demo-db'), ['demo-web', 'demo-app', 'demo-db']);
  assert.equal(dependencyPath(topology, 'demo-db', 'demo-web'), null);
});

test('thứ tự máy cố định để mỗi máy giữ một màu; máy logic biết mình chạy chung với máy nào', () => {
  assert.deepEqual(hostOrder(topology), ['host-01', 'host-02', 'monitoring-01']);
  assert.deepEqual(sharesMachineWith(topology, 'monitoring-01'), ['host-01']);
  assert.deepEqual(sharesMachineWith(topology, 'host-02'), []);

  const withCustom = {
    ...topology,
    hosts: {
      'host-04': { zone: 'zone-a', rack: 'rack-05', vm: 'vm4', custom: true },
      'host-03': { zone: 'zone-a', rack: 'rack-04', vm: 'vm3', custom: true },
      ...topology.hosts,
    },
  };
  assert.deepEqual(hostOrder(withCustom), ['host-04', 'host-03', 'host-01', 'host-02', 'monitoring-01']);
});

test('mất backend thì dựng tạm danh sách máy từ target, không bịa quan hệ phụ thuộc', () => {
  const t = topologyFromTargets([
    { labels: { host: 'host-01', service: 'demo-app', tier: 'application', zone: 'zone-a', rack: 'rack-02' } },
    { labels: { host: 'monitoring-01', service: 'prometheus', tier: 'monitoring', zone: 'zone-a', rack: 'rack-01' } },
  ]);
  assert.equal(t.fallback, true);
  assert.equal(t.hosts['monitoring-01'].monitoring, true);
  assert.equal(t.hosts['host-01'].monitoring, false);
  assert.deepEqual(Object.values(t.services).flatMap((s) => s.depends_on), []);
});

// ---------- Cảnh báo ----------

test('không lẫn lúc điều kiện bắt đầu đúng với lúc cảnh báo kích hoạt', () => {
  const labels = down('demo-app');
  const [a] = mergeAlerts(
    [{ labels, state: 'firing', activeAt: at(-22), value: '0e+00' }],
    [{ labels, startsAt: at(8), fingerprint: 'abc', status: { state: 'active' } }],
  );
  assert.equal(a.since, T0 - 22000);
  assert.equal(a.firedAt, T0 + 8000);
  assert.equal(a.fingerprint, 'abc');
});

test('mất Prometheus thì vẫn thấy cảnh báo Alertmanager đang giữ', () => {
  const [a] = mergeAlerts(null, [{ labels: down('demo-app'), startsAt: at(8), fingerprint: 'abc', status: { state: 'suppressed' } }]);
  assert.deepEqual([a.state, a.muted, a.since, a.firedAt], ['firing', true, null, T0 + 8000]);
  // Prometheus còn sống mà không báo thì cảnh báo cũ trong Alertmanager không được tính là đang kích hoạt.
  assert.deepEqual(mergeAlerts([], [{ labels: down('demo-app'), startsAt: at(8), fingerprint: 'abc' }]), []);
});

test('cảnh báo nghiêm trọng đứng trước, loại chờ xác nhận đứng cuối', () => {
  const make = (name, severity, state) => ({ labels: { alertname: name, severity }, state, activeAt: at(0), value: '1' });
  const order = mergeAlerts([make('p', 'critical', 'pending'), make('w', 'warning', 'firing'), make('c', 'critical', 'firing')], []).map((a) => a.labels.alertname);
  assert.deepEqual(order, ['c', 'w', 'p']);
});

// ---------- Sự cố ----------

test('câu tóm tắt và lý do của sự cố S3', () => {
  const byId = new Map(ROWS.map((r) => [r.id, r]));
  assert.equal(incidentTitle(s3(), byId), 'demo-app không phản hồi, kéo theo demo-web');
  assert.equal(explainLink(s3().explained[0], topology), 'demo-web cần demo-app (khai báo trong topology.yml), nên cảnh báo của demo-web được giải thích bởi demo-app.');
  assert.match(explainConfidence(s3()), /một gốc duy nhất/);
  assert.match(explainConfidence({ ...s3(), explained: [] }), /Chỉ có một cảnh báo/);
});

test('phụ thuộc nhiều bậc thì kể đủ các bậc, không viết như có cạnh nối thẳng (BRL-18-01)', () => {
  const link = { entity: 'service:demo-web', kind: 'service_down', rule: 'R1', by: 'service:demo-db' };
  assert.match(explainLink(link, topology), /^demo-web cần demo-app và demo-app cần demo-db /);
});

test('nhiều gốc thì không chọn bừa một gốc', () => {
  const roots = [{ alert_id: 1, alertname: 'EndpointDown', entity: 'service:demo-db', kind: 'service_down' }, { alert_id: 2, alertname: 'HostHighCpu', entity: 'host:host-01', kind: 'resource_saturation' }];
  const incident = { ...s3(), confidence: 'low', roots, explained: [], affected_observed: [] };
  assert.match(incidentTitle(incident, new Map([[2, row(2, { alertname: 'HostHighCpu', severity: 'warning', host: 'host-01' })]])), /^2 nguyên nhân có thể: /);
  assert.match(explainConfidence(incident), /chưa chọn được một gốc/);
});

test('sự cố còn mở mà Alertmanager không còn cảnh báo thì coi là treo sau 120 giây', () => {
  const seen = new Map();
  const now = T0 + 60000;
  const check = (active, ms) => enrichIncidents([s3()], ROWS, active, seen, ms)[0].stuck;
  assert.equal(check(new Set(['f5', 'f6']), now), false);
  assert.equal(check(new Set(), now), false);                                       // vừa mới mất, có thể đang chờ gửi báo hết
  assert.equal(check(new Set(), now + (STUCK_AFTER_SECONDS + 1) * 1000), true);
  assert.equal(check(new Set(['f5']), now + 200000), false);                        // còn một cảnh báo thật thì không phải treo
  assert.equal(check(null, now + 900000), false);                                   // không đọc được Alertmanager thì không kết luận
  assert.equal(enrichIncidents([s3()], ROWS, new Set(), new Map(), T0 + 2 * 3600 * 1000)[0].stuck, true); // treo từ hôm trước: nhận ra ngay lần mở đầu tiên
});

// ---------- Trạng thái dịch vụ, máy ----------

test('vai trò trong sự cố lấy từ backend; hết sự cố thì trở lại trạng thái thử', () => {
  const probes = [probe('demo-web', 0), probe('demo-app', 0), probe('demo-db', 1, 'host-02')];
  const incidents = enrichIncidents([s3()], ROWS, new Set(['f5', 'f6']), new Map(), T0 + 60000);
  const words = (list) => Object.fromEntries([...serviceStates({ probes, incidents: list })].map(([name, s]) => [name, serviceWord(s)]));
  assert.deepEqual(words(incidents), { 'demo-web': 'affected', 'demo-app': 'root', 'demo-db': 'up' });
  assert.deepEqual(words([]), { 'demo-web': 'down', 'demo-app': 'down', 'demo-db': 'up' });
  const stuck = incidents.map((i) => ({ ...i, stuck: true }));
  assert.equal(words(stuck)['demo-app'], 'down'); // sự cố treo không được tô dịch vụ thành gốc lỗi
});

test('không có số đo khác với không phản hồi (BRL-11-01)', () => {
  const s = serviceStates({ probes: [probe('demo-app', null)], incidents: [] }).get('demo-app');
  assert.equal(s.up, null);
  assert.equal(serviceWord(s), 'none');
  assert.equal(serviceWord(undefined), 'none');
});

test('mất số đo của máy chỉ nói là không lấy được số đo, không nói máy tắt (BRL-08-01)', () => {
  const targets = [{ labels: { job: 'node', host: 'host-01', service: 'node-exporter' }, health: 'down' }];
  const states = hostStates({ topology, targets, incidents: [] });
  assert.equal(states.get('host-01').reachable, false);
  assert.equal(states.get('host-02').reachable, null);
  assert.deepEqual(placeState({ services: new Map(), targets }, 'host-01', 'node-exporter'), ['critical', 'Không lấy được số đo']);
  assert.deepEqual(placeState({ services: new Map(), targets }, 'host-02', 'node-exporter'), ['unknown', 'Không có số đo']);
});

test('container mất số đo vẫn giữ dòng và để trống giá trị (BRL-09-01)', () => {
  const labels = { host: 'host-01', name: 'n47-demo-app' };
  const [gone] = containerRows({ seen: [{ labels, value: 100 }], cpu: [], memory: [], rx: [], tx: [], start: [] });
  assert.deepEqual([gone.live, gone.cpu, gone.memory, gone.lastSeen, gone.service], [false, null, null, 100, 'demo-app']);
  const [here] = containerRows({ seen: [{ labels, value: 100 }], memory: [{ labels, value: 5 }] });
  assert.equal(here.live, true);
});

// ---------- Câu kết luận ----------

const summary = (changes = {}) => summarize({ health: healthy(), alerts: [], incidents: [], services: serviceStates({ probes: [probe('demo-app', 1)] }), targets: upTargets, watchdog: { state: 'up' }, nowMs: T0 + 60000, ...changes });

test('chỉ báo không có sự cố khi mọi nguồn đều đọc được (BRL-15-01)', () => {
  assert.equal(summary().level, 'ok');
  for (const source of ['alertmanager', 'backend', 'watchdog']) {
    const health = healthy();
    health[source].ok = false;
    assert.equal(summary({ health }).level, 'watch', source);
  }
  const health = healthy();
  health.prometheus.ok = false;
  const lost = summary({ health });
  assert.equal(lost.level, 'unknown');
  assert.match(lost.headline, /chưa biết trạng thái/);
  health.prometheus.ok = null;
  assert.equal(summary({ health }).level, 'unknown');
});

test('thứ tự ưu tiên: sự cố, rồi cảnh báo, rồi chờ xác nhận', () => {
  const incidents = enrichIncidents([s3()], ROWS, new Set(['f5', 'f6']), new Map(), T0 + 60000);
  const firing = [{ labels: down('demo-app'), state: 'firing', muted: false }];
  const pending = [{ labels: down('demo-app'), state: 'pending', muted: false }];
  assert.deepEqual([summary({ incidents, alerts: firing }).level, summary({ incidents }).link], ['critical', '/su-co/5']);
  assert.equal(summary({ alerts: firing }).headline, 'demo-app không phản hồi');
  assert.equal(summary({ alerts: pending }).level, 'watch');
  assert.equal(summary({ alerts: [{ labels: { alertname: 'HostHighCpu', severity: 'warning', host: 'host-01' }, state: 'firing' }] }).level, 'warning');
});

test('Watchdog luôn kích hoạt nên không bị tính là cảnh báo; target hỏng và Watchdog mất thì phải nói', () => {
  assert.equal(summary({ alerts: [{ labels: { alertname: 'Watchdog', severity: 'none' }, state: 'firing' }] }).level, 'ok');
  assert.match(summary({ targets: [{ labels: { job: 'node', host: 'host-02' }, health: 'down' }] }).headline, /1 target/);
  assert.match(summary({ watchdog: { state: 'down' } }).headline, /Watchdog/);
  const stuck = [{ ...s3(), stuck: true }];
  assert.match(summary({ incidents: stuck }).headline, /có thể đang bị treo/);
});

test('luật lạ vẫn có tên để hiện', () => {
  assert.equal(alertTitle({ alertname: 'LuatMoi' }), 'LuatMoi');
  assert.equal(alertTitle({}), 'Cảnh báo không tên');
});
