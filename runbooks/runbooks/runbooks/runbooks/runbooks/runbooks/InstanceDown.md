# Runbook: InstanceDown

## 1. Ý nghĩa cảnh báo
Prometheus không thể thu thập dữ liệu từ `node-exporter` (`up{job="node"} == 0`) trong **1 phút**. Máy chủ có thể đã tắt hoặc dịch vụ giám sát bị dừng.

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra kết nối mạng tới máy chủ (`ping <IP-server>`).
- Truy cập vào máy chủ và kiểm tra trạng thái container `node-exporter`:
  ```bash
  docker ps -a | grep node-exporter
  ```

## 3. Các bước xử lý (Mitigation)
1. Nếu container `node-exporter` bị dừng, khởi động lại bằng Docker Compose:
   ```bash
   docker compose up -d node-exporter
   ```
2. Kiểm tra firewall/cổng `9100` xem có bị chặn kết nối từ Prometheus hay không.
3. Nếu máy chủ vật lý/VM bị sập, tiến hành khởi động lại máy chủ trên hạ tầng quản lý.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE**
