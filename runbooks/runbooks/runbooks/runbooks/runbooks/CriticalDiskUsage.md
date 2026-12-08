# Runbook: CriticalDiskUsage

## 1. Ý nghĩa cảnh báo
Dung lượng ổ đĩa trống còn **dưới 5%** trong **1 phút**. Hệ thống có nguy cơ không thể ghi dữ liệu (SQLite/Prometheus TSDB bị lỗi).

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra ngay dung lượng trống và kích thước dữ liệu Docker/Prometheus:
  ```bash
  df -h /
  docker system df
  ```

## 3. Các bước xử lý (Mitigation)
1. Dọn dẹp khẩn cấp toàn bộ tài nguyên Docker rác và cache build:
   ```bash
   docker system prune -af
   ```
2. Cắt giảm log của các container đang chạy quá lớn:
   ```bash
   truncate -s 0 \$(docker inspect --format='{{.LogPath}}' <ten-container>)
   ```
3. Mở rộng dung lượng ổ đĩa hoặc giảm thời gian lưu trữ dữ liệu (retention) của Prometheus.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE** (Xử lý ngay lập tức).
