// Giao diện nhắc lại vài giá trị của cấu hình (ngưỡng, chu kỳ, đường dẫn API). Test này báo ngay khi hai bên lệch nhau.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { CHARTS, NOW, SECTIONS, probeStrip, splitThreshold } from '../public/js/catalog.js';
import { ALERT_TITLES } from '../public/js/model.js';
import { RETENTION_SECONDS, SCRAPE_SECONDS } from '../public/js/time.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const ROOT = '../../';
const rules = read(`${ROOT}infra/prometheus/rules/alerts.yml`);
const ruleNames = [...rules.matchAll(/- alert: (\w+)/g)].map((m) => m[1]);

test('chu kỳ scrape và thời gian lưu đúng như cấu hình Prometheus', () => {
  assert.equal(Number(/scrape_interval: (\d+)s/.exec(read(`${ROOT}infra/prometheus/prometheus.yml`))[1]), SCRAPE_SECONDS);
  assert.equal(Number(/retention\.time=(\d+)d/.exec(read(`${ROOT}docker-compose.yml`))[1]) * 86400, RETENTION_SECONDS);
});

test('mọi luật trong alerts.yml đều có tên tiếng Việt; biểu đồ trỏ tới luật có thật', () => {
  assert.ok(ruleNames.length > 0);
  for (const name of ruleNames) assert.ok(ALERT_TITLES[name], `thêm ${name} vào ALERT_TITLES trong model.js`);
  for (const c of CHARTS) if (c.rule) assert.ok(ruleNames.includes(c.rule), c.id);
});

test('ngưỡng lấy được từ luật có so sánh ">", luật dạng khác thì không đoán', () => {
  assert.deepEqual(splitThreshold('100 - avg(x) > 80'), { left: '100 - avg(x)', threshold: 80 });
  assert.equal(splitThreshold('up == 0'), null);
  assert.equal(splitThreshold('vector(1)'), null);
  assert.equal(splitThreshold(undefined), null);
});

test('bộ lọc ổ đĩa giống hệt luật HostDiskAlmostFull', () => {
  const filter = /fstype!~"[^"]+"/.exec(rules)[0];
  const [disk] = CHARTS.find((c) => c.id === 'disk').queries({ host: '', w: 60 });
  assert.ok(disk.expr.includes(filter));
  assert.ok(NOW.diskSize.includes(filter));
});

test('danh mục số đo: mã không trùng, đủ trường, lọc theo máy thật sự vào câu truy vấn', () => {
  const ids = CHARTS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  const sections = new Set(SECTIONS.map(([id]) => id));
  for (const c of CHARTS) {
    assert.ok(sections.has(c.section) && c.title && c.note && c.unit, c.id);
    const queries = c.queries({ host: 'host-01', service: 'demo-app', w: 60 });
    assert.ok(queries.length > 0, c.id);
    for (const q of queries) {
      assert.equal((q.expr.match(/\(/g) || []).length, (q.expr.match(/\)/g) || []).length, `lệch ngoặc: ${q.expr}`);
      if (!c.global && c.per !== 'service') assert.ok(q.expr.includes('host="host-01"'), `${c.id} bỏ qua bộ lọc máy`);
    }
  }
  assert.ok(probeStrip({ host: 'a"b', step: 15 }).includes('host="a\\"b"')); // nhãn lạ phải được thoát ký tự
});

test('nginx chỉ mở đường đọc cho Prometheus/Alertmanager, và mở đủ đường RBAC/backend mà giao diện gọi', () => {
  const nginx = read('../nginx.conf');
  const getPatterns = [...nginx.matchAll(/location ~ (\S+) \{\s*limit_except GET \{ deny all; \}/g)].map((m) => new RegExp(m[1]));
  const rbacPatterns = [...nginx.matchAll(/location ~ (\S+) \{\s*limit_except GET POST PATCH DELETE \{ deny all; \}/g)].map((m) => new RegExp(m[1]));
  const exact = [...nginx.matchAll(/location = (\/api\/\S+) \{\s*limit_except GET \{ deny all; \}/g)].map((m) => m[1]);
  const proxied = (nginx.match(/proxy_pass /g) || []).length;
  assert.equal(proxied, getPatterns.length + rbacPatterns.length + exact.length, 'có proxy_pass không có limit_except');
  const allowed = (path) => exact.includes(path) || getPatterns.some((p) => p.test(path)) || rbacPatterns.some((p) => p.test(path));

  const api = read('../public/js/api.js');
  const bases = Object.fromEntries([...api.matchAll(/(\w+): \{ name: '[^']+', base: '([^']+)' \}/g)].map((m) => [m[1], m[2]]));
  const calls = [...api.matchAll(/getJson\('(\w+)', '([^']+)'/g)];
  assert.ok(calls.length >= 10);
  for (const [, source, path] of calls) assert.ok(allowed(`/${bases[source]}${path}`), `nginx chưa mở /${bases[source]}${path}`);
  for (const path of ['/api/prometheus/-/reload', '/api/prometheus/api/v1/admin/tsdb/delete_series', '/api/alertmanager/api/v2/silences', '/api/backend/webhook/alertmanager', '/api/prometheus/api/v1/query/../../../-/quit']) {
    assert.ok(!allowed(path), path);
  }
});

test('trang chạy được khi không có Internet: không tải gì từ ngoài', () => {
  // w3.org và c2pa.org/manifest là tên định danh (namespace) trong SVG, trình duyệt không tải về.
  const walk = (dir) => readdirSync(new URL(dir, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
  for (const file of walk('../public/').filter((f) => /\.(js|css|html|svg)$/.test(f))) {
    const outside = (read(file).match(/https?:\/\/[^\s"'`)]+/g) || []).filter((url) => !/^http:\/\/(www\.w3\.org\/|c2pa\.org\/manifest$)/.test(url) && !url.includes('${'));
    assert.deepEqual(outside, [], file);
  }
});

test('không chèn HTML thô: nhãn của Prometheus là dữ liệu ngoài', () => {
  const walk = (dir) => readdirSync(new URL(dir, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
  for (const file of walk('../public/js/')) {
    const code = read(file).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/.test(code), file);
  }
});
