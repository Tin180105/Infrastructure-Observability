## 2. TỔNG QUAN THIẾT KẾ

Mô hình tổng quan: Monitoring-01 chạy Prometheus, Grafana, Alertmanager, Blackbox và IMS Backend; Host-01 chạy demo-web/API; Host-02 chạy demo-db. Hai Host có Node Exporter và cAdvisor. Watchdog ở miền lỗi độc lập. Rack/Zone là nhãn giả lập.

| Nguồn | Đích | Dữ liệu / giao tiếp |
| --- | --- | --- |
| Node Exporter / cAdvisor | Prometheus | HTTP scrape /metrics |
| Prometheus | Blackbox | HTTP /probe; Blackbox kiểm tra endpoint |
| Grafana | Prometheus | PromQL qua HTTP API |
| Prometheus | Alertmanager | Alert firing/resolved |
| Alertmanager | IMS Backend | Webhook JSON |
| IMS Backend | SQLite | Alert, Incident, Topology, Experiment |
| Grafana | Kết quả Backend | Nguồn dữ liệu/panel tích hợp đề xuất |
| Watchdog | Kênh độc lập | Kiểm tra Stack và thông báo ngoài Stack |

Giao tiếp người dùng: Grafana, cấu hình YAML/CLI được cấp quyền, báo cáo thực nghiệm. Môi trường phát triển/triển khai: Ubuntu, Docker Compose, Python, SQLite và trình duyệt; phiên bản cụ thể khóa trong repository. Giả định: mạng Lab được phép, đồng bộ thời gian, đủ dữ liệu lịch sử; không giả định Cloud thật.

## 3.1. Giám sát hạ tầng

#### 3.1.4. Luồng dữ liệu (DFD)

![3.1.4-dfd](./DFD/3.1.4-dfd.png)

#### 3.1.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Cấu hình target và nhãn; kiểm tra scrape; truy vấn series; hiển thị hoặc No data. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.1.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Exporter / probe → Prometheus TSDB → Grafana. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### Flowchart – Luồng xử lý chính (3.1. Giám sát hạ tầng)

- **FC-01 – Host Registration | P0 | BR-01, BR-08**: ![FC-01 Flowchart](./flowcharts/FC-01-flowchart.png)
- **FC-02 – Multi-Host Monitoring | P0 | BR-01**: ![FC-02 Flowchart](./flowcharts/FC-02-flowchart.png)
- **FC-03 – CPU Monitoring | P0 | BR-02**: ![FC-03 Flowchart](./flowcharts/FC-03-flowchart.png)
- **FC-04 – RAM Monitoring | P0 | BR-02**: ![FC-04 Flowchart](./flowcharts/FC-04-flowchart.png)
- **FC-05 – Disk Monitoring | P0 | BR-02**: ![FC-05 Flowchart](./flowcharts/FC-05-flowchart.png)
- **FC-06 – Network Monitoring | P0 | BR-02**: ![FC-06 Flowchart](./flowcharts/FC-06-flowchart.png)
- **FC-07 – Uptime Monitoring | P0 | BR-02**: ![FC-07 Flowchart](./flowcharts/FC-07-flowchart.png)
- **FC-08 – Host Availability | P0 | BR-01, BR-03**: ![FC-08 Flowchart](./flowcharts/FC-08-flowchart.png)
- **FC-09 – Container Monitoring | P0 | BR-01**: ![FC-09 Flowchart](./flowcharts/FC-09-flowchart.png)
- **FC-10 – Service Monitoring | P0 | BR-03**: ![FC-10 Flowchart](./flowcharts/FC-10-flowchart.png)
- **FC-11 – Data Freshness | P0 | BR-02, BR-09**: ![FC-11 Flowchart](./flowcharts/FC-11-flowchart.png)
- **FC-12 – Host Grouping | P0 | BR-15, BR-16**: ![FC-12 Flowchart](./flowcharts/FC-12-flowchart.png)

## 3.2. Dashboard

#### 3.2.4. Luồng dữ liệu (DFD)

![3.2.4-dfd](./DFD/3.2.4-dfd.png)

