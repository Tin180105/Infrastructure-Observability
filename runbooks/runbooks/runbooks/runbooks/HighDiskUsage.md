# Runbook: HighDiskUsage

## 1. Ý nghĩa cảnh báo
Dung lượng ổ đĩa trống tại phân vùng gốc (`/`) còn **dưới 15%** trong **5 phút**.

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra dung lượng ổ đĩa và các thư mục chiếm nhiều không gian nhất:
  ```bash
  df -h /
  du -sh /var/log/* /var/lib/docker/* 2>/dev/null | sort -hr | head -n 10
  ```

## 3. Các bước xử lý (Mitigation)
1. Dọn dẹp các Docker image, container, network không còn sử dụng:
   ```bash
   docker system prune -f
   ```
2. Xóa hoặc nén các file log cũ trong `/var/log/`.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / SRE**
