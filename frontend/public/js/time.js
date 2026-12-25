// Khoảng thời gian xem và vạch chia trục. Hàm thuần, có test ở frontend/tests/time.test.mjs.

export const SCRAPE_SECONDS = 15; // scrape_interval trong infra/prometheus/prometheus.yml
export const RETENTION_SECONDS = 15 * 86400; // --storage.tsdb.retention.time trong docker-compose.yml

/** Các khoảng chọn nhanh: [mã trên URL, số giây, chữ hiện]. */
export const RANGES = [
  ['5m', 300, '5 phút'],
  ['15m', 900, '15 phút'],
  ['30m', 1800, '30 phút'],
  ['1h', 3600, '1 giờ'],
  ['3h', 10800, '3 giờ'],
  ['6h', 21600, '6 giờ'],
  ['12h', 43200, '12 giờ'],
  ['24h', 86400, '24 giờ'],
  ['2d', 172800, '2 ngày'],
  ['7d', 604800, '7 ngày'],
];

export const DEFAULT_RANGE = '15m';
const rangeSeconds = (code) => (RANGES.find(([c]) => c === code) || RANGES[1])[1];
export const rangeLabel = (code) => (RANGES.find(([c]) => c === code) || RANGES[1])[2];

/**
 * Bước lấy mẫu cho truy vấn: khoảng 240 điểm, là bội của chu kỳ scrape,
 * không nhỏ hơn chu kỳ scrape vì Prometheus không có dữ liệu dày hơn thế.
 */
export function stepFor(seconds, points = 240) {
  const raw = seconds / points / SCRAPE_SECONDS;
  return Math.max(1, Math.ceil(raw)) * SCRAPE_SECONDS;
}

/**
 * Cửa sổ cho rate(): tối thiểu 4 chu kỳ scrape (bằng [1m] trong alerts.yml), và không nhỏ hơn
 * bước lấy mẫu để không bỏ sót đoạn dữ liệu nằm giữa hai điểm vẽ.
 */
export function rateWindow(step) {
  return Math.max(4 * SCRAPE_SECONDS, step + SCRAPE_SECONDS);
}

/** Cửa sổ xem hiện tại, tính bằng giây epoch, canh theo bước để các điểm vẽ không bị trôi. */
export function windowOf(state, nowMs) {
  if (state.from && state.to) {
    const step = stepFor(state.to - state.from);
    return { start: state.from, end: state.to, step };
  }
  const seconds = rangeSeconds(state.range);
  const step = stepFor(seconds);
  const end = Math.floor(nowMs / 1000 / step) * step;
  return { start: end - seconds, end, step };
}

/** Kiểm khoảng tự chọn (FC-16: from < to, nằm trong thời gian lưu). Trả câu lỗi hoặc null. */
export function checkCustomRange(fromSec, toSec, nowSec) {
  if (!Number.isFinite(fromSec) || !Number.isFinite(toSec)) return 'Chọn đủ thời điểm bắt đầu và kết thúc.';
  if (fromSec >= toSec) return 'Thời điểm bắt đầu phải trước thời điểm kết thúc.';
  if (toSec - fromSec < 60) return 'Khoảng xem tối thiểu là 1 phút.';
  if (fromSec > nowSec) return 'Thời điểm bắt đầu nằm trong tương lai.';
  if (toSec < nowSec - RETENTION_SECONDS) return 'Prometheus chỉ lưu 15 ngày, khoảng này không còn dữ liệu.';
  return null;
}

// ---------- Vạch chia trục thời gian ----------

const TICK_STEPS = [15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400, 172800, 604800];

/** Các mốc tròn trong [start, end] (giây), tối đa maxTicks mốc. offset: lệch múi giờ theo giây. */
export function timeTicks(start, end, maxTicks, offset = 0) {
  const span = end - start;
  const step = TICK_STEPS.find((t) => span / t <= maxTicks) || TICK_STEPS[TICK_STEPS.length - 1];
  const ticks = [];
  for (let t = Math.ceil((start + offset) / step) * step - offset; t <= end; t += step) ticks.push(t);
  return { step, ticks };
}

// ---------- Vạch chia trục giá trị ----------

/** Mốc tròn cho trục y, bắt đầu từ 0. base 1024 cho dung lượng, 10 cho phần còn lại. */
export function valueTicks(max, count = 4, base = 10) {
  if (!(max > 0)) return [0, 1];
  let unit = 1;
  if (base === 1024) while (max / unit >= 1024) unit *= 1024;
  const scaled = max / unit;
  const magnitude = 10 ** Math.floor(Math.log10(scaled / count));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => scaled / candidate <= count) || 10 * magnitude;
  const ticks = [];
  for (let i = 0; i <= Math.ceil(scaled / step - 1e-9); i++) ticks.push(+(i * step).toPrecision(12) * unit);
  return ticks;
}
