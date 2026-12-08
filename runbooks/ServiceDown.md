# Runbook: ServiceDown

## 1. Ý nghĩa cảnh báo
Ứng dụng `demo-app` ngừng hoạt động hoặc endpoint không phản hồi (`up{job="demo-app"} == 0`) trong **30 giây**. Người dùng đang bị ảnh hưởng trực tiếp.

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra trạng thái và log lỗi của container `demo-app`:
  ```bash
  docker ps -a | grep demo-app
  docker logs --tail 100 demo-app
  ```

## 3. Các bước xử lý (Mitigation)
1. Khởi động lại dịch vụ `demo-app`:
   ```bash
   docker compose up -d --force-recreate demo-app
   ```
2. Kiểm tra lại endpoint `/metrics` hoặc `/health` bằng lệnh `curl -I http://localhost:<port>/health`.
3. Nếu ứng dụng liên tục crash sau khi khởi động lại, kiểm tra commit gần nhất hoặc rollback về phiên bản ổn định trước đó.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Application / Backend**
