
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



# ĐỐI CHIẾU THAM SỐ T16 VỚI DỮ LIỆU BASELINE

## 1. Mục đích

Đối chiếu bảng tham số cảnh báo T16 với dữ liệu thực tế được thu thập trong file `data/baseline/baseline_summary.csv`.

Mục đích của việc đối chiếu:

- Đánh giá mức độ phù hợp của các ngưỡng cảnh báo CPU, RAM và Disk.
- Kiểm tra khoảng cách giữa ngưỡng cảnh báo và mức sử dụng tài nguyên lớn nhất trong điều kiện hoạt động bình thường.
- Xác định những tham số chưa thể xác minh bằng dữ liệu baseline.
- Đề xuất các nội dung cần tiếp tục kiểm thử trước khi chốt ngưỡng cảnh báo chính thức.

## 2. Thông tin dữ liệu baseline

Dữ liệu baseline được thu thập từ máy chủ thử nghiệm thông qua Node Exporter và Prometheus.

| Nội dung | Giá trị |
|---|---|
| Ngày thu thập | 26/11/2026 |
| Thời gian bắt đầu | 14:47:37 |
| Thời gian kết thúc | 21:17:37 |
| Tổng thời gian | 6,5 giờ |
| Số lượng mẫu | 391 mẫu/chỉ số |
| Đối tượng giám sát | `node-exporter:9100` |
| Khoảng lấy mẫu | 60 giây |
| File dữ liệu | `data/baseline/baseline_summary.csv` |

## 3. Thống kê dữ liệu baseline

| Chỉ số | Giá trị trung bình | P95 | Giá trị lớn nhất |
|---|---:|---:|---:|
| CPU | 3,041% | 3,511% | 42,744% |
| RAM | 41,050% | 41,698% | 43,142% |
| Disk `/` | 36,457% | 37,969% | 37,975% |
| Network RX | 37,305 B/s | 37,2 B/s | 41,956 B/s |
| Network TX | 736,901 B/s | 738,122 B/s | 739,644 B/s |

Mỗi chỉ số có 391 mẫu dữ liệu. Các giá trị trên được sử dụng làm cơ sở để so sánh với bảng tham số T16.

## 4. Đối chiếu ngưỡng cảnh báo tài nguyên

### 4.1. CPU – HostHighCpu

- Ngưỡng cảnh báo T16: 80%.
- Giá trị trung bình baseline: 3,041%.
- P95 baseline: 3,511%.
- Giá trị lớn nhất baseline: 42,744%.
- Khoảng cách giữa ngưỡng cảnh báo và giá trị lớn nhất: 37,256 điểm phần trăm.
- Thời gian duy trì cảnh báo: 2 phút.
- Mức độ: Warning.

**Đánh giá:** Ngưỡng CPU 80% cao hơn đáng kể so với mức lớn nhất ghi nhận trong baseline. Chưa có căn cứ để điều chỉnh ngưỡng. Cần thực hiện kịch bản S1 để kiểm tra khả năng phát hiện khi CPU vượt ngưỡng trong thời gian quy định.

### 4.2. RAM – HostHighMemory

- Ngưỡng cảnh báo T16: 85%.
- Giá trị trung bình baseline: 41,050%.
- P95 baseline: 41,698%.
- Giá trị lớn nhất baseline: 43,142%.
- Khoảng cách giữa ngưỡng cảnh báo và giá trị lớn nhất: 41,858 điểm phần trăm.
- Thời gian duy trì cảnh báo: 2 phút.
- Mức độ: Warning.

**Đánh giá:** Ngưỡng RAM 85% cao hơn mức lớn nhất baseline 41,858 điểm phần trăm. Ngưỡng hiện tại có khoảng cách tương đối lớn so với mức sử dụng RAM trong thời gian đo. Tiếp tục giữ ngưỡng dự thảo và kiểm tra bằng thử nghiệm tải RAM.

### 4.3. Disk – HostDiskAlmostFull

- Ngưỡng cảnh báo T16: 85%.
- Giá trị trung bình baseline: 36,457%.
- P95 baseline: 37,969%.
- Giá trị lớn nhất baseline: 37,975%.
- Khoảng cách giữa ngưỡng cảnh báo và giá trị lớn nhất: 47,025 điểm phần trăm.
- Thời gian duy trì cảnh báo: 2 phút.
- Mức độ: Critical.

