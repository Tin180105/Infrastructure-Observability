# shellcheck shell=bash
# Hàm dùng chung cho scripts/up.sh và scripts/down.sh. Không chạy file này trực tiếp.

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck disable=SC2034  # dùng trong up.sh, down.sh
HOST2_COMPOSE="infra/host2/docker-compose.host2.yml"
cd "$REPO_DIR"

log()  { printf '\n\033[1;34m[%s] %s\033[0m\n' "$(date +%H:%M:%S)" "$*"; }
ok()   { printf '  \033[1;32mOK\033[0m   %s\n' "$*"; }
warn() { printf '  \033[1;33mCHÚ Ý\033[0m %s\n' "$*" >&2; }
die()  { printf '  \033[1;31mLỖI\033[0m  %s\n' "$*" >&2; exit 1; }

# Đọc một biến trong .env mà không source cả file (dòng KEY=VALUE cuối cùng, bỏ dấu nháy).
env_get() {
  local key="$1" val
  val="$(grep -E "^${key}=" .env 2>/dev/null | tail -n 1 | cut -d= -f2- || true)"
  val="${val%$'\r'}"
  val="${val%\"}"; val="${val#\"}"
  val="${val%\'}"; val="${val#\'}"
  printf '%s' "$val"
}

need_tools() {
  local t
  for t in docker curl; do
    command -v "$t" >/dev/null 2>&1 || die "Thiếu lệnh '$t'."
  done
  docker compose version >/dev/null 2>&1 || die "Chưa có Docker Compose plugin (lệnh 'docker compose')."
  docker info >/dev/null 2>&1 || die "Không gọi được Docker. Nếu báo permission denied: sudo usermod -aG docker \$USER, rồi đăng xuất và đăng nhập lại."
}

need_env() {
  [[ -f .env ]] || die "Chưa có file .env. Chạy: cp .env.example .env, sửa các giá trị cần thiết (xem README mục 1) rồi chạy lại."
}

# Container đang chạy trên máy này?
running() { grep -qx "$1" < <(docker ps --format '{{.Names}}'); }

# Chặn chạy nhầm máy: dựng host-01 trên VM2 hoặc ngược lại.
guard_host() {
  case "$1" in
    host1) running n47-demo-db    && die "Máy này đang chạy n47-demo-db, có vẻ là VM2. Trên VM2 dùng: ./scripts/${2}.sh host2" ;;
    host2) running n47-prometheus && die "Máy này đang chạy n47-prometheus, có vẻ là VM1. Trên VM1 dùng: ./scripts/${2}.sh (hoặc all)" ;;
  esac
  return 0
}

# Cổng TCP có mở không (timeout 3 giây).
tcp_open() { timeout 3 bash -c "</dev/tcp/$1/$2" >/dev/null 2>&1; }

# Chờ URL trả HTTP 2xx. Dùng cho Prometheus, Alertmanager, Grafana, backend, exporter.
wait_http() {
  local url="$1" name="$2" limit="${3:-90}" waited=0
  until curl -fsS -o /dev/null --max-time 3 "$url" 2>/dev/null; do
    if (( waited >= limit )); then warn "$name chưa sẵn sàng sau ${limit}s ($url)"; return 1; fi
    sleep 3; waited=$(( waited + 3 ))
  done
  ok "$name ($url)"
}

# Chờ URL trả lời bất kỳ mã HTTP nào. demo-app trả 503 khi db xuống mà vẫn là đã chạy.
wait_reply() {
  local url="$1" name="$2" limit="${3:-60}" waited=0 code
  while :; do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "$url" 2>/dev/null || true)"
    if [[ -n "$code" && "$code" != "000" ]]; then
      if [[ "$code" == 2* ]]; then ok "$name ($url -> $code)"; else warn "$name trả $code ($url)"; fi
      return 0
    fi
    if (( waited >= limit )); then warn "$name chưa trả lời sau ${limit}s ($url)"; return 1; fi
    sleep 3; waited=$(( waited + 3 ))
  done
}

# Chạy scripts/<action>.sh host2 trên VM2 qua SSH. Cần VM2_SSH trong .env.
run_on_vm2() {
  local action="$1"; shift
  local target dir
  target="$(env_get VM2_SSH)"
  dir="$(env_get VM2_REPO_DIR)"
  dir="${dir:-~/Infrastructure-Observability}"
  [[ -n "$target" ]] || die "Chế độ 'all' cần VM2_SSH trong .env của VM1 (ví dụ VM2_SSH=tai@<IP VM2>). Hoặc vào VM2 chạy: ./scripts/${action}.sh host2"
  command -v ssh >/dev/null 2>&1 || die "Thiếu lệnh ssh."
  log "VM2 ($target): ./scripts/${action}.sh host2 $*"
  # shellcheck disable=SC2029  # cố ý ghép lệnh ở máy này, ~ trong dir được VM2 tự hiểu
  ssh -t -o ConnectTimeout=5 "$target" "cd $dir && ./scripts/${action}.sh host2 $*" \
    || die "Lệnh trên VM2 thất bại (xem thông báo ở trên). Kiểm SSH tới VM2 và thư mục repo $dir trên VM2 (đặt VM2_REPO_DIR nếu khác)."
}