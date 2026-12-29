
# Thiết kế hệ thống giám sát hạ tầng (N4.7)

## 1. Mục đích và phạm vi

Tài liệu mô tả kiến trúc, thành phần, luồng dữ liệu, mô hình lưu trữ và giao tiếp API của hệ thống giám sát hạ tầng N4.7.

Hệ thống sử dụng Prometheus để thu thập metrics, Grafana để trực quan hóa, Alertmanager để quản lý cảnh báo và IMS Backend để tiếp nhận webhook, lưu sự kiện, truy vấn cảnh báo và tương quan sự cố.

Phạm vi triển khai hiện tại là môi trường lab gồm hai VM Ubuntu, Docker Compose, các dịch vụ giám sát và ứng dụng mô phỏng ba tầng.

## 2. Kiến trúc tổng thể

### 2.1. Mô hình triển khai

Hệ thống được triển khai trên hai VM:

| Máy | Thành phần |
|---|---|
| VM1 – Monitoring/Host-01 | Prometheus, Grafana, Alertmanager, Blackbox Exporter, Node Exporter, cAdvisor, IMS Backend, demo-web, demo-app |
| VM2 – Host-02 | demo-db (PostgreSQL), Node Exporter, cAdvisor, Watchdog |

Các nhãn `zone` và `rack` trong topology là nhãn mô phỏng phục vụ phân loại tài nguyên, không đại diện cho vị trí vật lý thực tế.

### 2.2. Các thành phần chính

| Thành phần | Chức năng |
|---|---|
| Prometheus | Thu thập và lưu trữ metrics theo chu kỳ; đánh giá các alert rules |
| Node Exporter | Cung cấp metrics hệ điều hành của máy chủ |
| cAdvisor | Cung cấp metrics về container |
| Blackbox Exporter | Kiểm tra khả năng truy cập endpoint thông qua probe |
| Alertmanager | Nhận cảnh báo từ Prometheus và gửi webhook đến IMS Backend |
| Grafana | Trực quan hóa metrics và dashboard |
| IMS Backend | Tiếp nhận webhook, lưu sự kiện, cung cấp API cảnh báo và incident |
| PostgreSQL | Cơ sở dữ liệu của ứng dụng demo, chạy trên VM2 |
| demo-web | Giao diện web mô phỏng |
| demo-app | API ứng dụng demo, kết nối đến demo-db |
| Watchdog | Chạy trên VM2 (`infra/host2/docker-compose.host2.yml`, cổng 9099); nhận tín hiệu mỗi phút từ Alertmanager, quá 150 giây không nhận thì ghi `STACK_DOWN` |

### 2.3. Sơ đồ kiến trúc

![Sơ đồ kiến trúc hệ thống](./vn/05-System-Design/System-Architecture.png)

Sơ đồ là kiến trúc đích theo BRD, chưa phải hiện trạng. Khác với mã nguồn hiện tại ở các điểm:

- Mới có 1 dashboard (`host-overview.json`), chưa đủ 3 nhóm; Grafana chưa đọc API của backend.
- Alertmanager chưa có luật `inhibit`. Backend chưa có phát hiện bất thường và ghi thí nghiệm.
- SQLite chỉ lưu webhook và cảnh báo; incident tính lại mỗi lần gọi API.
- Watchdog không chủ động kiểm từng dịch vụ mà nhận tín hiệu do Alertmanager gửi sang.

### 2.4. Topology

Topology được khai báo tại `infra/topology.yml`.

Các host logic:

- `monitoring-01`: máy chạy các thành phần giám sát và backend.
- `host-01`: máy chạy ứng dụng web và API demo.
- `host-02`: máy chạy cơ sở dữ liệu demo.

Các dịch vụ ứng dụng có quan hệ phụ thuộc:

```text
demo-web
   |
   v
demo-app (host-01)
   |
   v
demo-db (host-02)
```

Node Exporter và cAdvisor được triển khai trên hai host để thu thập thông tin máy chủ và container.

## 3. Luồng dữ liệu và xử lý

### 3.1. Thu thập metrics

1. Node Exporter cung cấp metrics hệ điều hành.
2. cAdvisor cung cấp metrics container.
3. Prometheus định kỳ scrape các exporter.
4. Blackbox Exporter thực hiện probe các endpoint được cấu hình.
5. Metrics được lưu trong Prometheus TSDB.

