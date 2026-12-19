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
