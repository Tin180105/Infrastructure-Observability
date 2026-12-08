# Runbook: CriticalCPUUsage

## 1. Ý nghĩa cảnh báo
Mức sử dụng CPU vượt ngưỡng nguy hiểm **95%** trong **1 phút**, có nguy cơ làm treo máy chủ hoặc gián đoạn toàn bộ dịch vụ.

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra ngay các container đang chạy và mức ăn CPU:
  ```bash
  docker stats --no-stream
  ```

## 3. Các bước xử lý (Mitigation)
1. Khởi động lại ngay container đang chiếm >90% CPU:
   ```bash
   docker restart <ten-container>
   ```
2. Giới hạn lại tài nguyên CPU trong `docker-compose.yml` nếu dịch vụ thường xuyên tràn tải.
3. Nếu hệ thống vẫn quá tải do lượng truy cập tăng đột biến, tạm thời giảm tần suất scrape hoặc scale thêm instance.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE** (Báo khẩn cho trưởng nhóm).
