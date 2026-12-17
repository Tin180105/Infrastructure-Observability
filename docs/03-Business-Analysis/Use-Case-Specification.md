# Đặc tả Use Case (Use Case Specification) — IMS (N4.7)

> Chuyển thể từ BRD v1.0 (Mục 1.2, 2, 5, 7, 8.3, 9).

![Use Case Diagram](./Use-Case-Diagram.png)

## UC-01: Khai báo & Giám sát đa máy chủ, Container và Dịch vụ

- **Tác nhân (Actor):** Administrator, Operator
- **Liên kết BRD:** `FC-01 – FC-12, BR-01..03, BR-15`

1. Administrator khai báo Endpoint/Target và nhãn topology (`env`, `zone`, `rack`, `host`, `service`, `tier`) được cấp quyền.
2. Prometheus thực hiện scrape Node Exporter, cAdvisor và Blackbox Exporter theo chu kỳ.
3. Hệ thống phân biệt dữ liệu thiếu/stale với giá trị `0`; phân biệt mất Exporter với Host ngừng.
4. Operator theo dõi CPU, RAM, Disk, Network, Uptime, trạng thái Container và thời gian phản hồi HTTP/API.

## UC-02: Theo dõi Dashboard & Lịch sử Metrics

- **Tác nhân (Actor):** Operator, Viewer
- **Liên kết BRD:** `FC-13 – FC-18, BR-02, BR-06`

1. Người dùng mở Grafana và chọn 1 trong 3 nhóm Dashboard: Host, Service/Container, Self-Monitoring (Stack Health).
2. Lọc theo Host, Zone, Rack, Service và chọn khoảng thời gian lịch sử để xem xu hướng.
3. Khi có sự cố, xem thông tin Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng (`FC-17`).

## UC-03: Quản lý Luật cảnh báo & Giảm cảnh báo dư thừa

- **Tác nhân (Actor):** Administrator, Operator
- **Liên kết BRD:** `FC-19 – FC-27, BR-04, BR-05, BR-13`

1. Administrator cấu hình biểu thức PromQL, ngưỡng, severity (`Warning`/`Critical`) và thời gian xác nhận (`for`), kiểm thử bằng `promtool` trước khi áp dụng.
2. Khi vượt ngưỡng đủ thời gian `for`, Prometheus chuyển trạng thái `firing` gửi tới Alertmanager.
3. Alertmanager thực hiện `grouping`, `deduplication` và `inhibition` để giảm thông báo trùng/triệu chứng.
4. Alertmanager chuyển tiếp webhook (`firing`/`resolved`) về Backend lưu lịch sử và đối chiếu phục hồi.

## UC-04: Tự giám sát Monitoring Stack & Watchdog độc lập

- **Tác nhân (Actor):** Administrator, Operator
- **Liên kết BRD:** `FC-28 – FC-29, BR-09, BR-10`

1. Self-Monitoring Dashboard theo dõi tình trạng Prometheus, Grafana, Alertmanager, Target và lỗi webhook.
2. Watchdog chạy trên môi trường/miền lỗi độc lập định kỳ kiểm tra sức khỏe IMS.
3. Nếu IMS hoặc kênh cảnh báo chính lỗi, Watchdog gửi cảnh báo qua kênh độc lập và ghi nhận thời điểm phát hiện/phục hồi.

## UC-05: Tương quan cảnh báo, RCA & Phân tích phạm vi ảnh hưởng

- **Tác nhân (Actor):** Operator, Backend
- **Liên kết BRD:** `FC-30 – FC-34, BR-11, BR-12, BR-15`

1. Khi Demo App hoặc hạ tầng phát sinh lỗi dây chuyền (ví dụ DB lỗi → API lỗi → Web lỗi), Backend nhận các cảnh báo qua Webhook.
2. Backend kết hợp cửa sổ thời gian, nhãn đối tượng và đồ thị phụ thuộc (`Host–VM–Container–Service`) để gom thành 1 Incident có mã riêng.
3. Hệ thống đề xuất nguyên nhân nghi ngờ kèm bằng chứng (không khẳng định tuyệt đối; thiếu bằng chứng ghi `chưa xác định`).
4. Duyệt đồ thị phụ thuộc (tránh chu trình) để liệt kê thành phần có nguy cơ và đối chiếu metrics/probe để xác nhận ảnh hưởng thực tế.
5. Hai sự cố độc lập xảy ra cùng lúc không bị gom nhầm vào một Incident.

## UC-06: Xây dựng Baseline, Phát hiện bất thường & So sánh thuật toán

- **Tác nhân (Actor):** Nhóm phát triển, Operator
- **Liên kết BRD:** `FC-35 – FC-39, BR-14`

1. Thu thập dữ liệu lịch sử bình thường trong Lab, tách tập xây dựng baseline và tập kiểm thử theo thời gian.
2. Áp dụng ít nhất 2 phương pháp (`Static Threshold`, `predict_linear`, `Moving Average`, `Rolling Z-score`, `MAD`, `Seasonal Baseline`, `Holt-Winters`, `Isolation Forest`).
3. Ghi nhận điểm/khoảng lệch baseline kèm thời điểm, giá trị quan sát, baseline và phương pháp.
4. Chuyển kết quả bất thường thành cảnh báo thực nghiệm có bằng chứng (`FC-39`) và đánh giá Precision, Recall, F1, FPR, Detection Delay.

## UC-07: Mô phỏng sự cố, Thực nghiệm & Đánh giá KPI

- **Tác nhân (Actor):** Nhóm phát triển, Giảng viên, Mentor
- **Liên kết BRD:** `FC-40 – FC-45, BR-07, BR-08`

1. Chọn kịch bản từ `S1–S11` (tập trung 6 kịch bản bắt buộc `S1, S2, S3, S4, S6, S8`).
2. Gây lỗi có kiểm soát trong Lab và ghi nhận mã lần thử, cấu hình, mốc thời gian và ground truth.
3. Khôi phục hệ thống và thu thập các KPI: Detection Time, Notification Time, Recovery Detection Time, Alert Reduction Rate, Correlation/RCA Accuracy.
4. Xuất báo cáo thực nghiệm nêu rõ giới hạn và điều kiện tái lập.

## UC-08: Mở rộng — Auto Discovery, Cloud & AI/Telegram (P1/P2)

- **Tác nhân (Actor):** Administrator, Operator
- **Liên kết BRD:** `FC-46 – FC-52, BR-17..20`

1. (P1) Khai báo dải CIDR được cấp quyền → phát hiện Endpoint → kiểm tra Exporter → loại trùng → cập nhật Target.
2. (P1) Triển khai Exporter hàng loạt (Ansible) và thử giám sát VM Cloud có kiểm soát chi phí.
3. (P1) Thử nghiệm Isolation Forest phát hiện bất thường và trực quan hóa đồ thị Topology.
4. (P2) AI Incident Assistant tóm tắt bằng chứng (không tự thực thi) và gửi thông báo qua Telegram nếu được cấu hình.