#### 3.2.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Kiểm tra bộ lọc, truy vấn nguồn, hiển thị dữ liệu và lỗi nguồn. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.2.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Grafana → Prometheus / nguồn Incident → Panel. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### Flowchart – Luồng xử lý chính (3.2. Dashboard)

- **FC-13 – Host Dashboard | P0 | BR-01, BR-02**: ![FC-13 Flowchart](./flowcharts/FC-13-flowchart.png)
- **FC-14 – Service Dashboard | P0 | BR-03**: ![FC-14 Flowchart](./flowcharts/FC-14-flowchart.png)
- **FC-15 – Self-Monitoring Dashboard | P0 | BR-09**: ![FC-15 Flowchart](./flowcharts/FC-15-flowchart.png)
- **FC-16 – Historical Metrics | P0 | BR-02**: ![FC-16 Flowchart](./flowcharts/FC-16-flowchart.png)
- **FC-17 – Incident Visualization | P0 | BR-06, BR-12**: ![FC-17 Flowchart](./flowcharts/FC-17-flowchart.png)
- **FC-18 – Topology Visualization | P1 | BR-15**: ![FC-18 Flowchart](./flowcharts/FC-18-flowchart.png)

## 3.3. Cảnh báo

#### 3.3.4. Luồng dữ liệu (DFD)

![3.3.4-dfd](./DFD/3.3.4-dfd.png)

#### 3.3.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Đánh giá rule, route/group/inhibit, lưu sự kiện và trạng thái; ghi lỗi gửi. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.3.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Prometheus → Alertmanager → Webhook → Backend → SQLite. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### Flowchart – Luồng xử lý chính (3.3. Cảnh báo)

- **FC-19 – Alert Rules | P0 | BR-04**: ![FC-19 Flowchart](./flowcharts/FC-19-flowchart.png)
- **FC-20 – Alert Severity | P0 | BR-04**: ![FC-20 Flowchart](./flowcharts/FC-20-flowchart.png)
- **FC-21 – Alert Notification | P0 | BR-04**: ![FC-21 Flowchart](./flowcharts/FC-21-flowchart.png)
- **FC-22 – Alert History | P0 | BR-05**: ![FC-22 Flowchart](./flowcharts/FC-22-flowchart.png)
- **FC-23 – Recovery Detection | P0 | BR-05**: ![FC-23 Flowchart](./flowcharts/FC-23-flowchart.png)
- **FC-24 – Alert Grouping | P0 | BR-13**: ![FC-24 Flowchart](./flowcharts/FC-24-flowchart.png)
- **FC-25 – Alert Deduplication | P0 | BR-13**: ![FC-25 Flowchart](./flowcharts/FC-25-flowchart.png)
- **FC-26 – Alert Inhibition | P0 | BR-13**: ![FC-26 Flowchart](./flowcharts/FC-26-flowchart.png)
- **FC-27 – Alert Stability | P0 | BR-13**: ![FC-27 Flowchart](./flowcharts/FC-27-flowchart.png)

## 3.4. Nghiên cứu nâng cao

#### 3.4.4. Luồng dữ liệu (DFD)

![3.4.4-dfd](./DFD/3.4.4-dfd.png)

#### 3.4.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Xác thực sự kiện, tương quan, duyệt phụ thuộc, tính baseline; giữ bằng chứng và ghi lỗi. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.4.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Alert + graph + metric → Python → SQLite → kết quả; Watchdog → kênh độc lập. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### Flowchart – Luồng xử lý chính (3.4. Nghiên cứu nâng cao)

