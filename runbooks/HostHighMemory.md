# Runbook: HostHighMemory

## 1. Ý nghĩa cảnh báo
Mức sử dụng RAM trên host vượt **85%** trong **2 phút** (`resource_saturation`).

## 2. Kiểm tra nhanh (Triage)
- Kiểm tra RAM trống trên host và từng container:
  ```bash
  free -h
  docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"
  ```

## 3. Các bước xử lý (Mitigation)
1. Khởi động lại container đang rò rỉ bộ nhớ:
   ```bash
   docker restart <ten-container>
   ```
2. Kiểm tra lại giới hạn `mem_limit` trong `docker-compose.yml`.

## 4. Liên hệ (Escalation)
- Nhóm phụ trách: **Infrastructure / Backend**