### 3.2. Xử lý cảnh báo

```text
Exporter / Blackbox
        |
        v
    Prometheus
        |
    Alert Rules
        |
        v
   Alertmanager
        |
      Webhook
        |
        v
    IMS Backend
        |
        v
      SQLite
```

Prometheus đánh giá alert rules. Khi cảnh báo được phát sinh hoặc giải quyết, Alertmanager gửi payload đến endpoint webhook của IMS Backend.

Backend kiểm tra payload, ghi nhận thời điểm tiếp nhận và lưu sự kiện vào SQLite.

### 3.3. Tương quan sự cố

Backend sử dụng dữ liệu cảnh báo và topology để thực hiện tương quan, xây dựng danh sách incident và xác định trạng thái incident.

API cung cấp danh sách incident và chi tiết từng incident. Phần thiết kế chi tiết thuật toán tương quan được trình bày trong tài liệu nghiên cứu T35.

### 3.4. Trực quan hóa

Grafana sử dụng Prometheus làm nguồn dữ liệu để truy vấn metrics bằng PromQL và hiển thị dashboard.

Các cấu hình provisioning datasource và dashboard nằm tại:

- `infra/grafana/provisioning/datasources/prometheus.yml`
- `infra/grafana/provisioning/dashboards/dashboards.yml`
- `infra/grafana/dashboards/`

## 4. Thiết kế dữ liệu

### 4.1. Cơ sở dữ liệu

IMS Backend sử dụng SQLite. Đường dẫn cơ sở dữ liệu trong cấu hình Docker Compose là `/data/lab.db`, được lưu trên volume `backend-data`.

Các bảng đang có trong `backend/app/db.py` (`schema_version` = 3):

- `meta`: lưu phiên bản schema.

- `webhook_events`: lưu thông tin mỗi lần Alertmanager gửi webhook.
- `webhook_alerts`: lưu các cảnh báo thuộc từng webhook event.
- `alerts`: mỗi đợt cảnh báo `(fingerprint, starts_at)` một bản ghi, kèm nhãn topology và các mốc `t_notify`, `t_resolved`; dựng từ `webhook_alerts`.

Quan hệ giữa các bảng:

```text
webhook_events (1) ------ (N) webhook_alerts (N) - - - (1) alerts
```

Bảng `webhook_alerts` liên kết với `webhook_events` thông qua `event_id`. Bảng `alerts` ghép với `webhook_alerts` theo `(fingerprint, starts_at)`, không có khóa ngoại.

Incident không lưu trong SQLite: backend tính lại từ bảng `alerts` và `infra/topology.yml` mỗi lần gọi `GET /incidents`. Các bảng `incidents`, `dependencies`, `experiments`, `anomaly_events` trong ERD là thiết kế dự kiến, chưa có trong mã nguồn.

### 4.2. Sơ đồ ERD

![Sơ đồ ERD](./vn/05-System-Design/ERD.png)

### 4.3. Tài liệu liên quan

- [Data Dictionary](./vn/05-System-Design/Data-Dictionary.md)
- [API Specification](./vn/05-System-Design/API-Specification.md)

## 5. Thiết kế API Backend

Backend được xây dựng bằng FastAPI. Các endpoint dưới đây được xác nhận từ mã nguồn `backend/app/main.py`.

| Phương thức | Endpoint | Chức năng |
|---|---|---|
| GET | `/health` | Kiểm tra trạng thái backend và SQLite |
| POST | `/webhook/alertmanager` | Nhận webhook từ Alertmanager |
| GET | `/webhook/episodes` | Truy vấn các đợt cảnh báo |
| GET | `/alerts` | Truy vấn danh sách cảnh báo |
| GET | `/topology` | Truy vấn topology |
| GET | `/incidents` | Truy vấn danh sách incident |
| GET | `/incidents/{incident_id}` | Truy vấn chi tiết incident |

### 5.1. Kiểm tra sức khỏe

`GET /health`

- Trả về HTTP 200 khi SQLite hoạt động.
- Trả về HTTP 503 khi database không khả dụng.

### 5.2. Tiếp nhận webhook

`POST /webhook/alertmanager`

Backend thực hiện:

1. Nhận nội dung webhook.
2. Ghi nhận thời điểm tiếp nhận `received_at`.
3. Kiểm tra cấu trúc payload.
4. Lưu webhook event và các alert vào SQLite.
5. Trả về `event_id`, số lượng alert và thời điểm tiếp nhận.

