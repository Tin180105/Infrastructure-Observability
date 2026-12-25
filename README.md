# N4.7 - Lab giám sát máy chủ / container

Prometheus + Node Exporter + cAdvisor + Blackbox + Alertmanager + Grafana, cùng backend gom cảnh báo thành sự cố và Watchdog trên VM2, chạy bằng Docker Compose.
Chỉ dùng cho lab cục bộ; không dùng credential sản xuất, không kết nối hệ thống thật.

**Mục lục:** [Tổng quan](#tổng-quan) · [Cài đặt từ đầu](#cài-đặt-từ-đầu) · [1. Chạy lab](#1-chạy-lab) · [2. Kiểm tra nhanh](#2-kiểm-tra-nhanh) · [3. Thử kịch bản](#3-thử-kịch-bản) · [demo-app](#demo-app-3-tầng-web--api--db) · [4. Ghi chú](#4-ghi-chú) · [5. Kiểm thử tự động](#5-kiểm-thử-tự-động) · [6. Kết quả đã đo](#6-kết-quả-đã-đo) · [7. Hạn chế](#7-hạn-chế) · [8. Cấu trúc repo và tài liệu](#8-cấu-trúc-repo-và-tài-liệu)

## Tổng quan

Đề tài N4.7, Học kỳ doanh nghiệp UTH - VNPT NET. Lab theo dõi 2 máy ảo, các container và một dịch vụ mẫu 3 tầng. Khi có lỗi, hệ thống phát cảnh báo, gom các cảnh báo liên quan thành một sự cố và chỉ ra nguyên nhân gốc theo bản đồ phụ thuộc (`infra/topology.yml`).

```
VM1 (host-01)                                                    VM2 (host-02)
demo-web -> demo-app ------------------------------------------> demo-db
Node Exporter, cAdvisor                                          Node Exporter, cAdvisor
      |                                                                |
      +------------------> Prometheus <--------------------------------+
Blackbox (gọi thử web,       |     |
api, cổng db) -------------->+     +--> Grafana
                             v
                        Alertmanager --(tín hiệu mỗi phút)-----> Watchdog
                             v
                        backend (SQLite): /alerts, /incidents
```

| Kịch bản | Nội dung | Chạy bằng |
| --- | --- | --- |
| S1, S2, S4, S5, S7 | CPU cao, đĩa đầy, CPU tăng ngắn, RAM cao, dịch vụ chập chờn | Lệnh tay, [scenarios/README.md](scenarios/README.md) |
| S3 | Dừng `demo-app` | `./scenarios/s3_service_down.sh` |
| S6 | Dừng `demo-db`, lỗi lan qua 3 tầng | Lệnh tay, [mục 3](#3-thử-kịch-bản) |
| S8 | Dừng chính hệ thống giám sát | Lệnh tay, [mục 3](#3-thử-kịch-bản) |
| S9 | Tắt hẳn một máy | Mới có đặc tả và test tự động, chưa chạy trên lab |

## Cài đặt từ đầu

Làm một lần trên máy mới. Đã dựng rồi thì sang [mục 1](#1-chạy-lab).

**Cần có**

- 2 máy ảo Ubuntu 24.04 (nhóm dùng VMware Workstation, mạng NAT), ping được nhau. Cấu hình nhóm đã chạy cho VM1: 2 CPU, khoảng 4 GB RAM, đĩa 40 GB.
- Trên cả hai máy: Docker Engine và Compose plugin cài theo [hướng dẫn chính thức](https://docs.docker.com/engine/install/ubuntu/), `git`, `curl`, `python3`. Không dùng Docker bản snap: đường dẫn containerd khác với file compose.
- Internet ở lần dựng đầu để tải image và build.

**Các bước**

1. Cả hai máy: cho phép chạy Docker không cần `sudo`, rồi đăng xuất và đăng nhập lại.

   ```bash
   sudo usermod -aG docker $USER
   docker compose version      # phải in ra phiên bản
   ```

2. VM2: đặt IP tĩnh (Settings > Network > IPv4 > Manual, giữ nguyên gateway của mạng NAT). Khởi động lại rồi ghi lại IP mà `hostname -I` in ra.
3. Cả hai máy: tải mã nguồn và tạo `.env`.

   ```bash
   cd ~
   git clone https://github.com/Tin180105/Infrastructure-Observability.git
   cd Infrastructure-Observability
   cp .env.example .env
   ```

4. Sửa `.env`: `DEMO_DB_PASSWORD` giống nhau ở hai máy; trên VM1, `DEMO_DB_HOST` là IP của VM2 ở bước 2.
5. VM2 chạy `./scripts/up.sh host2`, sau đó VM1 chạy `./scripts/up.sh`. Đạt khi VM1 in `Target: 13/13 UP`.

**Mở giao diện từ máy Windows.** Các cổng trên VM1 chỉ mở ở `127.0.0.1`, nên gõ IP của VM1 vào trình duyệt sẽ không vào được. Mở thẳng trình duyệt trong VM1, hoặc cài `openssh-server` trên VM1 rồi chạy lệnh sau trên Windows và giữ cửa sổ đó mở:

```
ssh -L 8081:127.0.0.1:8081 -L 3000:127.0.0.1:3000 -L 9090:127.0.0.1:9090 -L 9093:127.0.0.1:9093 -L 8001:127.0.0.1:8001 <user>@<IP VM1>
```

Sau đó dùng đúng các địa chỉ `localhost` trong bảng ở mục 1.

## 1. Chạy lab

Trước khi chạy: `cp .env.example .env`, rồi đặt `DEMO_DB_HOST` là IP tĩnh của VM2 (host-02) và `DEMO_DB_PASSWORD`. Dựng host-02 trước, xem mục "demo-app" bên dưới. Thiếu `DEMO_DB_HOST` thì mọi lệnh `docker compose` trên VM1 đều báo lỗi.

**IP của VM2 chỉ khai ở một nơi:** `DEMO_DB_HOST` trong `.env` của VM1 (xem IP bằng `hostname -I` trên VM2). Prometheus, Blackbox và Alertmanager dùng tên `host-02`, trỏ tới IP này. Đổi IP thì sửa `.env` rồi chạy lại `./scripts/up.sh`; cảnh báo của IP cũ có thể còn vài phút mới hết.

### Một lệnh dựng/gỡ lab

| Việc | VM2 (host-02) | VM1 (host-01) |
| --- | --- | --- |
| Dựng | `./scripts/up.sh host2` | `./scripts/up.sh` |
| Gỡ, giữ dữ liệu | `./scripts/down.sh host2` | `./scripts/down.sh` |
| Gỡ và XÓA dữ liệu | `./scripts/down.sh host2 --volumes` | `./scripts/down.sh --volumes` (phải gõ `XOA` để xác nhận) |

- Dựng VM2 trước, rồi VM1. `up.sh` kiểm `.env`, cấu hình compose, dựng container, chờ các dịch vụ chính trả lời, rồi in số target UP/DOWN. Mã thoát khác 0 nếu dịch vụ chính không lên.
- Chạy cả hai máy từ VM1: đặt `VM2_SSH=user@<IP VM2>` (và `VM2_REPO_DIR` nếu repo trên VM2 không ở `~/Infrastructure-Observability`) trong `.env` của VM1, rồi `./scripts/up.sh all` hoặc `./scripts/down.sh all`. VM1 phải SSH được vào VM2 không cần mật khẩu.
- Script tự dừng khi thấy container của máy kia đang chạy; trên máy trống thì không nhận ra được, nên xem kỹ đang đứng ở VM nào. `--help` để xem cách dùng.

Sau khi `git pull`, gỡ rồi dựng lại (`./scripts/down.sh`, `./scripts/up.sh`) để container nhận file cấu hình mới.

| Dịch vụ | Địa chỉ | Ghi chú |
|---|---|---|
| Giao diện giám sát | http://localhost:8082 | Trạng thái chung, máy, dịch vụ, số đo, sự cố, cảnh báo. Chỉ xem. Xem [frontend/README.md](frontend/README.md) |
| Trang demo | http://localhost:8081 | Trạng thái Web, API, Database; sự cố do backend kết luận; thử tải đọc/ghi |
| Grafana | http://localhost:3000/d/n47-host-overview | admin / admin-lab (xem .env). Dashboard nằm trong thư mục "N4.7" |
| Prometheus | http://localhost:9090 | Trang Status > Targets: các job phải UP. Trang Alerts: xem luật |
| Alertmanager | http://localhost:9093 | Xem cảnh báo đang kích hoạt |
| Backend | http://localhost:8001/incidents | Sự cố, nguyên nhân gốc, phạm vi ảnh hưởng. `/alerts`: từng cảnh báo |
| cAdvisor | http://localhost:8080 | Metric theo container |

Không dùng `docker compose down -v` hoặc `./scripts/down.sh --volumes` nếu cần giữ dữ liệu: mất luôn dữ liệu Prometheus, Grafana và backend. Không gỡ lab khi đang đo baseline.

## 2. Kiểm tra nhanh

1. Prometheus > Status > Targets: tất cả đều UP. `curl -s 'localhost:9090/api/v1/query?query=probe_success==0'` ra `"result":[]`.
2. Grafana > Dashboards > N4.7 > "Host và dịch vụ (tổng quan)": có số liệu sau khoảng 1 phút.
3. `curl -s 'localhost:8081/incidents?state=open'` ra `[]`. Alertmanager chỉ có `Watchdog`: cảnh báo này luôn bật để chứng minh đường cảnh báo còn sống.
4. Kiểm tra cú pháp luật cảnh báo:
   `docker compose exec prometheus promtool check rules /etc/prometheus/rules/alerts.yml`

## 3. Thử kịch bản

Ngưỡng và thời gian `for` trong `infra/prometheus/rules/alerts.yml` chỉ là giá trị nháp, sẽ chỉnh sau khi đo baseline và thống nhất với UTH, mentor VNPT.

**S1 - CPU cao** (cảnh báo `HostHighCpu` sau khoảng 3 phút, là số ước tính: gần 1 phút để trung bình 1 phút vượt 80%, cộng `for: 2m`; cần Internet để cài `stress-ng`):

```bash
docker compose exec ubuntu-target bash -c \
  "apt-get update && apt-get install -y stress-ng && stress-ng --cpu 0 --timeout 300s"
```

**S3 - Service down** (cảnh báo `EndpointDown`):

```bash
./scenarios/s3_service_down.sh                    # tắt demo-app, chờ 150 giây, tự bật lại
WAIT_SECONDS=90 ./scenarios/s3_service_down.sh    # chờ ngắn hơn
```

Không cần dừng script; nếu bấm Ctrl+C, script vẫn tự bật lại dịch vụ. Xem trên trang demo:

| Sau khi gây lỗi | Trang demo |
| --- | --- |
| Vài giây | API "Lỗi", Web "Bị ảnh hưởng" |
| Khoảng 40-70 giây | 2 cảnh báo gom thành một sự cố, nguyên nhân gốc `demo-app`, ảnh hưởng `demo-web` |
| 150 giây | Dịch vụ được bật lại; sự cố đóng sau đó khoảng nửa phút đến một phút |

Cảnh báo của `demo-web` có thể tới trước `demo-app` một nhịp 15 giây; trong lúc đó gốc tạm hiện là `demo-web`, rồi tự sửa lại.

Minh chứng một lượt chạy: `docs/evidence/t56-s3-*`. Đặc tả các kịch bản: [scenarios/README.md](scenarios/README.md).

**S6 - Lỗi lan qua 3 tầng.** Trên VM2:

```bash
docker stop n47-demo-db      # chờ 1-2 phút, xem trang demo hoặc /incidents
docker start n47-demo-db     # khôi phục
```

Kỳ vọng: 3 cảnh báo `EndpointDown` gom thành một sự cố, gốc `demo-db`, ảnh hưởng `demo-app` và `demo-web`.

**S8 - Hệ thống giám sát hỏng.** Trên VM1 dừng một thành phần, trên VM2 xem Watchdog:

```bash
docker compose stop prometheus        # VM1; hoặc alertmanager
curl -s localhost:9099/status         # VM2: sau vài phút "state" thành "down"
docker compose start prometheus       # VM1: khôi phục, "state" về "up"
```

Cách xử lý từng cảnh báo và phân biệt cảnh báo giả: thư mục [runbooks/](runbooks/).

**Trước mỗi lượt chạy:** `/incidents?state=open` phải ra `[]`, và chờ ít nhất 2 phút sau khi sự cố trước đã đóng, nếu không hai lượt có thể bị gom làm một.

**Sự cố bị treo.** Nếu lab bị tắt lúc đang có cảnh báo, backend không nhận được bản "đã hết", nên sự cố cũ vẫn mở và làm sai kết luận của lượt sau. Khi Alertmanager chỉ còn `Watchdog` mà `/incidents?state=open` vẫn khác `[]`, cất database cũ (không xóa) rồi chạy lại:

```bash
docker compose stop backend
docker compose run --rm --no-deps backend sh -c 'D=/data/backup-$(date +%Y%m%d-%H%M%S); mkdir "$D" && mv /data/lab.db* "$D"/ && ls -l "$D"'
docker compose start backend
```

**Prometheus báo Firing nhưng `/incidents` vẫn trống sau 90 giây.** Lab đã bị tắt giữa lúc có cảnh báo; Alertmanager nhớ là đã gửi nên trong 1 giờ (`repeat_interval`) không gửi lại. Xóa bộ nhớ của Alertmanager (chỉ mất lịch sử gửi):

```bash
docker compose rm -sf alertmanager
docker volume rm infrastructure-observability_alertmanager-data
docker compose up -d alertmanager
```

## demo-app (3 tầng: web – api – db)

`demo-app` là hệ thống mẫu để giám sát, gồm 3 tầng phụ thuộc nhau, chạy trên 2 host:

```
người dùng → demo-web (nginx) → demo-app (FastAPI) → demo-db (PostgreSQL)
```

| Tầng | Service | Chạy ở | Cổng |
| --- | --- | --- | --- |
| Web | `demo-web` | host-01 (VM1) | 127.0.0.1:8081 |
| Api | `demo-app` | host-01 (VM1) | 127.0.0.1:8000 |
| Db | `demo-db` | host-02 (VM2) | 5432 |

Chỉ dùng cho lab, mật khẩu thử `DEMO_DB_PASSWORD` trong `.env`, không dùng credential sản xuất.

### Chạy

```bash
cp .env.example .env       # CHỈ lần đầu, cả hai máy; DEMO_DB_PASSWORD giống nhau, VM1 đặt DEMO_DB_HOST = IP của VM2
./scripts/up.sh host2      # VM2 trước: demo-db healthy
./scripts/up.sh            # VM1 sau: demo-app, demo-web OK
```

Lưu ý: nếu chạy lại `cp .env.example .env` thì `DEMO_DB_HOST` bị ghi đè về giá trị mẫu và `/health` sẽ báo `db: down`. Cần đặt IP tĩnh cho VM2, vì IP đổi thì mọi thứ phụ thuộc vào nó đều hỏng.

### Endpoint

Gọi trực tiếp api ở `localhost:8000`. Qua web ở `localhost:8081` thì thêm tiền tố `/api` (trừ `/health`), ví dụ `localhost:8081/api/items`.

| Endpoint | Việc | Kết quả đúng |
| --- | --- | --- |
| `GET /health` | Kiểm tra cả chuỗi | 200 `{"status":"ok","db":"up"}`; 503 `{"status":"degraded","db":"down"}` khi db không nối được |
| `GET /items`, `POST /items?name=x` | Đọc và ghi db | Trả danh sách, `{"ok":true}` |
| `POST /load/cpu?seconds=30&workers=1` | Tải CPU | 202; CPU của `n47-demo-app` tăng; tối đa 60 giây, 2 nhân, một tải một lúc (409 nếu đang chạy) |
| `POST /load/db?rows=5000` | Ghi nhiều dòng vào db | `{"inserted":5000}`; tối đa 10000 dòng |
| `GET /load/db` | Đếm số dòng trong bảng `items` | `{"total":...}` |
| `DELETE /load/db` | Xóa tối đa 50000 dòng thử mỗi lần, gọi lại đến khi ra 0 | `{"deleted":...}` |
| `GET /load/status` | Xem tải CPU còn chạy không | `{"cpu_load_running": true/false}` |

### Cách kiểm nhanh (cho người nghiệm thu)

Chạy trên VM1, trừ khi ghi khác.

1. Build sạch: `docker compose build --no-cache demo-app && docker compose up -d demo-app demo-web`, rồi `docker compose ps` thấy cả hai Up.
2. Trang web: `curl -s -o /dev/null -w "%{http_code}\n" localhost:8081/` ra `200`; mở `http://localhost:8081` thấy trang có 3 ô trạng thái Web, API, Database đều "Hoạt động".
3. `/health`: `curl -s localhost:8000/health` và `curl -s localhost:8081/health` đều ra `ok`.
4. Ghi và đọc qua web: `curl -s -X POST "localhost:8081/api/items?name=test-1"` rồi `curl -s localhost:8081/api/items`. Trên VM2, `docker exec n47-demo-db psql -U demo -d demo -c 'select id, name from items;'` phải thấy `test-1`.
5. Tải CPU: `curl -s -X POST "localhost:8000/load/cpu?seconds=30&workers=1"` rồi `docker stats --no-stream n47-demo-app` thấy CPU tăng; gọi lại ngay lần hai phải ra 409.
6. Tải db: `curl -s -X POST "localhost:8000/load/db?rows=1000"` ra `{"inserted":1000}`; trên VM2 `select count(*) from items;` tăng đúng 1000.
7. Dừng db (chuỗi lỗi): trên VM2 `docker compose --project-directory . -f infra/host2/docker-compose.host2.yml stop demo-db`; trên VM1 `/health` ở cả hai cổng ra 503. Khôi phục bằng `start demo-db`.
8. Kịch bản S3: `docker compose stop demo-app` thì `localhost:8081/health` ra 502 còn `localhost:8081/` vẫn 200; `docker compose start demo-app` để khôi phục.
9. Tắt hẳn VM2: `time curl -s -w ' -> %{http_code}\n' localhost:8000/health` ra 503 sau khoảng 2 giây.
10. Giới hạn: các tham số vượt mức bị cắt về mức tối đa, không bị từ chối. `curl -s -X POST "localhost:8000/load/db?rows=20000"` ra `{"inserted":10000}`; `curl -s -X POST "localhost:8000/load/cpu?seconds=120&workers=8"` ra `{"seconds":60,"workers":2}` (HTTP 202).
11. `.env` không có trong git: `git ls-files | grep -x .env` không in gì, và `git check-ignore -v .env` chỉ ra dòng trong `.gitignore`.

## 4. Ghi chú

- Trên VM1, cổng chỉ mở ở 127.0.0.1. Riêng VM2 (host-02) phải mở cổng 5432, 9100, 8080, 9099 (Watchdog) ra mạng lab để VM1 truy cập; chỉ dùng trong mạng NAT của VMware, không đưa ra mạng ngoài.
- Docker Desktop (Windows/Mac) chạy container trong một VM Linux ẩn, nên Node Exporter đo VM đó, không đo máy thật.
  Khi đo baseline và demo nghiệm thu, nên chạy trên một máy Ubuntu chuẩn của nhóm.
- Nếu `cadvisor` lỗi trên Docker Desktop, xem log: `docker compose logs cadvisor`.
- Không commit file `.env` thật; chỉ commit `.env.example`.

## 5. Kiểm thử tự động

GitHub Actions (`.github/workflows/ci.yml`) chạy các bước này khi push hoặc mở pull request vào `main`, `develop`. Chạy tay tại thư mục gốc:

```bash
# backend
docker run --rm -e PYTHONDONTWRITEBYTECODE=1 -v "$PWD":/src:ro -w /src/backend python:3.12-slim \
  sh -c "pip install -q -r requirements-dev.txt && pytest -q -p no:cacheprovider"

# luật cảnh báo
docker run --rm -v "$PWD/infra/prometheus:/etc/prometheus:ro" --entrypoint promtool \
  prom/prometheus:v2.55.1 test rules /etc/prometheus/tests/alerts.test.yml
```

## 6. Kết quả đã đo

Lượt chạy thử trên lab, chưa phải KPI. Chỉ tiêu và số lượt chính thức chờ UTH và mentor VNPT thống nhất.

| Kịch bản | Kết quả | Số lượt | Minh chứng |
| --- | --- | --- | --- |
| S3, dừng `demo-app` | Cảnh báo đầu tiên tới backend sau 51,3 và 45,4 giây; hết sự cố sau khi bật lại 32,0 và 28,9 giây | 2 | `docs/evidence/t55-*`, `t56-s3-*` |
| S8, dừng Prometheus | VM2 ghi `STACK_DOWN` sau 226,8 giây | 1 | `docs/evidence/t57-*` |
| S8, dừng Alertmanager | VM2 ghi `STACK_DOWN` sau 115,9 giây | 1 | `docs/evidence/t57-*` |
| S8, dừng backend | VM2 nhận `EndpointDown` sau 63,4 giây | 1 | `docs/evidence/t57-*` |

Lượt S3 ngày 24/12: cảnh báo đầu tiên là của `demo-web`, nên gốc đúng `demo-app` có sau 60,4 giây.

## 7. Hạn chế

- Ngưỡng cảnh báo là giá trị nháp, đối chiếu với baseline 6,5 giờ trên một máy gần như nhàn rỗi.
- Mới có 1 trong 3 nhóm dashboard theo phạm vi (`Project-Scope.md` mục 3.1): còn thiếu dashboard riêng cho service/container và cho sức khỏe stack.
- Chưa có chống chập chờn, chưa có module phát hiện bất thường, chưa so bộ gom với `inhibit` của Alertmanager.
- Nguyên nhân gốc suy ra từ bản đồ phụ thuộc, không phải chứng minh nhân quả.
- Watchdog chỉ ghi log trên VM2, chưa gửi email hay tin nhắn. Các API trong lab không có xác thực.
- `zone`, `rack` và `monitoring-01` là nhãn giả lập; thực tế chỉ có 2 máy ảo.

## 8. Cấu trúc repo và tài liệu

| Đường dẫn | Nội dung |
| --- | --- |
| `docker-compose.yml`, `infra/host2/` | Dịch vụ trên VM1 và VM2 |
| `infra/` | Cấu hình Prometheus, luật cảnh báo, Alertmanager, Blackbox, Grafana, bản đồ phụ thuộc |
| `backend/` | Nhận cảnh báo, gom sự cố ([hướng dẫn](backend/README.md)) |
| `watchdog/` | Canh hệ thống giám sát từ VM2 |
| `demo-app/` | Dịch vụ mẫu và trang demo |
| `scenarios/`, `runbooks/` | Kịch bản lỗi; cách xử lý từng cảnh báo |
| `scripts/` | Dựng, gỡ lab; đo baseline |
| `data/baseline/` | Số đo lúc bình thường |
| `docs/` | Yêu cầu, thiết kế, minh chứng ([mục lục](docs/README.md)); [khảo sát dữ liệu public](docs/public-datasets.md) |