**Đánh giá:** Ngưỡng Disk 85% cao hơn mức lớn nhất baseline 47,025 điểm phần trăm. Chưa có căn cứ để thay đổi ngưỡng. Cần thực hiện kịch bản S2 để xác minh cảnh báo khi phân vùng mục tiêu gần đầy.

### 4.4. Bảng tổng hợp đối chiếu

| Tên cảnh báo | Ngưỡng T16 | Max baseline | Khoảng cách | Thời gian `for` | Mức độ |
|---|---:|---:|---:|---|---|
| HostHighCpu | 80% | 42,744% | 37,256 điểm % | 2 phút | Warning |
| HostHighMemory | 85% | 43,142% | 41,858 điểm % | 2 phút | Warning |
| HostDiskAlmostFull | 85% | 37,975% | 47,025 điểm % | 2 phút | Critical |

## 5. Đối chiếu các cảnh báo trạng thái dịch vụ

| Tên cảnh báo | Điều kiện kích hoạt | Thời gian `for` | Mức độ | Khả năng đối chiếu |
|---|---|---|---|---|
| ExporterDown | `up == 0` | 1 phút | Critical | Không có dữ liệu trạng thái exporter trong CSV |
| EndpointDown | `probe_success == 0` | 30 giây | Critical | Không có dữ liệu kiểm tra endpoint trong CSV |

**Đánh giá:**

- ExporterDown phát hiện trường hợp Prometheus không thể thu thập dữ liệu từ exporter.
- EndpointDown phát hiện trường hợp endpoint không truy cập được thông qua Blackbox Exporter.
- File baseline hiện tại không chứa các chỉ số `up` và `probe_success`.
- Vì vậy, chưa thể xác nhận khả năng hoạt động của hai cảnh báo này thông qua dữ liệu CSV.

Cần kiểm thử trực tiếp bằng cách dừng Node Exporter và làm gián đoạn endpoint để kiểm tra thời gian phát hiện cũng như trạng thái cảnh báo.

## 6. Đối chiếu lưu lượng mạng

| Chỉ số | Trung bình | P95 | Lớn nhất | Tham số T16 |
|---|---:|---:|---:|---|
| Network RX | 37,305 B/s | 37,2 B/s | 41,956 B/s | Theo dõi Dashboard |
| Network TX | 736,901 B/s | 738,122 B/s | 739,644 B/s | Theo dõi Dashboard |

**Đánh giá:**

- Network RX và Network TX hiện được sử dụng để theo dõi lưu lượng mạng trên Dashboard.
- T16 chưa thiết lập ngưỡng cảnh báo riêng cho hai chỉ số này.
- P95 của Network RX (37,2 B/s) thấp hơn giá trị trung bình (37,305 B/s). Cần kiểm tra lại cách tính percentile hoặc dữ liệu đầu vào.
- Chưa thể kết luận hệ thống mạng hoạt động bình thường trong mọi tình huống chỉ từ số liệu tổng hợp này.

## 7. Đối chiếu thời gian duy trì cảnh báo

| Cảnh báo | Thời gian `for` | Nội dung kiểm thử |
|---|---:|---|
| HostHighCpu | 2 phút | Tạo tải CPU vượt 80% liên tục |
| HostHighMemory | 2 phút | Tạo tải RAM vượt 85% liên tục |
| HostDiskAlmostFull | 2 phút | Tăng dung lượng sử dụng vượt 85% |
| ExporterDown | 1 phút | Dừng Node Exporter |
| EndpointDown | 30 giây | Làm endpoint không thể truy cập |

Khoảng scrape của Prometheus là 15 giây. Thời gian `for` là khoảng thời gian điều kiện cảnh báo phải liên tục đúng trước khi chuyển sang trạng thái firing.

Thời gian phát hiện thực tế còn phụ thuộc vào chu kỳ đánh giá, thời điểm sự cố xuất hiện và quá trình gửi thông báo qua Alertmanager. Vì vậy, cần đo trực tiếp trong quá trình kiểm thử thay vì chỉ dựa vào dữ liệu baseline.

