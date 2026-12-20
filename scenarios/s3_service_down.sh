#!/usr/bin/env bash
set -euo pipefail

SERVICE_NAME="demo-app"
WAIT_SECONDS=75

LOG_DIR="logs"
LOG_FILE="${LOG_DIR}/s3_service_down_$(date +%Y%m%d_%H%M%S).log"

mkdir -p "$LOG_DIR"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S %z')] $1" | tee -a "$LOG_FILE"
}

log "=== BẮT ĐẦU KỊCH BẢN S3: SERVICE DOWN ($SERVICE_NAME) ==="

# 1. Ghi mốc bắt đầu
START_TS=$(date +%s)
log "[1/4] Ghi mốc bắt đầu sự cố (Epoch: $START_TS)"

# 2. Dừng dịch vụ demo-app
log "[2/4] Đang dừng dịch vụ: $SERVICE_NAME..."
docker compose stop "$SERVICE_NAME" >> "$LOG_FILE" 2>&1
log "-> Đã dừng $SERVICE_NAME thành công."

# 3. Chờ Prometheus kích hoạt alert EndpointDown và bắn Webhook lưu SQLite
log "[3/4] Đang chờ ${WAIT_SECONDS}s để hệ thống phát hiện lỗi, kích hoạt Alert và gọi Webhook..."
sleep "$WAIT_SECONDS"

# 4. Khôi phục dịch vụ demo-app
log "[4/4] Đang khôi phục dịch vụ: $SERVICE_NAME..."
docker compose start "$SERVICE_NAME" >> "$LOG_FILE" 2>&1
END_TS=$(date +%s)
DURATION=$((END_TS - START_TS))

log "-> Đã khởi động lại $SERVICE_NAME. Tổng thời gian gián đoạn: ${DURATION}s."
log "=== KẾT THÚC KỊCH BẢN S3 (Log lưu tại: $LOG_FILE) ==="
