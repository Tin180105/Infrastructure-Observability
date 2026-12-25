# Runbook: EndpointDown

## 1. Ý nghĩa cảnh báo

Cảnh báo `EndpointDown` xuất hiện khi endpoint `/health` của dịch vụ không phản hồi, tức `probe_success == 0` liên tục trong `30s` (`for: 30s`).

Các endpoint được giám sát trên VM1 (`host-01`):

- `demo-app`: http://localhost:8000/health
- `demo-web`: http://localhost:8081/health

**Lưu ý về phạm vi triển khai:**
- Probe `/metrics` hiện chưa triển khai.
- API `GET /incidents` đã có bản 1 (T56): `curl -s localhost:8001/incidents` trên VM1.
- Chức năng tương quan nhiều cảnh báo thành một incident, xác định dịch vụ gốc (ví dụ `demo-db`), đã có bản 1 và đã qua kiểm thử tự động, và một lượt S3 trên lab (`docs/evidence/t56-s3-*`); lỗi từ `demo-db` (S6) chưa có minh chứng trên lab, vẫn phải kiểm tra trực tiếp.

## 2. Kiểm tra nhanh (Triage)

### 2.1. Kiểm tra trên VM1 (host-01)

Kiểm tra trạng thái container:

```bash
sudo docker ps -a | grep -E "n47-demo-app|n47-demo-web"
```

Kiểm tra hai endpoint:

```bash
curl -i http://localhost:8000/health
curl -i http://localhost:8081/health
```

Kiểm tra log của `demo-app`:

```bash
sudo docker logs --tail 100 n47-demo-app
```

Có thể sử dụng thêm các lệnh sau để kiểm tra tài nguyên máy chủ:

```bash
top
free -h
```

### 2.2. Kiểm tra trên VM2 (host-02)

Nếu `/health` của `demo-app` trả về mã lỗi hoặc thông tin `"db":"down"`, kiểm tra database trên VM2.

Chạy tại thư mục gốc của repository:

```bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml ps
```

Kiểm tra log database:

```bash
sudo docker logs --tail 100 n47-demo-db
```

### 2.3. Phân biệt cảnh báo giả

Đối chiếu kết quả `curl`, trạng thái container, log và trạng thái `probe_success` trên Prometheus.

- Nếu endpoint lỗi liên tục và `probe_success == 0` đủ 30 giây, đây là dấu hiệu phù hợp với điều kiện kích hoạt cảnh báo.
- Nếu endpoint chỉ lỗi thoáng qua dưới 30 giây và đã hoạt động trở lại (`probe_success == 1`), chưa đủ điều kiện kích hoạt cảnh báo theo cấu hình `for: 30s`.
- Không kết luận dịch vụ đã phục hồi chỉ dựa trên trạng thái container `Up`; cần kiểm tra lại endpoint.

## 3. Các bước xử lý (Mitigation)

### 3.1. Trường hợp lỗi từ demo-db

Thực hiện trên VM2 (`host-02`).

Trước tiên, kiểm tra trạng thái và log database. Chỉ khởi động lại khi đã xác định nguyên nhân phù hợp và được phép thực hiện.

```bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml restart demo-db
```

Sau đó kiểm tra lại:

```bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml ps
sudo docker logs --tail 100 n47-demo-db
```

### 3.2. Trường hợp lỗi từ demo-app hoặc demo-web

Thực hiện trên VM1 (`host-01`).

Khởi động lại dịch vụ tương ứng:

```bash
sudo docker restart n47-demo-app
```

Hoặc:

```bash
sudo docker restart n47-demo-web
```

Kiểm tra lại endpoint:

```bash
curl -i http://localhost:8000/health
curl -i http://localhost:8081/health
```

### 3.3. Trường hợp cảnh báo chập chờn (Flapping)

- Kiểm tra log để xác định tình trạng container bị dừng và khởi động liên tục (crash loop).
- Kiểm tra cấu hình kết nối database trong `.env`, đặc biệt là `DEMO_DB_HOST` và `DEMO_DB_PASSWORD`.
- Theo dõi lại trạng thái endpoint và `probe_success` sau khi xử lý.

Chỉ xác nhận sự cố đã phục hồi khi endpoint phản hồi bình thường và cảnh báo chuyển về trạng thái không còn hoạt động.

## 4. Liên hệ (Escalation)

- **Nhóm phụ trách:** Application / Backend.
- **Thông tin cần cung cấp:** Tên dịch vụ bị lỗi, thời điểm phát hiện, kết quả kiểm tra endpoint, trạng thái container và log liên quan.
