// Danh mục số đo: toàn bộ PromQL của giao diện nằm ở file này.
//
// Mỗi biểu đồ khai báo một lần rồi dùng lại ở nhiều trang. Cách tính CPU, RAM, đĩa giống hệt
// biểu thức trong infra/prometheus/rules/alerts.yml, nên đường vẽ và ngưỡng cảnh báo so được với nhau.
//
// Trường của một mục:
//   id, section, title, note   định danh, nhóm, tên và lời giải thích
//   unit, max                  đơn vị (xem format.js), trần trục y nếu cố định
//   mode                       'line' (mặc định), 'stack' (xếp chồng), 'mirror' (hai chiều nhận/gửi)
//   per                        'host': mỗi máy một biểu đồ riêng, vì cộng hay trộn các máy là sai (BRL-02-01)
//   needs                      'node': cần Node Exporter, máy logic monitoring-01 không có
//   rule                       tên luật cảnh báo để lấy đường ngưỡng
//   queries(scope)             scope = { host, service, w }; w là cửa sổ rate() tính bằng giây

/** Bộ lọc nhãn: sel({ host: 'host-01' }, 'mode="idle"') -> '{host="host-01",mode="idle"}' */
function sel(labels, extra = '') {
  const items = Object.entries(labels)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}="${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  if (extra) items.push(extra);
  return items.length ? `{${items.join(',')}}` : '';
}

const rate = (metric, selector, w) => `rate(${metric}${selector}[${w}s])`;

// Giống bộ lọc trong luật HostDiskAlmostFull và panel Network của Grafana.
const REAL_FS = 'fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"';
const REAL_NIC = 'device!~"lo|veth.*|docker.*|br-.*"';
// Bỏ dm-*, md*: chúng nằm trên ổ vật lý đã đếm, cộng vào sẽ thành gấp đôi (Ubuntu Server mặc định dùng LVM).
const REAL_DISK = 'device!~"loop.*|ram.*|sr.*|dm-.*|md.*"';
const NAMED = 'name!=""';
/** Container của một dịch vụ, theo TÊN container. Không dùng nhãn service: container lạ mang nhãn của cAdvisor (BRL-14-01). */
const named = (service) => (service ? `name=~"n47-${service.replace(/[^\w-]/g, '')}(-h2)?"` : NAMED);

/**
 * Bỏ mẫu cũ hơn 60 giây. cAdvisor gửi số đo kèm giờ đo riêng, nên khi container dừng Prometheus
 * vẫn trả con số cuối cùng thêm 5 phút như thể nó còn chạy (FC-11: số cũ không được coi là số hiện tại).
 */
const fresh = (metric) => `(${metric} and (time() - timestamp(${metric}) < 60))`;

export const SECTIONS = [
  ['cpu', 'CPU'],
  ['memory', 'Bộ nhớ'],
  ['disk', 'Ổ đĩa'],
  ['network', 'Mạng'],
  ['pressure', 'Áp lực tài nguyên'],
  ['container', 'Container'],
  ['endpoint', 'Endpoint'],
  ['stack', 'Hệ thống giám sát'],
];

const byHost = (labels) => labels.host;