Các mã lỗi chính:

- HTTP 422: payload không hợp lệ.
- HTTP 503: lỗi khi ghi database.

### 5.3. Truy vấn dữ liệu

- `/webhook/episodes`: tham số `limit`, mặc định 50, giới hạn từ 1 đến 1000.
- `/alerts`: hỗ trợ lọc `status` gồm `firing` hoặc `resolved`, cùng tham số `limit`.
- `/incidents`: hỗ trợ lọc `state` gồm `open` hoặc `resolved`, cùng tham số `limit`.
- `/incidents/{incident_id}`: trả về HTTP 404 nếu không tìm thấy incident.

## 6. Triển khai hệ thống

### 6.1. Cấu hình triển khai

Các cấu hình chính:

| Đường dẫn | Nội dung |
|---|---|
| `docker-compose.yml` | Các dịch vụ chính trên VM1 |
| `infra/host2/docker-compose.host2.yml` | PostgreSQL, exporter và Watchdog trên VM2 |
| `infra/topology.yml` | Khai báo host, service và quan hệ phụ thuộc |
| `infra/prometheus/prometheus.yml` | Cấu hình scrape Prometheus |
| `infra/prometheus/rules/alerts.yml` | Các luật cảnh báo |
| `infra/alertmanager/alertmanager.yml` | Cấu hình Alertmanager |
| `infra/blackbox/blackbox.yml` | Cấu hình Blackbox Exporter |
| `infra/grafana/` | Provisioning và dashboard Grafana |

Phiên bản image được quản lý thông qua file `.env`.

### 6.2. Lưu trữ

Các Docker volume được khai báo trong Compose chính:

- `prometheus-data`
- `alertmanager-data`
- `grafana-data`
- `backend-data`

PostgreSQL trên VM2 sử dụng volume `demo-db-data` trong Compose riêng.

### 6.3. Cổng dịch vụ

Các cổng được ánh xạ trên cấu hình Compose chính:

| Dịch vụ | Cổng host |
|---|---:|
| Prometheus | 9090 |
| Node Exporter | 9100 |
| cAdvisor | 8080 |
| Blackbox Exporter | 9115 |
| Alertmanager | 9093 |
| Grafana | 3000 |
| demo-app | 8000 |
| demo-web | 8081 |
| IMS Backend | 8001 |
| Giao diện giám sát (console) | 8082 |

Các cổng trong bảng trên được bind vào `127.0.0.1` theo cấu hình Compose chính. Cổng của dịch vụ trên VM2 được khai báo riêng trong `infra/host2/docker-compose.host2.yml`.

## 7. Xử lý lỗi và giới hạn

- Backend trả trạng thái degraded khi không truy cập được SQLite.
- Webhook không hợp lệ bị từ chối, không ghi nhận như một sự kiện thành công.
- Lỗi đọc topology được trả về HTTP 503.
- Incident phụ thuộc vào dữ liệu cảnh báo và cấu hình topology.
- Prometheus lưu metrics theo thời gian retention được cấu hình trong Compose.
- Watchdog trên VM2 chỉ ghi log, chưa gửi email hay tin nhắn; VM2 tắt thì không còn ai canh stack.
- Các chức năng nghiên cứu như tương quan nâng cao và phát hiện bất thường cần được đối chiếu với tài liệu thiết kế và kết quả thực nghiệm tương ứng; không mặc định tất cả đều đã được triển khai đầy đủ.

## 8. Tài liệu tham chiếu

- [Tài liệu tổng quan dự án](./README.md)
- [Sơ đồ kiến trúc](./vn/05-System-Design/System-Architecture.png)
- [ERD](./vn/05-System-Design/ERD.png)
- [Data Dictionary](./vn/05-System-Design/Data-Dictionary.md)
- [API Specification](./vn/05-System-Design/API-Specification.md)
- [Topology](../infra/topology.yml)
- [Backend API source](../backend/app/main.py)
- [Docker Compose chính](../docker-compose.yml)
- [Docker Compose Host-02](../infra/host2/docker-compose.host2.yml)
- [Tài liệu tương quan cảnh báo T35](./T35-correlation-design.md)
- [API Specification (English)](./en/05-System-Design/API-Specification.md)
- [Câu hỏi nghiên cứu T38](./T38-research-questions.md)