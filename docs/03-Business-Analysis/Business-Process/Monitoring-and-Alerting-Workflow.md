# Quy trình nghiệp vụ cốt lõi — IMS (N4.7)

> Nguồn: BRD v1.0 (Mục 8.3 Luồng hoạt động & Mục 9 Nội dung nghiên cứu và phát triển).

## 1. Luồng thu thập Metrics & Hiển thị (Monitoring Flow)
1. **Exporters** (`Node Exporter`, `cAdvisor`, `Blackbox Exporter`) thu thập số liệu hệ điều hành, container và trạng thái HTTP/TCP endpoint trên các máy chủ Lab (`host-01`, `host-02`).
2. **Prometheus** định kỳ scrape dữ liệu từ các Target được khai báo và gắn nhãn topology (`env`, `zone`, `rack`, `host`, `service`, `tier`).
3. **Grafana** truy vấn Prometheus bằng PromQL để hiển thị 3 nhóm Dashboard:
   - Host Dashboard
   - Service / Container Dashboard
   - Self-Monitoring (Stack Health) Dashboard

## 2. Luồng Cảnh báo, Tương quan & Phân tích sự cố (Alerting & Correlation Flow)
1. **Prometheus** đánh giá luật cảnh báo (`Alert Rules`) theo ngưỡng và khoảng xác nhận `for`.
2. Khi vi phạm đủ `for`, cảnh báo chuyển sang trạng thái `firing` và đẩy sang **Alertmanager**.
3. **Alertmanager** thực hiện `grouping`, `deduplication`, `inhibition` (dùng làm baseline giảm nhiễu đối chứng) rồi gửi Webhook (`firing` / `resolved`) về **Backend Python**.
4. **Backend** chuẩn hóa nhãn, lưu sự kiện vào **SQLite**, chạy:
   - **Alert Correlation**: kết hợp cửa sổ thời gian + đồ thị phụ thuộc (`Host–VM–Container–Service`) để gom vào `Incident`.
   - **Root Cause Analysis (RCA)**: đề xuất nguyên nhân nghi ngờ kèm bằng chứng (nếu thiếu bằng chứng ghi `chưa xác định`).
   - **Impact Analysis**: duyệt đồ thị (tránh chu trình) để liệt kê thành phần có nguy cơ và đối chiếu probe/metrics xác nhận ảnh hưởng thực tế.
5. Khi sự cố kết thúc (`resolved`), Backend ghi nhận thời điểm phục hồi để tính KPI (`Detection Time`, `Notification Time`, `Recovery Detection Time`, `Alert Reduction Rate`, `Correlation Accuracy`, ...).

## 3. Luồng Tự giám sát & Watchdog độc lập (Self-Monitoring Flow)
1. Stack tự giám sát tình trạng Prometheus, Alertmanager, Grafana, Target (`up == 0`) và đường Webhook.
2. **Watchdog độc lập** (chạy ngoài miền lỗi của IMS) định kỳ kiểm tra hoạt động IMS và gửi cảnh báo qua kênh độc lập khi Stack chính mất khả năng phản hồi.

## 4. Luồng Phát hiện bất thường (Anomaly Detection Flow)
1. Thu thập dữ liệu lịch sử bình thường trong Lab → làm sạch mẫu thiếu → chia tập **xây dựng baseline** và tập **kiểm thử** theo thời gian (tránh rò rỉ dữ liệu tương lai).
2. Chạy song song ít nhất 2 phương pháp (ví dụ: `Static Threshold` đối chứng với `Rolling Z-score`, `MAD`, `Moving Average`, `Seasonal Baseline`, `Holt-Winters`, `predict_linear`, hoặc `Isolation Forest`).
3. Đối chiếu nhãn bất thường và tính `Precision`, `Recall`, `F1-score`, `False Positive Rate`, `Detection Delay`.
4. Chuyển kết quả bất thường thành cảnh báo thực nghiệm (`FC-39`) có nhãn, thời gian, giá trị quan sát, baseline và bằng chứng.

## 5. Luồng Mở rộng Auto Discovery (P1)
`Khai báo dải mạng được cấp quyền (CIDR)` → `Phát hiện đối tượng` → `Kiểm tra Exporter` → `Xác nhận điều kiện & loại trùng` → `Cập nhật Target vào Prometheus` → `Hiển thị Dashboard`.
