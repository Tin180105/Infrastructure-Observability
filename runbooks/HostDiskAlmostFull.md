# Runbook: HostDiskAlmostFull

## 1. Ý nghĩa cảnh báo
Dung lượng ổ đĩa trống tại `/` của host còn **dưới 15%** trong **5 phút** (`resource_saturation`).

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra dung lượng trống và thư mục chiếm nhiều không gian:
  ```bash
  df -h /
  docker system df
  ```

## 3. Các bước xử lý (Mitigation)
1. Dọn dẹp Docker image, container, cache thừa:
   ```bash
   docker system prune -af
   ```
2. Xóa các file log cũ hoặc file tạm trong `/var/log/` hoặc `/tmp/`.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE**
