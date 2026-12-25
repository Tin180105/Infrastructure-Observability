// Xử lý chuỗi số trước khi vẽ. Hàm thuần, có test ở frontend/tests/charts.test.mjs.

/** Vị trí điểm gần thời điểm t nhất (points đã sắp theo thời gian). */
export function nearestIndex(points, t) {
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] < t) lo = mid; else hi = mid;
  }
  return t - points[lo][0] <= points[hi][0] - t ? lo : hi;
}

/** Cắt chuỗi tại chỗ thiếu mẫu: cách nhau quá 1,5 bước thì là hai đoạn rời, không nối. */
export function segments(points, step) {
  const out = [];
  let current = [];
  for (const point of points) {
    if (current.length && point[0] - current[current.length - 1][0] > step * 1.5) {
      out.push(current);
      current = [];
    }
    current.push(point);
  }
  if (current.length) out.push(current);
  return out;
}

/**
 * Tính toạ độ giá trị cho từng điểm: [thời điểm, đáy, đỉnh, giá trị gốc].
 * line: đáy 0. stack: đáy là đỉnh của chuỗi dưới. mirror: chuỗi side='down' vẽ xuống dưới trục.
 */
export function layoutSeries(series, mode) {
  let max = 0;
  let min = 0;
  const clean = series.map((x) => ({ ...x, points: x.points.filter(([, v]) => v !== null) }));

  if (mode === 'stack') {
    // Chỉ xếp chồng ở thời điểm mọi chuỗi đều có số; thiếu một phần thì tổng sẽ sai.
    const counts = new Map();
    for (const x of clean) for (const [t] of x.points) counts.set(t, (counts.get(t) || 0) + 1);
    const base = new Map();
    const stacked = clean.map((x) => ({
      ...x,
      points: x.points.filter(([t]) => counts.get(t) === clean.length).map(([t, v]) => {
        const bottom = base.get(t) || 0;
        base.set(t, bottom + v);
        max = Math.max(max, bottom + v);
        return [t, bottom, bottom + v, v];
      }),
    }));
    return { series: stacked, max, min };
  }

  const laid = clean.map((x) => ({
    ...x,
    points: x.points.map(([t, v]) => {
      const signed = mode === 'mirror' && x.side === 'down' ? -v : v;
      if (signed >= 0) max = Math.max(max, signed); else min = Math.max(min, -signed);
      return [t, 0, signed, v];
    }),
  }));
  return { series: laid, max, min };
}

/** Gộp các đợt cảnh báo chồng nhau thành vùng tô, để không tô đậm dần khi nhiều cảnh báo trùng giờ. */
export function mergeBands(items) {
  const out = [];
  for (const level of ['warning', 'critical']) {
    const sorted = items.filter((i) => i.level === level).sort((a, b) => a.from - b.from);
    let current = null;
    for (const item of sorted) {
      if (current && item.from <= current.to) {
        current.to = Math.max(current.to, item.to);
        current.titles.push(item.title);
      } else {
        current = { from: item.from, to: item.to, level, titles: [item.title] };
        out.push(current);
      }
    }
  }
  return out;
}

const csvCell = (value) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** CSV để đưa vào báo cáo: thời gian UTC, số giữ nguyên độ chính xác, ô trống là không có số đo. */
export function toCsv(series, unit, directions) {
  const names = series.map((x) => `${x.name}${x.side ? ` ${directions[x.side === 'down' ? 1 : 0]}` : ''} (${unit})`);
  const times = [...new Set(series.flatMap((x) => x.points.map(([t]) => t)))].sort((a, b) => a - b);
  const lookup = series.map((x) => new Map(x.points));
  const rows = times.map((t) => [new Date(t * 1000).toISOString(), ...lookup.map((m) => m.get(t) ?? '')]);
  return [['time_utc', ...names], ...rows].map((r) => r.map((c) => csvCell(String(c))).join(',')).join('\n');
}

/**
 * Giá trị hiện tại của một chuỗi. Chuỗi đã dừng trước cuối cửa sổ quá 2 bước thì trả null:
 * số cũ không được hiện như số hiện tại (FC-11).
 */
export function latest(points, { end, step }) {
  for (let i = points.length - 1; i >= 0; i--) {
    if (end - points[i][0] > step * 2) return null;
    if (points[i][1] !== null) return points[i][1];
  }
  return null;
}

/** So giá trị đầu và cuối cửa sổ: chênh lệch, hoặc null nếu thiếu một đầu. */
export function change(points) {
  const real = points.filter(([, v]) => v !== null);
  return real.length > 1 ? real[real.length - 1][1] - real[0][1] : null;
}
