# Runbook: EndpointDown

## 1. Ý nghĩa cảnh báo
Endpoint `/health` hoặc `/metrics` của một service (`demo-web`, `demo-app`, `demo-db`) không phản hồi (`for: 30s`). Nếu `demo-db` sập, bộ tương quan sẽ gom cả 3 cảnh báo thành 1 incident với gốc là `service:demo-db`.

## 2. Kiểm tra nhanh (Triage)
- Gọi `GET /incidents` để xem nguyên nhân gốc (`roots`) và dịch vụ bị kéo theo (`explained`).
- Kiểm tra container trên host:
  ```bash
  docker ps -a
  docker logs --tail 100 <service-goc>
  ```

## 3. Các bước xử lý (Mitigation)
1. Khởi động lại service gốc trước (ví dụ `demo-db` trước, sau đó `demo-app` và `demo-web` tự phục hồi):
   ```bash
   docker compose up -d --force-recreate <service-goc>
   ```
2. Nếu cảnh báo ở trạng thái `flapping` (chập chờn), kiểm tra lỗi crash loop hoặc cấu hình kết nối database.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Application / Backend**
