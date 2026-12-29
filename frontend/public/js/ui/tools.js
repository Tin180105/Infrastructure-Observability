// Địa chỉ các công cụ gốc. Cùng máy với trang này, khác cổng (docker-compose.yml).
// Mở qua SSH tunnel thì chuyển tiếp thêm các cổng đó.

const PORTS = { grafana: 3000, prometheus: 9090, alertmanager: 9093, demo: 8081, backend: 8001 };

export const toolUrl = (name, path = '/') => `${location.protocol === 'https:' ? 'https:' : 'http:'}//${location.hostname || 'localhost'}:${PORTS[name]}${path}`;

export const TOOLS = [
  ['grafana', 'Grafana', '/d/n47-host-overview'],
  ['prometheus', 'Prometheus', '/alerts'],
  ['alertmanager', 'Alertmanager', '/'],
  ['demo', 'Trang demo', '/'],
];