- **FC-28 – Self-Monitoring | P0 | BR-09**: ![FC-28 Flowchart](./flowcharts/FC-28-flowchart.png)
- **FC-29 – Independent Watchdog | P0 | BR-10**: ![FC-29 Flowchart](./flowcharts/FC-29-flowchart.png)
- **FC-30 – Dependency Management | P0 | BR-15, BR-16**: ![FC-30 Flowchart](./flowcharts/FC-30-flowchart.png)
- **FC-31 – Alert Correlation | P0 | BR-11**: ![FC-31 Flowchart](./flowcharts/FC-31-flowchart.png)
- **FC-32 – Incident Grouping | P0 | BR-11**: ![FC-32 Flowchart](./flowcharts/FC-32-flowchart.png)
- **FC-33 – Root Cause Analysis | P0 | BR-12**: ![FC-33 Flowchart](./flowcharts/FC-33-flowchart.png)
- **FC-34 – Impact Analysis | P0 | BR-12**: ![FC-34 Flowchart](./flowcharts/FC-34-flowchart.png)
- **FC-35 – Historical Baseline | P0 | BR-14**: ![FC-35 Flowchart](./flowcharts/FC-35-flowchart.png)
- **FC-36 – Anomaly Detection | P0 | BR-14**: ![FC-36 Flowchart](./flowcharts/FC-36-flowchart.png)
- **FC-37 – Predictive Monitoring | P1 | BR-14**: ![FC-37 Flowchart](./flowcharts/FC-37-flowchart.png)
- **FC-38 – Algorithm Comparison | P0 | BR-14**: ![FC-38 Flowchart](./flowcharts/FC-38-flowchart.png)
- **FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04**: ![FC-39 Flowchart](./flowcharts/FC-39-flowchart.png)

## 3.5. Kiểm thử và đánh giá

#### 3.5.4. Luồng dữ liệu (DFD)

![3.5.4-dfd](./DFD/3.5.4-dfd.png)

#### 3.5.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Ghi ground truth, gây lỗi, quan sát, khôi phục, tính KPI và xuất báo cáo. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.5.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Fault script → Lab → IMS → Experiment store → KPI. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### Flowchart – Luồng xử lý chính (3.5. Kiểm thử và đánh giá)

- **FC-40 – Fault Simulation | P0 | BR-07, BR-08**: ![FC-40 Flowchart](./flowcharts/FC-40-flowchart.png)
- **FC-41 – Experiment Tracking | P0 | BR-07**: ![FC-41 Flowchart](./flowcharts/FC-41-flowchart.png)
- **FC-42 – KPI Calculation | P0 | BR-07**: ![FC-42 Flowchart](./flowcharts/FC-42-flowchart.png)
- **FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07**: ![FC-43 Flowchart](./flowcharts/FC-43-flowchart.png)
- **FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07**: ![FC-44 Flowchart](./flowcharts/FC-44-flowchart.png)
- **FC-45 – Experiment Report | P0 | BR-07, BR-08**: ![FC-45 Flowchart](./flowcharts/FC-45-flowchart.png)

## 3.6. Mở rộng

#### 3.6.4. Luồng dữ liệu (DFD)

![3.6.4-dfd](./DFD/3.6.4-dfd.png)

#### 3.6.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Chỉ kích hoạt nếu được duyệt; xác thực quyền, xử lý lỗi và lưu kết quả. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.6.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Nguồn được phép → module mở rộng → kết quả. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### Flowchart – Luồng xử lý chính (3.6. Mở rộng)

- **FC-46 – Auto Discovery | P1 | BR-17**: ![FC-46 Flowchart](./flowcharts/FC-46-flowchart.png)
- **FC-47 – Auto Registration | P1 | BR-17**: ![FC-47 Flowchart](./flowcharts/FC-47-flowchart.png)
- **FC-48 – Automated Exporter Deployment | P1 | BR-18**: ![FC-48 Flowchart](./flowcharts/FC-48-flowchart.png)
- **FC-49 – Cloud Monitoring Integration | P1 | BR-18**: ![FC-49 Flowchart](./flowcharts/FC-49-flowchart.png)
- **FC-50 – ML-Based Anomaly Detection | P1 | BR-19**: ![FC-50 Flowchart](./flowcharts/FC-50-flowchart.png)
- **FC-51 – AI Incident Assistant | P2 | BR-20**: ![FC-51 Flowchart](./flowcharts/FC-51-flowchart.png)
- **FC-52 – Telegram Notification | P2 | BR-20**: ![FC-52 Flowchart](./flowcharts/FC-52-flowchart.png)
