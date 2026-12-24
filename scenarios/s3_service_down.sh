#!/usr/bin/env bash
# S3 - Service down: dừng demo-app, chờ cảnh báo EndpointDown, rồi khôi phục.
# Chạy trên VM1: ./scenarios/s3_service_down.sh
set -Eeuo pipefail

SERVICE_NAME="demo-app"
# Cảnh báo tới backend sau khoảng 40-70 giây; phần còn lại để trình bày khi demo.
# Đổi nhanh: WAIT_SECONDS=90 ./scenarios/s3_service_down.sh
WAIT_SECONDS="${WAIT_SECONDS:-150}"

# Luôn chạy từ gốc repo để docker compose và logs/ đúng chỗ
cd "$(dirname "${BASH_SOURCE[0]}")/.."

RUN_ID="s3-$(date -u +%Y%m%dT%H%M%SZ)"
LOG_DIR="logs"
LOG_FILE="${LOG_DIR}/${RUN_ID}.log"
mkdir -p "$LOG_DIR"

# Mốc đo theo T38: UTC, ISO 8601, mili giây
now() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }

log() {
  echo "[$(now)] run_id=$RUN_ID $1" | tee -a "$LOG_FILE"
}

STOP_REQUESTED=false

# Đường khôi phục duy nhất: chạy khi xong, khi lỗi hoặc khi bị ngắt
restore_service() {
  local exit_code=$?

  if [[ "$STOP_REQUESTED" == "true" ]]; then
    log "t_clear=$(now)"
    if docker compose start "$SERVICE_NAME" >>"$LOG_FILE" 2>&1; then
      log "Đã khởi động lại $SERVICE_NAME"
    else
      log "[ERROR] Chưa khởi động lại được, chạy tay: docker compose start $SERVICE_NAME"
      exit_code=1
    fi
  fi

  log "Kết thúc S3, mã thoát $exit_code (log: $LOG_FILE)"
  exit "$exit_code"
}

trap restore_service EXIT

log "Bắt đầu S3: dừng $SERVICE_NAME"

# Đặt cờ TRƯỚC khi stop, để stop bị ngắt giữa chừng vẫn được khôi phục
STOP_REQUESTED=true
log "t_inject=$(now)"
docker compose stop "$SERVICE_NAME" >>"$LOG_FILE" 2>&1

log "Đã dừng, chờ ${WAIT_SECONDS}s để cảnh báo firing và webhook được gửi"
sleep "$WAIT_SECONDS"
