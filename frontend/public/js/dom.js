// Dựng phần tử HTML/SVG bằng hàm.
// Không dùng innerHTML: nhãn lấy từ Prometheus là dữ liệu ngoài, chỉ được chèn dưới dạng chữ.

const SVG_NS = 'http://www.w3.org/2000/svg';

function append(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) append(el, child);
    else el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

function setProps(el, props, isSvg) {
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.setAttribute('class', value);
    else if (key === 'style') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'value' && !isSvg) el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
}

/** h('button', { class: 'btn', onclick: fn }, 'Chữ', phầnTửKhác) */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  setProps(el, props, false);
  append(el, children);
  return el;
}

/** Như h(), cho phần tử SVG. */
export function s(tag, props, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  setProps(el, props, true);
  append(el, children);
  return el;
}

/**
 * Thay toàn bộ nội dung của el, giữ lại vị trí con trỏ bàn phím nếu phần tử đang được chọn
 * có thuộc tính data-key và nội dung mới vẫn có phần tử cùng khóa.
 */
export function render(el, ...children) {
  const active = document.activeElement;
  const key = active && el.contains(active) ? active.getAttribute('data-key') : null;
  el.replaceChildren();
  append(el, children);
  if (key) el.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  return el;
}

/** Chỉ dựng lại khi dữ liệu thật sự đổi, để không làm mất vùng đang chọn hoặc đang rê chuột. */
export function renderIfChanged(el, data, build) {
  const signature = JSON.stringify(data);
  if (el.__signature === signature) return;
  el.__signature = signature;
  render(el, build());
}