## 8. Đối chiếu với các kịch bản kiểm thử

| Kịch bản | Mục tiêu | Tham số liên quan | Kết quả và nội dung cần kiểm thử |
|---|---|---|---|
| S1 | Tạo tải CPU cao | HostHighCpu | Baseline có CPU lớn nhất 42,744%, thấp hơn ngưỡng 80%. Cần tạo tải vượt ngưỡng để xác minh cảnh báo |
| S2 | Làm đầy phân vùng ổ đĩa | HostDiskAlmostFull | Baseline có Disk lớn nhất 37,975%, thấp hơn ngưỡng 85%. Cần thử nghiệm trên phân vùng mục tiêu |
| S3 | Làm dịch vụ hoặc endpoint ngừng hoạt động | EndpointDown | CSV không có `probe_success`. Cần làm gián đoạn endpoint và kiểm tra cảnh báo |
| S4 | Tạo đột biến tải trong thời gian ngắn | HostHighCpu | CSV không đủ dữ liệu để đánh giá spike ngắn. Cần kiểm tra thời gian vượt ngưỡng và thời gian `for` |

## 9. Hạn chế của dữ liệu baseline

Dữ liệu baseline có một số hạn chế:

1. **Thời gian thu thập:** Chỉ có 6,5 giờ dữ liệu, chưa đại diện cho toàn bộ hoạt động của máy chủ trong thời gian dài.
2. **Phạm vi giám sát:** Dữ liệu được thu thập trên một máy chủ thử nghiệm.
3. **Khoảng lấy mẫu:** Khoảng lấy mẫu 60 giây có thể bỏ sót những biến động tài nguyên diễn ra trong thời gian ngắn.
4. **Điều kiện tải:** Máy chủ chủ yếu hoạt động ở trạng thái tải thấp, chưa phản ánh đầy đủ tình huống tải cao.
5. **Thiếu dữ liệu trạng thái:** CSV không chứa dữ liệu `up`, `probe_success` và thời điểm cảnh báo firing.
6. **Thiếu dữ liệu uptime:** Chưa có số liệu để đánh giá thời gian hoạt động liên tục của máy chủ.
7. **Điểm cần xác minh:** P95 của Network RX thấp hơn giá trị trung bình, cần kiểm tra lại phép tính hoặc dữ liệu đầu vào.

## 10. Kết luận và đề xuất

Qua quá trình đối chiếu bảng tham số T16 với dữ liệu baseline, nhận thấy:

- Ngưỡng CPU 80% cao hơn mức lớn nhất baseline 37,256 điểm phần trăm.
- Ngưỡng RAM 85% cao hơn mức lớn nhất baseline 41,858 điểm phần trăm.
- Ngưỡng Disk 85% cao hơn mức lớn nhất baseline 47,025 điểm phần trăm.
- Network RX và Network TX hiện phục vụ theo dõi Dashboard, chưa có ngưỡng cảnh báo trong T16.
- ExporterDown và EndpointDown chưa thể xác minh bằng dữ liệu baseline.
- Thời gian duy trì cảnh báo `for` cần được kiểm chứng bằng thử nghiệm thực tế.

**Kết luận chung:** Chưa có căn cứ từ dữ liệu baseline để thay đổi các ngưỡng CPU 80%, RAM 85% và Disk 85%. Tiếp tục giữ các ngưỡng này ở trạng thái dự thảo, đồng thời thực hiện các kịch bản S1, S2, S3 và S4 để đánh giá khả năng phát hiện sự cố, thời gian kích hoạt cảnh báo và độ chính xác của hệ thống trước khi chốt tham số chính thức tại T66.

**Đề xuất thực hiện tiếp theo:**

1. Kiểm tra lại giá trị P95 của Network RX.
2. Thực hiện kiểm thử tải CPU, RAM và Disk.
3. Kiểm thử tình huống Node Exporter ngừng hoạt động.
4. Kiểm thử tình huống endpoint không truy cập được.
5. Ghi nhận thời gian thực tế từ lúc phát sinh sự cố đến khi cảnh báo firing và nhận được thông báo.
6. Đối chiếu kết quả kiểm thử với các ngưỡng và thời gian `for` trong T16 trước khi chốt chính thức.
