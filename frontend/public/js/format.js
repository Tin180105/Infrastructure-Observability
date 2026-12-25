// Định dạng số, đơn vị, thời gian. Hàm thuần, có test ở frontend/tests/format.test.mjs.
//
// Đơn vị theo đúng dashboard Grafana của nhóm để hai nơi ra cùng con số:
//   dung lượng (bytes)  -> KiB, MiB, GiB (bội số 1024)
//   tốc độ (Bps)        -> kB/s, MB/s    (bội số 1000)
// Dữ liệu thiếu luôn là null và hiện "–", không bao giờ thay bằng 0 (BRL-03-01, BRL-11-01).

const MISSING = '–';

const formatters = new Map();
function number(value, digits) {
  if (!formatters.has(digits)) {
    formatters.set(digits, new Intl.NumberFormat('vi-VN', {
      minimumFractionDigits: digits, maximumFractionDigits: digits,
    }));
  }
  return formatters.get(digits).format(value);
}

const axisNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 });

/** Số chữ số thập phân sao cho còn khoảng 3 chữ số có nghĩa. */
function digitsFor(value) {
  const abs = Math.abs(value);
  if (abs === 0 || abs >= 100) return 0;
  return abs >= 10 ? 1 : 2;
}

/** Đổi sang bậc đơn vị hợp lý: [số đã đổi, số chữ số thập phân, ký hiệu]. */
function scaled(value, base, units) {
  let index = 0;
  let v = value;
  while (Math.abs(v) >= base && index < units.length - 1) { v /= base; index++; }
  return [v, index === 0 ? 0 : digitsFor(v), units[index]];
}

const plainNumber = (v) => (Number.isInteger(v) ? 0 : digitsFor(v));

const BY_UNIT = {
  percent: (v) => [v, v === 0 || Math.abs(v) >= 99.95 ? 0 : Math.abs(v) < 1 ? 2 : 1, '%'],
  bytes: (v) => scaled(v, 1024, ['B', 'KiB', 'MiB', 'GiB', 'TiB']),
  Bps: (v) => scaled(v, 1000, ['B/s', 'kB/s', 'MB/s', 'GB/s']),
  seconds: (v) => {
    const abs = Math.abs(v);
    if (abs === 0) return [0, 0, 'ms'];
    if (abs < 0.001) return [v * 1e6, 0, 'µs'];
    if (abs < 1) return [v * 1e3, abs < 0.1 ? 1 : 0, 'ms'];
    return [v, digitsFor(v), 'giây'];
  },
  ops: (v) => [v, plainNumber(v), '/s'],
  count: (v) => [v, plainNumber(v), ''],
};

const missing = (value) => value === null || value === undefined || !Number.isFinite(value);
const convert = (unit, value) => (BY_UNIT[unit] || BY_UNIT.count)(value);

/** Trả [chữ số, đơn vị] để hiển thị đơn vị nhỏ hơn. Thiếu dữ liệu thì ["–", ""]. */
export function split(unit, value) {
  if (missing(value)) return [MISSING, ''];
  if (unit === 'percent' && value > 0 && value < 0.005) return ['<0,01', '%']; // có dùng, nhưng quá nhỏ: không ghi 0
  const [v, digits, symbol] = convert(unit, value);
  return [number(v, digits), symbol];
}

const join = (digits, symbol) => (!symbol ? digits : symbol === '%' || symbol === '/s' ? digits + symbol : `${digits}\u00a0${symbol}`);

/** Chuỗi liền: "11,2%", "1,24 GiB". */
export function text(unit, value) {
  return join(...split(unit, value));
}

/** Nhãn trục: vạch chia là số tròn nên viết đúng giá trị, chỉ bỏ số 0 thừa ("80%", "0,025%", "2,5 MB/s"). */
export function tick(unit, value) {
  if (missing(value)) return MISSING;
  const [v, , symbol] = convert(unit, value);
  return join(axisNumber.format(v), symbol);
}

export const integer = (value) => (Number.isFinite(value) ? number(value, 0) : MISSING);

// ---------- Khoảng thời gian ----------

/** 84 -> "1 phút 24 giây". Chỉ giữ hai bậc lớn nhất. */
export function duration(seconds) {
  if (!Number.isFinite(seconds)) return MISSING;
  const total = Math.max(0, Math.round(seconds));
  const units = [
    [Math.floor(total / 86400), 'ngày'],
    [Math.floor((total % 86400) / 3600), 'giờ'],
    [Math.floor((total % 3600) / 60), 'phút'],
    [total % 60, 'giây'],
  ];
  const first = units.findIndex(([n]) => n > 0);
  if (first === -1) return '0 giây';
  return units.slice(first, first + 2).filter(([n]) => n > 0).map(([n, u]) => `${n} ${u}`).join(' ');
}

/** 65.32 -> "65,3 giây": dùng cho mốc đo, cần thấy phần lẻ. */
export function preciseSeconds(seconds) {
  return Number.isFinite(seconds) ? `${number(seconds, 1)} giây` : MISSING;
}

export function ago(seconds) {
  if (!Number.isFinite(seconds)) return MISSING;
  return seconds < 2 ? 'vừa xong' : `${duration(seconds)} trước`;
}

// ---------- Mốc thời gian ----------
// Mọi hàm nhận mili giây (epoch) và cờ utc. Mặc định là giờ của máy đang xem.

const pad = (n, width = 2) => String(n).padStart(width, '0');

export function parts(ms, utc) {
  const d = new Date(ms);
  return utc
    ? { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), ms: d.getUTCMilliseconds() }
    : { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), s: d.getSeconds(), ms: d.getMilliseconds() };
}

export function clock(ms, utc = false, withSeconds = true) {
  if (!Number.isFinite(ms)) return MISSING;
  const p = parts(ms, utc);
  return `${pad(p.h)}:${pad(p.mi)}${withSeconds ? `:${pad(p.s)}` : ''}`;
}

export function dateTime(ms, utc = false, withSeconds = true) {
  if (!Number.isFinite(ms)) return MISSING;
  const p = parts(ms, utc);
  return `${pad(p.d)}/${pad(p.mo)} ${clock(ms, utc, withSeconds)}`;
}

/** Giờ nếu là hôm nay, thêm ngày nếu là hôm khác: "15:31:45", "24/12 13:35". */
export function dayTime(ms, nowMs, utc = false) {
  if (!Number.isFinite(ms)) return MISSING;
  const [a, b] = [parts(ms, utc), parts(nowMs, utc)];
  return a.d === b.d && a.mo === b.mo && a.y === b.y ? clock(ms, utc) : dateTime(ms, utc, false);
}

/** Có mili giây, dùng ở bảng mốc của sự cố để đối chiếu với log. */
export function preciseTime(ms, utc = false) {
  if (!Number.isFinite(ms)) return MISSING;
  const p = parts(ms, utc);
  return `${clock(ms, utc)}.${pad(p.ms, 3)}`;
}

/** "2026-12-24T16:50:03.737Z" -> mili giây; rỗng hoặc sai thì null. */
export function parseTime(iso) {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

// ---------- Ghép câu ----------

/** ["a","b","c"] -> "a, b và c" */
export function list(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} và ${items[items.length - 1]}`;
}