export const CHARTS = [
  // ---------- CPU ----------
  {
    id: 'cpu', section: 'cpu', title: 'CPU đang dùng', unit: 'percent', max: 100, needs: 'node', rule: 'HostHighCpu',
    note: 'Phần thời gian CPU không rảnh, trung bình mọi nhân.',
    queries: ({ host, w }) => [{
      expr: `100 * (1 - avg by (host) (${rate('node_cpu_seconds_total', sel({ host }, 'mode="idle"'), w)}))`,
      name: byHost,
    }],
  },
  {
    id: 'cpu-modes', section: 'cpu', title: 'CPU theo loại việc', unit: 'percent', max: 100, mode: 'stack', per: 'host', needs: 'node',
    note: 'user: chương trình; system: nhân Linux; iowait: chờ đọc ghi đĩa; steal: máy ảo bị máy chủ vật lý lấy mất lượt.',
    queries: ({ host, w }) => [
      ['user', 'user|nice', 1], ['system', 'system|irq|softirq', 2], ['iowait', 'iowait', 3], ['steal', 'steal', 4],
    ].map(([name, modes, slot]) => ({
      expr: `100 * sum by (host) (avg by (host, mode) (${rate('node_cpu_seconds_total', sel({ host }, `mode=~"${modes}"`), w)}))`,
      name, slot,
    })),
  },
  {
    id: 'load', section: 'cpu', title: 'Tải trung bình 1 phút', unit: 'count', needs: 'node',
    note: 'Số tiến trình đang chạy hoặc chờ CPU. Cao hơn số nhân nghĩa là có tiến trình phải xếp hàng.',
    queries: ({ host }) => [{ expr: `max by (host) (node_load1${sel({ host })})`, name: byHost }],
  },
  {
    id: 'context', section: 'cpu', title: 'Chuyển ngữ cảnh', unit: 'ops', needs: 'node',
    note: 'Số lần mỗi giây nhân Linux đổi tiến trình đang chạy.',
    queries: ({ host, w }) => [{ expr: `sum by (host) (${rate('node_context_switches_total', sel({ host }), w)})`, name: byHost }],
  },

  // ---------- Bộ nhớ ----------
  {
    id: 'memory', section: 'memory', title: 'RAM đang dùng', unit: 'percent', max: 100, needs: 'node', rule: 'HostHighMemory',
    note: 'Tổng RAM trừ phần còn khả dụng (MemAvailable).',
    queries: ({ host }) => [{
      expr: `100 * (1 - max by (host) (node_memory_MemAvailable_bytes${sel({ host })}) / max by (host) (node_memory_MemTotal_bytes${sel({ host })}))`,
      name: byHost,
    }],
  },
  {
    id: 'memory-parts', section: 'memory', title: 'RAM chia theo phần', unit: 'bytes', mode: 'stack', per: 'host', needs: 'node',
    note: 'Cache và bộ đệm được hệ điều hành trả lại khi chương trình cần, nên không tính là đang dùng.',
    queries: ({ host }) => [
      { expr: `max by (host) (node_memory_MemTotal_bytes${sel({ host })} - node_memory_MemAvailable_bytes${sel({ host })})`, name: 'Đang dùng', slot: 1 },
      { expr: `max by (host) (node_memory_MemAvailable_bytes${sel({ host })} - node_memory_MemFree_bytes${sel({ host })})`, name: 'Cache, thu hồi được', slot: 3 },
      { expr: `max by (host) (node_memory_MemFree_bytes${sel({ host })})`, name: 'Trống', slot: 0 },
    ],
  },
  {
    id: 'swap', section: 'memory', title: 'Swap đang dùng', unit: 'bytes', needs: 'node',
    note: 'Phần bộ nhớ bị đẩy ra đĩa. Tăng đều thường đi kèm máy chạy chậm.',
    queries: ({ host }) => [{ expr: `max by (host) (node_memory_SwapTotal_bytes${sel({ host })} - node_memory_SwapFree_bytes${sel({ host })})`, name: byHost }],
  },

  // ---------- Ổ đĩa ----------
  {
    id: 'disk', section: 'disk', title: 'Dung lượng đĩa đã dùng', unit: 'percent', max: 100, needs: 'node', rule: 'HostDiskAlmostFull',
    note: 'Theo từng điểm gắn. Không cộng phần trăm của các ổ với nhau.',
    queries: ({ host }) => [{
      expr: `100 * (1 - node_filesystem_avail_bytes${sel({ host }, REAL_FS)} / node_filesystem_size_bytes${sel({ host }, REAL_FS)})`,
      name: (l) => `${l.host} ${l.mountpoint}`,
    }],
  },
  {
    id: 'disk-io', section: 'disk', title: 'Đọc và ghi đĩa', unit: 'Bps', mode: 'mirror', needs: 'node', directions: ['Đọc', 'Ghi'],
    note: 'Nửa trên là đọc, nửa dưới là ghi. Chỉ tính ổ vật lý.',
    queries: ({ host, w }) => [
      { expr: `sum by (host) (${rate('node_disk_read_bytes_total', sel({ host }, REAL_DISK), w)})`, name: byHost, side: 'up' },
      { expr: `sum by (host) (${rate('node_disk_written_bytes_total', sel({ host }, REAL_DISK), w)})`, name: byHost, side: 'down' },
    ],
  },
  {
    id: 'disk-busy', section: 'disk', title: 'Thời gian đĩa bận', unit: 'percent', max: 100, needs: 'node',
    note: 'Phần thời gian ổ bận nhất có yêu cầu đang xử lý.',
    queries: ({ host, w }) => [{ expr: `100 * max by (host) (${rate('node_disk_io_time_seconds_total', sel({ host }, REAL_DISK), w)})`, name: byHost }],
  },

  // ---------- Mạng ----------
  {
    id: 'network', section: 'network', title: 'Lưu lượng mạng', unit: 'Bps', mode: 'mirror', needs: 'node', directions: ['Nhận', 'Gửi'],
    note: 'Nửa trên là nhận, nửa dưới là gửi. Bỏ card nội bộ của Docker và loopback.',
    queries: ({ host, w }) => [
      { expr: `sum by (host) (${rate('node_network_receive_bytes_total', sel({ host }, REAL_NIC), w)})`, name: byHost, side: 'up' },
      { expr: `sum by (host) (${rate('node_network_transmit_bytes_total', sel({ host }, REAL_NIC), w)})`, name: byHost, side: 'down' },
    ],
  },
  {
    id: 'network-errors', section: 'network', title: 'Gói tin lỗi hoặc bị bỏ', unit: 'ops', needs: 'node',
    note: 'Gộp cả hai chiều. Bình thường là 0.',
    queries: ({ host, w }) => [{
      expr: `sum by (host) (${['receive_errs', 'transmit_errs', 'receive_drop', 'transmit_drop']
        .map((m) => rate(`node_network_${m}_total`, sel({ host }, REAL_NIC), w)).join(' + ')})`,
      name: byHost,
    }],
  },

  // ---------- Áp lực (PSI) ----------
  ...[
    ['cpu', 'Chờ CPU', 'Phần thời gian có tiến trình sẵn sàng chạy nhưng phải đợi CPU.'],
    ['memory', 'Chờ bộ nhớ', 'Phần thời gian có tiến trình bị chậm vì thiếu RAM.'],
    ['io', 'Chờ đọc ghi đĩa', 'Phần thời gian có tiến trình bị chậm vì đợi đĩa.'],
  ].map(([kind, title, note]) => ({
    id: `pressure-${kind}`, section: 'pressure', title, note, unit: 'percent', needs: 'node',
    queries: ({ host, w }) => [{ expr: `100 * max by (host) (${rate(`node_pressure_${kind}_waiting_seconds_total`, sel({ host }), w)})`, name: byHost }],
  })),

  // ---------- Container ----------
  {
    id: 'container-cpu', section: 'container', title: 'CPU theo container', unit: 'percent',
    note: 'Phần trăm của một nhân CPU, nên máy nhiều nhân có thể vượt 100%.',
    queries: ({ host, service, w }) => [{
      expr: `100 * sum by (host, name) (${rate('container_cpu_usage_seconds_total', sel({ host }, named(service)), w)})`,
      name: (l) => containerLabel(l.name),
    }],
  },
  {
    id: 'container-memory', section: 'container', title: 'RAM theo container', unit: 'bytes',
    note: 'Bộ nhớ đang làm việc (working set). Container dừng thì đường ngắt, không giữ số cuối.',
    queries: ({ host, service }) => [{
      expr: `sum by (host, name) ${fresh(`container_memory_working_set_bytes${sel({ host }, named(service))}`)}`,
      name: (l) => containerLabel(l.name),
    }],
  },
  {
    id: 'container-network', section: 'container', title: 'Mạng theo container', unit: 'Bps', mode: 'mirror', directions: ['Nhận', 'Gửi'],
    note: 'Nửa trên là nhận, nửa dưới là gửi.',
    queries: ({ host, service, w }) => [
      { expr: `sum by (host, name) (${rate('container_network_receive_bytes_total', sel({ host }, named(service)), w)})`, name: (l) => containerLabel(l.name), side: 'up' },
      { expr: `sum by (host, name) (${rate('container_network_transmit_bytes_total', sel({ host }, named(service)), w)})`, name: (l) => containerLabel(l.name), side: 'down' },
    ],
  },

  // ---------- Endpoint ----------
  {
    id: 'latency', section: 'endpoint', title: 'Thời gian phản hồi endpoint', unit: 'seconds',
    note: 'Blackbox gọi thử mỗi 15 giây. Đoạn trống là lúc endpoint không trả lời, nên không có thời gian phản hồi.',
    queries: ({ host, service }) => [{ expr: `max by (host, service) (probe_duration_seconds${sel({ host, service })} and (probe_success${sel({ host, service })} == 1))`, name: (l) => l.service }],
  },
  {
    id: 'probe-phases', section: 'endpoint', title: 'Thời gian phản hồi theo giai đoạn', unit: 'seconds', mode: 'stack', per: 'service',
    note: 'processing là lúc dịch vụ xử lý; phần còn lại là mạng và phân giải tên.',
    queries: ({ service }) => [
      ['resolve', 'Phân giải tên', 4], ['connect', 'Mở kết nối', 3], ['processing', 'Dịch vụ xử lý', 1], ['transfer', 'Truyền dữ liệu', 2],
    ].map(([phase, name, slot]) => ({
      expr: `max by (service) (probe_http_duration_seconds${sel({ service, phase })})`, name, slot,
    })),
  },

  // ---------- Hệ thống giám sát ----------
  {
    id: 'scrape-duration', section: 'stack', title: 'Thời gian lấy số đo mỗi target', unit: 'seconds',
    note: 'Lâu gần bằng chu kỳ 15 giây thì số đo bắt đầu bị hụt.',
    queries: ({ host }) => [{ expr: `max by (host, job, service) (scrape_duration_seconds${sel({ host })})`, name: (l) => `${l.job}, ${l.service}` }],
  },
  {
    id: 'samples', section: 'stack', title: 'Mẫu ghi vào Prometheus', unit: 'ops', global: true,
    note: 'Số mẫu mỗi giây Prometheus lưu xuống.',
    queries: ({ w }) => [{ expr: `sum by (host) (rate(prometheus_tsdb_head_samples_appended_total[${w}s]))`, name: 'Prometheus' }],
  },
  {
    id: 'series', section: 'stack', title: 'Số chuỗi đang theo dõi', unit: 'count', global: true,
    note: 'Tăng liên tục là dấu hiệu nhãn bị sinh ra quá nhiều.',
    queries: () => [{ expr: 'max by (host) (prometheus_tsdb_head_series)', name: 'Prometheus' }],
  },
  {
    id: 'notifications', section: 'stack', title: 'Thông báo Alertmanager gửi mỗi phút', unit: 'count', global: true,
    note: 'Bình thường khoảng 1 mỗi phút: đó là tín hiệu Watchdog gửi sang VM2.',
    // Trung bình trên ít nhất 5 phút, vì mỗi phút chỉ có một lần gửi nên cửa sổ ngắn sẽ nhảy giữa 0 và 1.
    queries: ({ w }) => [
      { expr: `60 * sum by (host) (rate(alertmanager_notifications_total[${Math.max(300, w)}s]))`, name: 'Đã gửi', slot: 1 },
      { expr: `60 * sum by (host) (rate(alertmanager_notifications_failed_total[${Math.max(300, w)}s]))`, name: 'Gửi lỗi', status: 'critical' },
    ],
  },
];

