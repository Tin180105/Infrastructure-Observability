
# PromQL Cheatsheet

Các truy vấn PromQL phục vụ giám sát tài nguyên máy chủ thông qua Node Exporter trong hệ thống Prometheus.

Prometheus được cấu hình scrape metric mỗi 15 giây. Các truy vấn sử dụng khoảng thời gian 5 phút để tính rate.

## 1. CPU Usage (%)

```promql
100 * (1 - avg by (instance, host) (
  rate(node_cpu_seconds_total{job="node",mode="idle"}[5m])
))
```

- Mục đích: Theo dõi tỷ lệ CPU đang sử dụng.
- Ý nghĩa: Tính CPU utilization dựa trên tỷ lệ CPU idle trong 5 phút gần nhất.

## 2. RAM Usage (%)

```promql
100 * (1 - (
  node_memory_MemAvailable_bytes{job="node"} /
  node_memory_MemTotal_bytes{job="node"}
))
```

- Mục đích: Theo dõi tỷ lệ RAM đang sử dụng.
- Ý nghĩa: Tính tỷ lệ bộ nhớ đang sử dụng dựa trên RAM khả dụng và tổng RAM.

## 3. Disk Usage (%)

```promql
100 * (1 - (
  node_filesystem_avail_bytes{job="node",mountpoint="/",fstype!~"tmpfs|overlay"} /
  node_filesystem_size_bytes{job="node",mountpoint="/",fstype!~"tmpfs|overlay"}
))
```

- Mục đích: Theo dõi dung lượng ổ đĩa đã sử dụng.
- Ý nghĩa: Tính phần trăm dung lượng đã sử dụng trên phân vùng root (/).

## 4. Network Traffic

### Network Receive (Bytes/s)

```promql
rate(node_network_receive_bytes_total{job="node",device!="lo"}[5m])
```

- Mục đích: Theo dõi tốc độ nhận dữ liệu mạng.
- Ý nghĩa: Tính tốc độ nhận dữ liệu mỗi giây trong 5 phút gần nhất, loại trừ loopback.

### Network Transmit (Bytes/s)

```promql
rate(node_network_transmit_bytes_total{job="node",device!="lo"}[5m])
```

- Mục đích: Theo dõi tốc độ gửi dữ liệu mạng.
- Ý nghĩa: Tính tốc độ gửi dữ liệu mỗi giây trong 5 phút gần nhất, loại trừ loopback.

## 5. Uptime (Seconds)

```promql
time() - node_boot_time_seconds{job="node"}
```

- Mục đích: Theo dõi thời gian máy chủ hoạt động kể từ lần khởi động gần nhất.
- Ý nghĩa: Trả về thời gian hoạt động của máy chủ tính bằng giây.
