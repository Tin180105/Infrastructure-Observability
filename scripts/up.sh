#!/usr/bin/env bash
# Dựng lab N4.7. Chạy từ bất kỳ thư mục nào trong repo.
#
#   ./scripts/up.sh          VM1 (host-01): Prometheus, Grafana, Alertmanager, backend, giao diện, demo-app, demo-web
#   ./scripts/up.sh host2    VM2 (host-02): demo-db, node-exporter, cadvisor, watchdog
#   ./scripts/up.sh all      Chạy trên VM1: dựng VM2 qua SSH rồi dựng VM1 (cần VM2_SSH trong .env)
#
# Dựng VM2 trước, VM1 sau. Cần file .env (xem README mục 1).
# Mã thoát khác 0 nếu có dịch vụ chính không lên.
#
# shellcheck source=scripts/_common.sh
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

usage() { sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

# In tóm tắt target của Prometheus: số UP/DOWN và lý do của từng target DOWN.
show_targets() {
  local json
  command -v python3 >/dev/null 2>&1 || { warn "Không có python3, bỏ qua bước kiểm target (xem Status > Targets trên Prometheus)."; return 0; }
  json="$(curl -fsS --max-time 5 'http://127.0.0.1:9090/api/v1/targets?state=active')" \
    || { warn "Không đọc được danh sách target từ Prometheus."; return 0; }
  python3 - "$json" <<'PY'
import json, sys
data = json.loads(sys.argv[1])["data"]["activeTargets"]
up = [t for t in data if t["health"] == "up"]
other = [t for t in data if t["health"] != "up"]
print(f"  Target: {len(up)}/{len(data)} UP")
for t in sorted(other, key=lambda t: (t["labels"].get("job", ""), t["labels"].get("instance", ""))):
    lab = t["labels"]
    err = (t.get("lastError") or "chưa scrape").strip()
    print(f"  \033[1;33m{t['health'].upper():7}\033[0m {lab.get('job','?')} / {lab.get('instance','?')}: {err[:110]}")
PY
}

up_host1() {
  guard_host host1 up
  log "Kiểm tra cấu hình (host-01)"
  local db_host fail=0
  db_host="$(env_get DEMO_DB_HOST)"
  [[ -n "$db_host" ]] || die "DEMO_DB_HOST trống trong .env (IP của VM2)."
  docker compose config -q || die "docker-compose.yml hoặc .env có lỗi (xem thông báo ở trên)."
  ok "docker compose config"
  if tcp_open "$db_host" 5432; then
    ok "Nối được demo-db ở $db_host:5432"
  else
    warn "Chưa nối được $db_host:5432 (VM2 tắt, chưa dựng host2 hoặc sai IP). demo-app sẽ báo db: down; vẫn dựng tiếp."
  fi

  log "Dựng container (host-01)"
  docker compose up -d --build --remove-orphans

  log "Chờ dịch vụ sẵn sàng (tối đa khoảng 90 giây mỗi dịch vụ)"
  wait_http  http://127.0.0.1:9090/-/ready     Prometheus   || fail=1
  wait_http  http://127.0.0.1:9093/-/ready     Alertmanager || fail=1
  wait_http  http://127.0.0.1:3000/api/health  Grafana      || fail=1
  wait_http  http://127.0.0.1:8001/health      backend      || fail=1
  wait_reply http://127.0.0.1:8000/health      demo-app     || fail=1
  wait_reply http://127.0.0.1:8081/            demo-web     || fail=1
  wait_http  http://127.0.0.1:8082/healthz     console      || fail=1

  if (( fail == 0 )); then
    log "Chờ Prometheus scrape (20 giây), rồi kiểm target"
    sleep 20
    show_targets
  fi

  log "Địa chỉ (trên VM1, hoặc qua SSH tunnel)"
  echo "  Giao diện    http://localhost:8082"
  echo "  Grafana      http://localhost:3000  (admin, mật khẩu trong .env)"
  echo "  Prometheus   http://localhost:9090"
  echo "  Alertmanager http://localhost:9093"
  echo "  demo-web     http://localhost:8081"

  (( fail == 0 )) || die "Có dịch vụ chưa lên. Xem: docker compose ps, docker compose logs <tên dịch vụ>."
  log "Xong: lab host-01 đã chạy."
}

up_host2() {
  guard_host host2 up
  log "Kiểm tra cấu hình (host-02)"
  local k waited=0 health
  for k in NODE_EXPORTER_VERSION CADVISOR_VERSION POSTGRES_VERSION DEMO_DB_PASSWORD; do
    [[ -n "$(env_get "$k")" ]] || die "$k trống trong .env của VM2."
  done
  docker compose --project-directory . -f "$HOST2_COMPOSE" config -q || die "$HOST2_COMPOSE hoặc .env có lỗi."
  ok "docker compose config"

  log "Dựng container (host-02)"
  docker compose --project-directory . -f "$HOST2_COMPOSE" up -d --remove-orphans

  log "Chờ dịch vụ sẵn sàng"
  until [[ "$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' n47-demo-db 2>/dev/null)" == healthy ]]; do
    if (( waited >= 90 )); then
      health="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' n47-demo-db 2>/dev/null || echo 'không thấy container')"
      die "demo-db chưa healthy sau 90s (trạng thái: $health). Xem: docker logs n47-demo-db"
    fi
    sleep 3; waited=$(( waited + 3 ))
  done
  ok "demo-db healthy"
  wait_http http://127.0.0.1:9100/metrics node-exporter || die "node-exporter không lên."
  wait_http http://127.0.0.1:8080/healthz cadvisor      || die "cadvisor không lên."
  log "Xong: host-02 đã chạy. Trên VM1 chạy ./scripts/up.sh (nếu chưa)."
}

mode="host1"
case "${1:-}" in
  ""|host1) mode="host1" ;;
  host2)    mode="host2" ;;
  all)      mode="all" ;;
  -h|--help) usage 0 ;;
  *) echo "Không hiểu tham số: $1" >&2; usage 1 ;;
esac
[[ $# -le 1 ]] || { echo "Thừa tham số: ${*:2}" >&2; usage 1; }

need_tools
need_env
case "$mode" in
  host1) up_host1 ;;
  host2) up_host2 ;;
  all)   guard_host host1 up; run_on_vm2 up; up_host1 ;;
esac
