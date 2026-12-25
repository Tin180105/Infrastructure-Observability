#!/usr/bin/env bash
# Gỡ lab N4.7.
#
#   ./scripts/down.sh             VM1 (host-01)
#   ./scripts/down.sh host2       VM2 (host-02)
#   ./scripts/down.sh all         Chạy trên VM1: gỡ VM1 rồi gỡ VM2 qua SSH (cần VM2_SSH trong .env)
#   ./scripts/down.sh --volumes   XÓA cả dữ liệu, phải gõ XOA để xác nhận (--yes: bỏ xác nhận)
#
# Mặc định GIỮ dữ liệu (volume).
# Không chạy --volumes khi đang đo baseline hoặc chạy test.
# Chỉ gỡ khi không còn sự cố đang mở, nếu không sự cố có thể bị treo (README mục 3).
#
# shellcheck source=scripts/_common.sh
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

usage() { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

mode="host1"; volumes=0; yes=0
for arg in "$@"; do
  case "$arg" in
    host1|host2|all) mode="$arg" ;;
    -v|--volumes)    volumes=1 ;;
    -y|--yes)        yes=1 ;;
    -h|--help)       usage 0 ;;
    *) echo "Không hiểu tham số: $arg" >&2; usage 1 ;;
  esac
done

confirm_delete() {
  (( volumes == 1 && yes == 0 )) || return 0
  local what="$1" answer
  [[ -t 0 ]] || die "--volumes cần xác nhận nhưng không có bàn phím; thêm --yes nếu chắc chắn."
  printf '\n  \033[1;31mSẼ XÓA VĨNH VIỄN dữ liệu: %s\033[0m\n' "$what"
  read -r -p "  Gõ XOA để xác nhận, phím khác để hủy: " answer
  [[ "$answer" == "XOA" ]] || die "Đã hủy, chưa gỡ gì."
}

down_host1() {
  guard_host host1 down
  local flags=(--remove-orphans)
  (( volumes == 1 )) && flags+=(--volumes)
  log "Gỡ host-01$( (( volumes == 1 )) && echo ' (XÓA dữ liệu)' || echo ', giữ dữ liệu')"
  docker compose down "${flags[@]}"
  ok "host-01 đã gỡ"
}

down_host2() {
  guard_host host2 down
  local flags=(--remove-orphans)
  (( volumes == 1 )) && flags+=(--volumes)
  log "Gỡ host-02$( (( volumes == 1 )) && echo ' (XÓA dữ liệu demo-db)' || echo ', giữ dữ liệu')"
  docker compose --project-directory . -f "$HOST2_COMPOSE" down "${flags[@]}"
  ok "host-02 đã gỡ"
}

need_tools
need_env
case "$mode" in
  host1)
    confirm_delete "Prometheus, Grafana, Alertmanager, backend (host-01)"
    down_host1 ;;
  host2)
    confirm_delete "demo-db (host-02)"
    down_host2 ;;
  all)
    guard_host host1 down
    [[ -n "$(env_get VM2_SSH)" ]] || die "Chế độ 'all' cần VM2_SSH trong .env của VM1. Chưa gỡ gì."
    confirm_delete "Prometheus, Grafana, Alertmanager, backend (host-01) và demo-db (host-02)"
    down_host1
    remote_flags=()
    (( volumes == 1 )) && remote_flags+=(--volumes --yes)
    run_on_vm2 down "${remote_flags[@]}" ;;
esac
log "Xong. Dựng lại: ./scripts/up.sh$( [[ $mode == host1 ]] || echo " $mode")"
