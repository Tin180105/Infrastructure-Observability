// Gọi API của Prometheus, Alertmanager, backend và Watchdog qua nginx (frontend/nginx.conf).

const TIMEOUT_MS = 8000;

export const SOURCES = {
  prometheus: { name: 'Prometheus', base: 'api/prometheus/' },
  alertmanager: { name: 'Alertmanager', base: 'api/alertmanager/' },
  backend: { name: 'Backend', base: 'api/backend/' },
  watchdog: { name: 'Watchdog trên VM2', base: 'api/watchdog/' },
};

export const health = Object.fromEntries(
  Object.keys(SOURCES).map((key) => [key, { ok: null, lastOk: null, error: null }]),
);

const healthListeners = new Set();
export function onHealth(fn) {
  healthListeners.add(fn);
  return () => healthListeners.delete(fn);
}

function report(source, ok, error = null) {
  const h = health[source];
  const changed = h.ok !== ok;
  h.ok = ok;
  h.error = error;
  if (ok) h.lastOk = Date.now();
  if (changed) for (const fn of [...healthListeners]) fn(source);
}

export class ApiError extends Error {
  constructor(message, { source, status = 0, unreachable = false } = {}) {
    super(message);
    this.source = source;
    this.status = status;
    this.unreachable = unreachable;
  }
}

function authToken() {
  try { return localStorage.getItem('ims.token') || ''; } catch { return ''; }
}

async function requestJson(source, path, { method = 'GET', params = null, body = undefined, signal = null } = {}) {
  const search = params ? `?${new URLSearchParams(params)}` : '';
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const { name, base } = SOURCES[source];
  const headers = {};
  const token = source === 'backend' ? authToken() : '';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${base}${path}${search}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    const reason = timeout.aborted ? `${name} không trả lời trong ${TIMEOUT_MS / 1000} giây` : `Không gọi được ${name}`;
    report(source, false, reason);
    throw new ApiError(reason, { source, unreachable: true });
  }

  let data = null;
  try { data = await response.json(); } catch { /* non-json */ }

  if (response.status >= 500 && (data === null || response.status === 502 || response.status === 504)) {
    const reason = `Không nối được ${name}`;
    report(source, false, reason);
    throw new ApiError(reason, { source, status: response.status, unreachable: true });
  }
  if (data === null) {
    const reason = `${name} trả dữ liệu không đọc được`;
    report(source, false, reason);
    throw new ApiError(reason, { source, status: response.status });
  }
  report(source, true);
  if (!response.ok) {
    const detail = data.error || data.detail || `HTTP ${response.status}`;
    throw new ApiError(typeof detail === 'string' ? detail : JSON.stringify(detail), { source, status: response.status });
  }
  return data;
}

const getJson = (source, path, params, signal) => requestJson(source, path, { method: 'GET', params, signal });

// ---------- Prometheus ----------

function toNumber(raw) {
  const v = Number(raw);
  return Number.isFinite(v) ? v : null;
}

export async function query(expr, { signal, time } = {}) {
  const params = { query: expr };
  if (time) params.time = time;
  const { data } = await getJson('prometheus', 'api/v1/query', params, signal);
  if (data.resultType === 'scalar') return [{ labels: {}, time: data.result[0], value: toNumber(data.result[1]) }];
  if (data.resultType !== 'vector') throw new ApiError(`Kết quả kiểu ${data.resultType} không vẽ được`, { source: 'prometheus' });
  return data.result.map((r) => ({ labels: r.metric, time: r.value[0], value: toNumber(r.value[1]) }));
}

export async function queryRange(expr, { start, end, step }, { signal } = {}) {
  const { data } = await getJson('prometheus', 'api/v1/query_range', { query: expr, start, end, step }, signal);
  return data.result.map((r) => ({ labels: r.metric, points: r.values.map(([t, v]) => [t, toNumber(v)]) }));
}

export const rules = async (options = {}) =>
  (await getJson('prometheus', 'api/v1/rules', { type: 'alert' }, options.signal)).data.groups;

export const promAlerts = async (options = {}) =>
  (await getJson('prometheus', 'api/v1/alerts', null, options.signal)).data.alerts;

export const targets = async (options = {}) =>
  (await getJson('prometheus', 'api/v1/targets', { state: 'active' }, options.signal)).data.activeTargets;

export async function metricNames(options = {}) {
  const { data } = await getJson('prometheus', 'api/v1/metadata', null, options.signal);
  return Object.entries(data).map(([name, [info]]) => ({ name, type: info.type, help: info.help })).sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- Alertmanager, backend, Watchdog ----------

export const activeAlerts = (options = {}) => getJson('alertmanager', 'api/v2/alerts', null, options.signal);

export const incidents = (options = {}) => getJson('backend', 'incidents', { limit: options.limit || 100 }, options.signal);
export const alertHistory = (options = {}) => getJson('backend', 'alerts', { limit: options.limit || 300 }, options.signal);
export const backendHealth = (options = {}) => getJson('backend', 'health', null, options.signal);
export const topology = (options = {}) => getJson('backend', 'topology', null, options.signal);

// ---------- RBAC & Auth (SQLite backend) ----------

export const permissionsCatalog = (options = {}) => getJson('backend', 'permissions', null, options.signal);
export const rolesMatrix = (options = {}) => getJson('backend', 'roles', null, options.signal);
export const authMe = (options = {}) => getJson('backend', 'auth/me', null, options.signal);
export const listUsersApi = (options = {}) => getJson('backend', 'users', null, options.signal);
export const listAuditLogsApi = (options = {}) => getJson('backend', 'audit-logs', { limit: options.limit || 100 }, options.signal);

export const authLogin = (username, password) =>
  requestJson('backend', 'auth/login', { method: 'POST', body: { username, password } });
export const authLogout = () =>
  requestJson('backend', 'auth/logout', { method: 'POST' });
export const updateProfileApi = (payload) =>
  requestJson('backend', 'auth/profile', { method: 'PATCH', body: payload });
export const changeOwnPasswordApi = (old_password, new_password) =>
  requestJson('backend', 'auth/change-password', { method: 'POST', body: { old_password, new_password } });
export const createUserApi = (payload) =>
  requestJson('backend', 'users', { method: 'POST', body: payload });
export const updateUserApi = (id, payload) =>
  requestJson('backend', `users/${id}`, { method: 'PATCH', body: payload });
export const deleteUserApi = (id) =>
  requestJson('backend', `users/${id}`, { method: 'DELETE' });
export const ackAlertApi = (alertId, note = '') =>
  requestJson('backend', `alerts/${alertId}/ack`, { method: 'POST', body: { note } });

export const listAlertRulesApi = (options = {}) =>
  getJson('backend', 'alert-rules', null, options.signal);
export const createAlertRuleApi = (payload) =>
  requestJson('backend', 'alert-rules', { method: 'POST', body: payload });
export const updateAlertRuleApi = (ruleName, payload) =>
  requestJson('backend', `alert-rules/${encodeURIComponent(ruleName)}`, { method: 'PATCH', body: payload });
export const deleteAlertRuleApi = (ruleName) =>
  requestJson('backend', `alert-rules/${encodeURIComponent(ruleName)}`, { method: 'DELETE' });

export const createHostApi = (payload) =>
  requestJson('backend', 'hosts', { method: 'POST', body: payload });
export const deleteHostApi = (hostName) =>
  requestJson('backend', `hosts/${encodeURIComponent(hostName)}`, { method: 'DELETE' });

export const watchdogStatus = (options = {}) => getJson('watchdog', 'status', null, options.signal);
