// Vạch dọc đồng bộ: rê chuột trên một biểu đồ thì mọi biểu đồ cùng trang chỉ vào đúng thời điểm đó.

const listeners = new Set();
export function onCrosshair(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** time: giây epoch, hoặc null khi chuột rời đi. source: biểu đồ đang được rê. */
export function setCrosshair(time, source) {
  for (const fn of [...listeners]) fn(time, source);
}
