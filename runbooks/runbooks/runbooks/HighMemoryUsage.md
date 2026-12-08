# Runbook: HighMemoryUsage

## 1. Ý nghĩa cảnh báo
Bộ nhớ RAM khả dụng giảm xuống thấp (mức sử dụng vượt **85%** trong **3 phút**), dễ dẫn đến lỗi `OOMKilled` (hệ điều hành tự động tắt ứng dụng).

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra dung lượng RAM trống trên máy chủ và từng container:
  ```bash
  free -h
  docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"
  ```

## 3. Các bước xử lý (Mitigation)
1. Xác định container đang bị rò rỉ bộ nhớ (memory leak) và khởi động lại:
   ```bash
   docker restart <ten-container>
   ```
2. Dọn dẹp bộ nhớ đệm (cache) không cần thiết của hệ điều hành nếu cần thiết.
3. Kiểm tra lại cấu hình `mem_limit` trong `docker-compose.yml`.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / Backend**