const byId = new Map(CHARTS.map((c) => [c.id, c]));
export const chart = (id) => byId.get(id);

/** n47-node-exporter-h2 -> node-exporter-h2: bỏ tiền tố chung cho dễ đọc. */
export const containerLabel = (name) => name.replace(/^n47-/, '');

/** Tên dịch vụ của container: n47-node-exporter-h2 -> node-exporter (khớp topology.yml). */
export const serviceOfContainer = (name) => name.replace(/^n47-/, '').replace(/-h2$/, '');

// ---------- Truy vấn tức thời cho bảng và ô số ----------

export const NOW = {
  probeUp: 'probe_success',
  probeLatency: 'probe_duration_seconds',
  probeCode: 'probe_http_status_code',
  sampleAge: 'time() - timestamp(up{job="node"})',
  uptime: 'time() - max by (host) (node_boot_time_seconds)',
  cores: 'count by (host) (node_cpu_seconds_total{mode="idle"})',
  memTotal: 'max by (host) (node_memory_MemTotal_bytes)',
  osInfo: 'max by (host, pretty_name) (node_os_info)',
  kernel: 'max by (host, release, nodename) (node_uname_info)',
  diskSize: `node_filesystem_size_bytes{${REAL_FS}}`,
  containerStart: `max by (host, name) (container_start_time_seconds{${NAMED}})`,
  /** Container từng có số đo trong khoảng xem: để thấy cả container vừa mất số đo (BRL-09-01). */
  containerSeen: (seconds) => `max by (host, name) (max_over_time(container_last_seen{${NAMED}}[${seconds}s]))`,
  availability: (seconds) => `avg by (service) (avg_over_time(probe_success[${seconds}s]))`,
};

/** Dải lên/xuống của endpoint: giá trị thấp nhất trong mỗi ô thời gian, nên lỗi ngắn vẫn thấy. */
export const probeStrip = ({ host, service, step }) =>
  `min by (host, service) (min_over_time(probe_success${sel({ host, service })}[${step}s]))`;

// ---------- Ngưỡng lấy từ luật cảnh báo ----------

/** "... > 80" -> { left: "...", threshold: 80 }. Luật không so với một con số thì trả null. */
export function splitThreshold(expr) {
  const match = /^([\s\S]*\S)\s*>\s*(-?\d+(?:\.\d+)?)\s*$/.exec(expr || '');
  return match ? { left: match[1], threshold: Number(match[2]) } : null;
}
