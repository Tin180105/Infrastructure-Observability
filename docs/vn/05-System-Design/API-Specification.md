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

## Xử lý luồng sự kiện tương tác (Mục 3.1.6 – 3.6.6)

### 3.1.6. Xử lý luồng sự kiện tương tác
Luồng thành công: Exporter / probe → Prometheus TSDB → Grafana. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.2.6. Xử lý luồng sự kiện tương tác
Luồng thành công: Grafana → Prometheus / nguồn Incident → Panel. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.3.6. Xử lý luồng sự kiện tương tác
Luồng thành công: Prometheus → Alertmanager → Webhook → Backend → SQLite. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.4.6. Xử lý luồng sự kiện tương tác
Luồng thành công: Alert + graph + metric → Python → SQLite → kết quả; Watchdog → kênh độc lập. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.5.6. Xử lý luồng sự kiện tương tác
Luồng thành công: Fault script → Lab → IMS → Experiment store → KPI. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.6.6. Xử lý luồng sự kiện tương tác
Luồng thành công: Nguồn được phép → module mở rộng → kết quả. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

# 4. ĐẶC TẢ API BACKEND THỰC TẾ

Backend sử dụng FastAPI, phiên bản API hiện tại `0.3.0`. Các endpoint dưới đây được đối chiếu với `backend/app/main.py`.

## 4.1. Kiểm tra trạng thái backend

- **Method:** `GET`
- **Path:** `/health`
- **Mục đích:** Kiểm tra trạng thái backend và kết nối SQLite.
- **Thành công – HTTP 200:**

```json
{
  "status": "ok",
  "db": "up",
  "schema_version": 2
}
```

- **Lỗi – HTTP 503:** SQLite không hoạt động.

```json
{
  "status": "degraded",
  "db": "down"
}
```

## 4.2. Tiếp nhận webhook từ Alertmanager

- **Method:** `POST`
- **Path:** `/webhook/alertmanager`
- **Mục đích:** Tiếp nhận payload cảnh báo firing/resolved từ Alertmanager và lưu sự kiện vào SQLite.
- **Request:** JSON theo cấu trúc `WebhookPayload`.
- **Thời điểm nhận:** Backend ghi nhận `received_at` trước khi xử lý payload; đây là mốc `t_notify`.

**Thành công – HTTP 200:**

```json
{
  "event_id": 1,
  "alerts": 2,
  "received_at": "2026-12-24T00:00:00Z"
}
```

**Lỗi:**
- HTTP 422: Payload JSON không hợp lệ hoặc không đúng schema.
- HTTP 503: Lỗi SQLite khi lưu webhook.

## 4.3. Truy vấn các đợt cảnh báo

- **Method:** `GET`
- **Path:** `/webhook/episodes`
- **Mục đích:** Trả về danh sách các đợt cảnh báo, phục vụ thống kê thời gian phát hiện và thông báo.
- **Query parameter:** `limit`, mặc định 50, giới hạn từ 1 đến 1000.
- **Dữ liệu thời gian:** `startsAt` tương ứng `t_firing`; `received_at` tương ứng `t_notify`; `t_resolved` là thời điểm cảnh báo được giải quyết.

Ví dụ:

```http
GET /webhook/episodes?limit=50
```

## 4.4. Truy vấn cảnh báo

- **Method:** `GET`
- **Path:** `/alerts`
- **Mục đích:** Lấy danh sách cảnh báo đã lưu, kèm nhãn topology.
- **Query parameter:**
  - `status`: tùy chọn, nhận `firing` hoặc `resolved`.
  - `limit`: mặc định 50, giới hạn từ 1 đến 1000.

Ví dụ:

```http
GET /alerts?status=firing&limit=50
```

## 4.5. Truy vấn topology

- **Method:** `GET`
- **Path:** `/topology`
- **Mục đích:** Lấy danh sách host và service từ file topology.
- **Thành công:** HTTP 200, trả về hai trường `hosts` và `services`.
- **Lỗi:** HTTP 503 nếu file topology không đọc được, YAML không hợp lệ hoặc topology vi phạm quy tắc.

## 4.6. Truy vấn danh sách incident

- **Method:** `GET`
- **Path:** `/incidents`
- **Mục đích:** Gom nhóm cảnh báo thành incident, xác định nguyên nhân gốc và phạm vi ảnh hưởng.
- **Query parameter:**
  - `state`: tùy chọn, nhận `open` hoặc `resolved`.
  - `limit`: mặc định 50, giới hạn từ 1 đến 1000.

Ví dụ:

```http
GET /incidents?state=open&limit=50
```

- **Lỗi:** HTTP 503 nếu topology không hợp lệ hoặc không đọc được.

## 4.7. Truy vấn chi tiết incident

- **Method:** `GET`
- **Path:** `/incidents/{incident_id}`
- **Mục đích:** Lấy chi tiết một incident theo ID.
- **Path parameter:** `incident_id` là số nguyên.
- **Thành công:** HTTP 200, trả về thông tin incident.
- **Lỗi:** HTTP 404 nếu không tồn tại incident tương ứng; HTTP 503 nếu topology gặp lỗi.

## 4.8. Bảng tổng hợp endpoint

| Method | Endpoint | Chức năng |
|---|---|---|
| GET | `/health` | Kiểm tra backend và SQLite |
| POST | `/webhook/alertmanager` | Nhận webhook từ Alertmanager |
| GET | `/webhook/episodes` | Truy vấn các đợt cảnh báo |
| GET | `/alerts` | Truy vấn cảnh báo |
| GET | `/topology` | Truy vấn topology |
| GET | `/incidents` | Truy vấn danh sách incident |
| GET | `/incidents/{incident_id}` | Truy vấn chi tiết incident |

**Lưu ý:** Đây là các endpoint được khai báo trong backend hiện tại. Request/response chi tiết của từng danh sách cần đối chiếu thêm với các hàm trong `backend/app/db.py` và `backend/app/webhook.py`; ví dụ JSON ở trên chỉ minh họa cấu trúc, không thay thế dữ liệu trả về thực tế.