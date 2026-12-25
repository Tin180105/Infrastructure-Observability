// Gọi API của Prometheus, Alertmanager, backend và Watchdog qua nginx (frontend/nginx.conf).
// Giao diện chỉ ĐỌC: nginx chỉ cho GET vào đúng các đường dẫn dùng ở đây.

const TIMEOUT_MS = 8000;

export const SOURCES = {
  prometheus: { name: 'Prometheus', base: 'api/prometheus/' },
  alertmanager: { name: 'Alertmanager', base: 'api/alertmanager/' },
  backend: { name: 'Backend', base: 'api/backend/' },
  watchdog: { name: 'Watchdog trên VM2', base: 'api/watchdog/' },
};

/**
 * Tình trạng từng nguồn, cập nhật theo mỗi lần gọi.
 * ok: true/false/null (chưa gọi lần nào); lastOk: lần cuối đọc được (ms); error: lý do lần hỏng gần nhất.
 */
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
  /** unreachable: nguồn không trả lời. Ngược lại là nguồn trả lời nhưng từ chối yêu cầu. */
  constructor(message, { source, status = 0, unreachable = false } = {}) {
    super(message);
    this.source = source;
    this.status = status;
    this.unreachable = unreachable;
  }
}

async function getJson(source, path, params, signal) {
  const search = params ? `?${new URLSearchParams(params)}` : '';
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const { name, base } = SOURCES[source];
  let response;
  try {
    response = await fetch(`${base}${path}${search}`, {
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // trang đã đóng, không phải lỗi của nguồn
    const reason = timeout.aborted ? `${name} không trả lời trong ${TIMEOUT_MS / 1000} giây` : `Không gọi được ${name}`;
    report(source, false, reason);
    throw new ApiError(reason, { source, unreachable: true });
  }

  let body = null;
  try { body = await response.json(); } catch { /* nginx trả HTML khi nguồn không chạy */ }

  // 502/504 do nginx trả khi không nối được; 5xx không có JSON cũng coi như nguồn hỏng.
  if (response.status >= 500 && (body === null || response.status === 502 || response.status === 504)) {
    const reason = `Không nối được ${name}`;
    report(source, false, reason);
    throw new ApiError(reason, { source, status: response.status, unreachable: true });
  }
  if (body === null) {
    const reason = `${name} trả dữ liệu không đọc được`;
    report(source, false, reason);
    throw new ApiError(reason, { source, status: response.status });
  }
  report(source, true);
  if (!response.ok) {
    const detail = body.error || body.detail || `HTTP ${response.status}`;
    throw new ApiError(typeof detail === 'string' ? detail : JSON.stringify(detail), { source, status: response.status });
  }
  return body;
}

// ---------- Prometheus ----------

function toNumber(raw) {
  const v = Number(raw);
  return Number.isFinite(v) ? v : null; // NaN, +Inf của Prometheus: coi là không có số
}

/** Truy vấn tức thời. Trả [{ labels, value, time }]. */
export async function query(expr, { signal, time } = {}) {
  const params = { query: expr };
  if (time) params.time = time;
  const { data } = await getJson('prometheus', 'api/v1/query', params, signal);
  if (data.resultType === 'scalar') return [{ labels: {}, time: data.result[0], value: toNumber(data.result[1]) }];
  if (data.resultType !== 'vector') throw new ApiError(`Kết quả kiểu ${data.resultType} không vẽ được`, { source: 'prometheus' });
  return data.result.map((r) => ({ labels: r.metric, time: r.value[0], value: toNumber(r.value[1]) }));
}

/** Truy vấn theo khoảng. Trả [{ labels, points: [[giây, số], ...] }]. */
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

/** Tên, loại và lời giải thích của mọi metric đang có. Trả [{ name, type, help }]. */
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

export const watchdogStatus = (options = {}) => getJson('watchdog', 'status', null, options.signal);
