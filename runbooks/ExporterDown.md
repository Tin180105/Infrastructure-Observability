# Runbook: ExporterDown

## 1. Ý nghĩa cảnh báo
Prometheus mất kết nối tới exporter (`node-exporter`, `cadvisor`, hoặc stack giám sát) trong **1 phút**. Nếu kèm thêm tín hiệu down khác trên cùng host, bộ tương quan nâng mức thành `host_unreachable`.

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra `GET /incidents` để xác định lỗi exporter đơn lẻ hay chết toàn bộ host.
- Kiểm tra container exporter:
  ```bash
  docker ps -a | grep -E "node-exporter|cadvisor"
  ```

## 3. Các bước xử lý (Mitigation)
1. Khởi động lại exporter bị dừng:
   ```bash
   docker compose up -d <ten-exporter>
   ```
2. Kiểm tra firewall/cổng `9100` (Node Exporter) hoặc `8080` (cAdvisor). Nếu chết toàn bộ host, khởi động lại VM.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE**
