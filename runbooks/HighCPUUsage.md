# Runbook: HighCPUUsage

## 1. Ý nghĩa cảnh báo
Mức sử dụng CPU trung bình trên máy chủ vượt ngưỡng **80%** trong hơn **2 phút**. Nếu không xử lý sớm, hệ thống có thể bị chậm phản hồi.

## 2. Kiểm tra nhanh (Triage)
- Mở Dashboard Grafana (**Node Exporter Full**) để xem biểu đồ CPU theo từng core.
- SSH vào máy chủ và kiểm tra container/tiến trình đang chiếm CPU:
  ```bash
  docker stats --no-stream
  top -b -n 1 | head -n 15
  ```

## 3. Các bước xử lý (Mitigation)
1. Xác định container gây tải cao (ví dụ `demo-app` hoặc `backend`).
2. Kiểm tra log gần nhất của container đó để tìm vòng lặp hoặc request bất thường:
   ```bash
   docker logs --tail 100 <ten-container>
   ```
3. Nếu tiến trình bị treo, khởi động lại container tạm thời:
   ```bash
   docker restart <ten-container>
   ```

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE**
