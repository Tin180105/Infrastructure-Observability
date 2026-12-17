# Đặc tả Kiến trúc & API — IMS (N4.7)

> Nguồn: BRD v1.0 (Mục 8 Định hướng kiến trúc và công nghệ, Mục 9) đối chiếu với mã nguồn hiện tại (`backend/`, `demo-app/`).

![System Architecture](./System-Architecture.png)

## 1. Thành phần Stack & Vai trò (BRD Mục 8.1)

| Thành phần | Vai trò |
|---|---|
| Ubuntu | Môi trường máy chủ |
| Docker Compose | Triển khai Lab |
| Node Exporter | Metrics máy chủ |
| cAdvisor | Metrics Container |
| Blackbox Exporter | Kiểm tra Endpoint |
| Prometheus | Thu thập, lưu, truy vấn và đánh giá luật |
| Grafana | Dashboard |
| Alertmanager | Gom nhóm, định tuyến, gửi thông báo |
| Python | Module nghiên cứu |
| SQLite | Cảnh báo, sự cố và thực nghiệm |
| Watchdog | Giám sát độc lập |

## 2. Luồng giao tiếp & Giao thức (BRD Mục 8.2, 8.3)
- **Metrics Scraping:** Prometheus chủ động HTTP `GET /metrics` từ Node Exporter (`9100`), cAdvisor (`8080`), Blackbox Exporter (`9115/probe`).
- **Visualization:** Grafana truy vấn Prometheus qua HTTP PromQL API và đọc Incident/KPI từ nguồn dữ liệu hoặc API bổ sung của Backend.
- **Alert Webhook:** Alertmanager gửi HTTP `POST` (sự kiện `firing` / `resolved`) về Backend Python.
- **Independent Watchdog:** Kiểm tra độc lập từ ngoài miền lỗi IMS và gửi cảnh báo qua kênh riêng.

## 3. Đặc tả API Backend (`backend/` — cổng `8001` host / `8000` nội bộ Docker)

### 3.1. Endpoint đã triển khai (T28)
- **`GET /health`**
  - Mục đích: Kiểm tra trạng thái sống của Backend và kết nối SQLite (`schema_version`).
  - Response `200`: `{"status": "ok", "db": "up", "schema_version": 1}`
  - Response `503`: `{"status": "degraded", "db": "down"}`

### 3.2. Endpoint định hướng từ BRD (chờ triển khai ở T35, T55, T56, T68)
- **`POST /webhook/alertmanager`** (`FC-21`, `FC-22`, `FC-23`, Mục 8.2)
  - Nhận payload cảnh báo `firing` / `resolved` từ Alertmanager, chuẩn hóa nhãn (`env`, `zone`, `rack`, `host`, `service`, `tier`), lưu vào SQLite và kích hoạt bộ tương quan.
- **`GET /incidents`** & **`GET /incidents/{incident_code}`** (`FC-17`, `FC-31..34`)
  - Trả danh sách Incident, cảnh báo thành phần gốc, nguyên nhân nghi ngờ kèm bằng chứng (`confidence_status`: `suspected` / `undetermined`) và phạm vi ảnh hưởng (phân biệt `at_risk` và `confirmed`).
- **`GET /dependencies`** / **`POST /dependencies`** (`FC-30`)
  - Quản lý cạnh phụ thuộc `Host – VM – Container – Service` phục vụ RCA và Impact Analysis.
- **`GET /anomalies`** & **`POST /anomalies/evaluate`** (`FC-35..39`)
  - Lưu điểm bất thường, thực hiện so sánh thuật toán trên dữ liệu có nhãn và chuyển cảnh báo thực nghiệm có bằng chứng.
- **`POST /experiments`** & **`GET /experiments/{run_code}/kpi`** (`FC-41..45`)
  - Ghi nhận mã lần thử, kịch bản (`S1`–`S11`), ground truth và tính các KPI (Detection Time, Notification Time, Recovery Detection Time, Alert Reduction Rate, Correlation/RCA Accuracy).

## 4. Đặc tả API đối tượng giám sát mẫu (`demo-app/` — cổng `8000` / `8081` qua Nginx)
- `GET /health`: kiểm tra kết nối PostgreSQL (`200 ok` hoặc `503 degraded`).
- `GET /items`, `POST /items?name=...`: đọc/ghi dữ liệu thử nghiệm vào DB.
- `POST /load/cpu?seconds=30&workers=1`, `GET /load/status`: tạo tải CPU giả lập (giới hạn 60s, 2 worker, trả `409` nếu đang chạy).
- `POST /load/db?rows=1000`: ghi tối đa 10.000 dòng vào DB.
