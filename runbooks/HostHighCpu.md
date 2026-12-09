# Runbook: HostHighCpu

## 1. Ý nghĩa cảnh báo
Mức sử dụng CPU trên host (`host-01` hoặc `host-02`) vượt **80%** trong **2 phút** (`resource_saturation`).

## 2. Kiểm tra nhanh (Triage)
- Xem biểu đồ CPU trên Grafana và kiểm tra container chiếm CPU:
  ```bash
  docker stats --no-stream
  ```

## 3. Các bước xử lý (Mitigation)
1. Xem log container đang tải cao (`demo-web`, `demo-app`, `demo-db`):
   ```bash
   docker logs --tail 100 <ten-container>
   ```
2. Khởi động lại container bị treo nếu cần:
   ```bash
   docker restart <ten-container>
   ```

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE**
