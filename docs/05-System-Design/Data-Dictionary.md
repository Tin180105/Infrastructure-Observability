# Từ điển Dữ liệu (Data Dictionary) — IMS (N4.7)

> Thiết kế dữ liệu từ BRD v1.0 (Mục 8.1, 8.2, `FC-12`, `FC-22`, `FC-30..34`, `FC-39`, `FC-41`) và `backend/app/db.py` (T28).

![Logical ERD](./ERD.png)

## 1. Nhãn Topology Prometheus

| Nhãn (Label) | Mục đích trong IMS | Ví dụ giá trị | Bắt buộc |
| --- | --- | --- | --- |
| env | Phân biệt môi trường triển khai | `lab` | Có |
| zone | Mô hình hóa vùng hạ tầng (DC/Cloud) | `zone-a` | Có |
| rack | Mô hình hóa tủ máy chủ (Data Center) | `rack-01`, `rack-02`, `rack-03` | Có |
| host | Định danh máy chủ vật lý / logic | `monitoring-01`, `host-01`, `host-02` | Có |
| service | Định danh thành phần dịch vụ / container | `demo-web`, `demo-app`, `demo-db`, `prometheus` | Có |
| tier | Tầng kiến trúc để phân tích phụ thuộc | `web`, `application`, `database`, `monitoring`, `infrastructure`, `container` | Có |

## 2. Schema SQLite (`lab.db`)

| Bảng (Table) | Cột (Column) | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
| --- | --- | --- | --- | --- |
| meta | key | TEXT | PRIMARY KEY | Tên khóa metadata (đã triển khai T28, ví dụ `schema_version`) |
| meta | value | TEXT | NOT NULL | Giá trị metadata (ví dụ `'1'`) |
| alerts | id | INTEGER | PRIMARY KEY | ID tự tăng sự kiện cảnh báo (định hướng T55) |
| alerts | fingerprint | TEXT | NOT NULL | Định danh duy nhất chuỗi nhãn cảnh báo từ Alertmanager |
| alerts | alertname | TEXT | NOT NULL | Tên luật cảnh báo (`HostHighCpu`, `EndpointDown`, ...) |
| alerts | severity | TEXT | NOT NULL | Mức độ: `warning` / `critical` (`FC-20`) |
| alerts | status | TEXT | NOT NULL | Trạng thái: `firing` / `resolved` (`FC-22`, `FC-23`) |
| alerts | labels_json | TEXT | NOT NULL | Nhãn chuẩn hóa (`host`, `service`, `tier`, `zone`, `rack`) |
| alerts | starts_at | DATETIME | NOT NULL | Thời điểm bắt đầu firing |
| alerts | ends_at | DATETIME | NULL | Thời điểm resolved |
| alerts | incident_id | INTEGER | FK → `incidents.id` | Liên kết cảnh báo với Incident (`FC-22`, `FC-32`) |
| incidents | id | INTEGER | PRIMARY KEY | ID nội bộ Incident (định hướng T56) |
| incidents | incident_code | TEXT | UNIQUE NOT NULL | Mã Incident hiển thị, ví dụ `INC-001` (`FC-32`) |
| incidents | status | TEXT | NOT NULL | Vòng đời Incident (`open` / `resolved`) |
| incidents | suspected_root_cause | TEXT | NULL | Nguyên nhân nghi ngờ hoặc `chưa xác định` nếu thiếu bằng chứng (`FC-33`) |
| incidents | evidence_json | TEXT | NOT NULL | Bằng chứng gốc kèm theo (`FC-31`, `FC-33`) |
| incidents | impacted_risk_json | TEXT | NULL | Danh sách thành phần có nguy cơ bị ảnh hưởng (`FC-34`) |
| incidents | impacted_confirmed_json | TEXT | NULL | Danh sách thành phần đã xác nhận ảnh hưởng qua probe/metrics (`FC-34`) |
| dependencies | id | INTEGER | PRIMARY KEY | ID cạnh phụ thuộc |
| dependencies | source_node | TEXT | NOT NULL | Thành phần nguồn (`Host` / `VM` / `Container` / `Service`) (`FC-30`) |
| dependencies | target_node | TEXT | NOT NULL | Thành phần phụ thuộc đích |
| dependencies | relation_type | TEXT | NOT NULL | Loại quan hệ (`runs_on`, `depends_on`) |
| experiments | id | INTEGER | PRIMARY KEY | ID thí nghiệm (định hướng T68) |
| experiments | run_code | TEXT | UNIQUE NOT NULL | Mã lần chạy thử nghiệm (`FC-41`) |
| experiments | scenario_id | TEXT | NOT NULL | Mã kịch bản `S1`–`S11` |
| experiments | config_snapshot | TEXT | NOT NULL | Cấu hình ngưỡng/cửa sổ thời gian lúc đo |
| experiments | ground_truth_json | TEXT | NOT NULL | Nhãn nguyên nhân gốc & mốc thời gian thực tế |
| experiments | kpi_metrics_json | TEXT | NULL | Kết quả KPI đo được (Mục 12) |
| anomaly_events | id | INTEGER | PRIMARY KEY | ID điểm bất thường (`FC-36`, `FC-39`) |
| anomaly_events | metric_name | TEXT | NOT NULL | Tên metric theo dõi |
| anomaly_events | method | TEXT | NOT NULL | Phương pháp phát hiện (`Z-score`, `MAD`, `Isolation Forest`...) |
| anomaly_events | observed_value | REAL | NOT NULL | Giá trị quan sát tại thời điểm phát hiện |
| anomaly_events | baseline_value | REAL | NOT NULL | Giá trị tham chiếu baseline |
| anomaly_events | detected_at | DATETIME | NOT NULL | Thời điểm phát hiện bất thường |
