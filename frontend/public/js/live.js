// Trạng thái chung, đọc lại mỗi 5 giây và dùng ở mọi trang: sự cố, cảnh báo, endpoint, target, Watchdog.
// Vẫn chạy khi người xem bấm tạm dừng: tạm dừng chỉ giữ yên biểu đồ, không được giấu sự cố mới.

import * as api from './api.js';
import { NOW } from './catalog.js';
import * as model from './model.js';

const FAST_MS = 5000;
const SLOW_EVERY = 6; // topology, luật: đọc lại mỗi 30 giây

export const live = {
  ready: false,       // đã đọc xong lượt đầu
  updatedAt: null,
  topology: null,
  rules: [],          // nhóm luật của Prometheus
  alerts: [],         // cảnh báo chờ xác nhận và đang kích hoạt, đã ghép hai nguồn
  history: null,      // các đợt cảnh báo backend đã lưu; null = chưa đọc được
  incidents: null,
  services: new Map(),
  hosts: new Map(),
  targets: null,
  watchdog: null,
  summary: { level: 'unknown', headline: 'Đang đọc trạng thái hệ thống', detail: '', link: null, firing: 0, pending: 0, open: 0 },
};

const listeners = new Set();
export function onLive(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const unmatchedSince = new Map();
let round = 0;

const settled = async (promise) => {
  try { return await promise; } catch { return null; } // lỗi đã được ghi vào api.health
};

async function refresh() {
  const slow = round % SLOW_EVERY === 0 || !live.topology || live.topology.fallback || !live.rules.length;
  round++;
  const [promAlerts, amAlerts, incidents, history, probes, latency, codes, targets, watchdog, topology, rules] = await Promise.all([
    settled(api.promAlerts()),
    settled(api.activeAlerts()),
    settled(api.incidents()),
    settled(api.alertHistory()),
    settled(api.query(NOW.probeUp)),
    settled(api.query(NOW.probeLatency)),
    settled(api.query(NOW.probeCode)),
    settled(api.targets()),
    settled(api.watchdogStatus()),
    slow ? settled(api.topology()) : null,
    slow ? settled(api.rules()) : null,
  ]);

  const nowMs = Date.now();
  if (topology) live.topology = topology;
  else if (!live.topology && targets) live.topology = model.topologyFromTargets(targets);
  if (rules) live.rules = rules;
  live.watchdog = watchdog;
  if (history) live.history = history;
  // Prometheus hỏng thì giữ target và endpoint cũ trên màn hình, câu trạng thái sẽ nói rõ là số cũ.
  if (targets) live.targets = targets;
  live.alerts = model.mergeAlerts(promAlerts, amAlerts);

  const active = amAlerts ? new Set(amAlerts.map((a) => a.fingerprint)) : null;
  if (incidents) live.incidents = model.enrichIncidents(incidents, history || live.history, active, unmatchedSince, nowMs);

  if (probes) live.services = model.serviceStates({ probes, latency, codes, incidents: live.incidents });
  if (live.topology) live.hosts = model.hostStates({ topology: live.topology, targets: live.targets, incidents: live.incidents });

  live.summary = model.summarize({ health: api.health, alerts: live.alerts, incidents: live.incidents, services: live.services, targets: live.targets, watchdog, nowMs });
  live.ready = true;
  live.updatedAt = nowMs;
  for (const fn of [...listeners]) fn(live);
}

let timer = null;
let running = false;
async function loop() {
  if (running) return; // lượt trước chưa xong (nguồn trả lời chậm) thì không gọi chồng
  running = true;
  try { await refresh(); } catch (error) { console.error('Không cập nhật được trạng thái chung:', error); }
  running = false;
  timer = setTimeout(loop, FAST_MS);
}

export async function refreshRulesNow() {
  const fresh = await settled(api.rules());
  if (fresh) {
    live.rules = fresh;
    for (const fn of [...listeners]) fn(live);
  }
  return fresh;
}

export async function refreshTopologyNow() {
  const fresh = await settled(api.topology());
  if (fresh) {
    live.topology = fresh;
    live.hosts = model.hostStates({ topology: live.topology, targets: live.targets, incidents: live.incidents });
    for (const fn of [...listeners]) fn(live);
  }
  return fresh;
}

export function startLive() {
  loop();
  // Quay lại tab sau một lúc thì đọc ngay, không chờ hết nhịp (trình duyệt làm chậm tab nền).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - (live.updatedAt || 0) > FAST_MS) {
      clearTimeout(timer);
      loop();
    }
  });
}

/** Ngưỡng của một luật, ví dụ HostHighCpu -> 80. null nếu chưa đọc được luật. */
export function ruleThreshold(ruleName, splitThreshold) {
  for (const group of live.rules) {
    const rule = group.rules.find((r) => r.name === ruleName);
    if (rule) return splitThreshold(rule.query)?.threshold ?? null;
  }
  return null;
}
