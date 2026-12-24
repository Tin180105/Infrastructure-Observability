# Runbook: ExporterDown

## 1. Ý nghĩa cảnh báo

Cảnh báo `ExporterDown` xuất hiện khi Prometheus không thể thu thập dữ liệu từ exporter hoặc thành phần giám sát, tức `up == 0` liên tục trong `1 phút` (`for: 1m`).

Các thành phần được giám sát gồm:

- `node-exporter`: Thu thập thông tin CPU, RAM, disk và network của máy chủ.
- `cadvisor`: Thu thập thông tin tài nguyên container.
- `blackbox-exporter`: Kiểm tra khả năng phản hồi của endpoint.

Nếu nhiều exporter trên cùng một host đồng thời mất kết nối, có thể cần kiểm tra tình trạng máy chủ hoặc kết nối mạng.

**Lưu ý về phạm vi triển khai:**
- API `GET /incidents` đã có bản 1 (T56): `curl -s localhost:8001/incidents` trên VM1. Vẫn cần kiểm tra trực tiếp trên từng VM.
- Chức năng tương quan nhiều cảnh báo để nâng mức thành `host_unreachable` đã có bản 1 và đã qua kiểm thử với dữ liệu mô phỏng, chưa xác nhận trên lab.

## 2. Kiểm tra nhanh (Triage)

### 2.1. Kiểm tra trên VM1 (host-01)

Kiểm tra trạng thái các container giám sát:

```bash
sudo docker ps -a | grep -E "node-exporter|cadvisor|blackbox"
```

Kiểm tra log của exporter gặp sự cố:

```bash
sudo docker logs --tail 100 n47-node-exporter
```

Nếu exporter khác gặp lỗi, thay tên container tương ứng trong lệnh trên.

### 2.2. Kiểm tra trên VM2 (host-02)

Thực hiện trên VM2 để kiểm tra exporter của host-02:

```bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml ps
```

Kiểm tra container và log của Node Exporter hoặc cAdvisor:

```bash
sudo docker ps -a | grep -E "node-exporter|cadvisor"
sudo docker logs --tail 100 <ten-container>
```

### 2.3. Kiểm tra kết nối và phân biệt cảnh báo giả

- Kiểm tra trạng thái container bằng `docker ps -a`.
- Kiểm tra log để xác định container có bị crash hoặc khởi động lại liên tục không.
- Kiểm tra khả năng truy cập cổng `9100` (Node Exporter) và `8080` (cAdvisor) từ máy Prometheus.
- Kiểm tra trạng thái target trên giao diện Prometheus tại `/targets`.

Nếu target chỉ mất kết nối thoáng qua và đã trở lại `UP` trước khi đủ 1 phút, chưa đủ điều kiện kích hoạt cảnh báo theo cấu hình `for: 1m`.

Nếu nhiều exporter trên cùng host đồng thời chuyển sang `DOWN`, cần kiểm tra thêm tình trạng VM và kết nối mạng.

## 3. Các bước xử lý (Mitigation)

### 3.1. Khởi động lại exporter bị dừng

Xác định đúng VM và container trước khi thực hiện.

Trên VM1, nếu exporter gặp lỗi:

```bash
sudo docker restart <ten-container>
```

Trên VM2, nếu exporter được quản lý bằng Compose:

```bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml restart <ten-service>
```

Thay `<ten-service>` bằng tên service thực tế trong file Compose.

### 3.2. Kiểm tra firewall và kết nối mạng

Kiểm tra khả năng kết nối giữa Prometheus và exporter qua các cổng:

- `9100`: Node Exporter.
- `8080`: cAdvisor.

Nếu không thể kết nối, kiểm tra firewall, địa chỉ IP và cấu hình scrape trong `prometheus.yml`.

### 3.3. Trường hợp nghi ngờ máy chủ không hoạt động

Nếu nhiều exporter trên cùng host đồng thời mất kết nối:

- Kiểm tra trạng thái hoạt động của VM.
- Kiểm tra kết nối mạng giữa VM và VM1 đang chạy Prometheus.
- Chỉ khởi động lại VM khi đã xác định máy chủ thực sự bị treo hoặc không thể phục hồi bằng biện pháp khác.

Sau khi xử lý, kiểm tra lại target trên Prometheus. Chỉ xác nhận phục hồi khi target chuyển về `UP` và cảnh báo không còn ở trạng thái `FIRING`.

## 4. Liên hệ (Escalation)

- **Nhóm phụ trách:** Infrastructure / SRE.
- **Thông tin cần cung cấp:** Tên exporter, host bị ảnh hưởng, thời điểm mất kết nối, trạng thái container, log lỗi và kết quả kiểm tra kết nối mạng.
