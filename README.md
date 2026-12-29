# N4.7 - Lab giám sát máy chủ / container

Prometheus + Node Exporter + cAdvisor + Blackbox + Alertmanager + Grafana, cùng backend gom cảnh báo thành sự cố, giao diện giám sát (cổng 8082) và Watchdog trên VM2, chạy bằng Docker Compose.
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
- Tài khoản có quyền `sudo` trên cả hai máy.
- Internet ở lần dựng đầu để cài gói, tải image và build.

**Có 3 máy, mỗi khối lệnh đều ghi nhãn máy phải chạy**

| Nhãn | Là máy nào | Chạy gì | Gõ lệnh ở đâu |
| --- | --- | --- | --- |
| **[Máy chính]** | Máy Windows thật, đang chạy VMware | Trình duyệt và SSH. Không cài Docker, không chạy `up.sh` | PowerShell |
| **[VM1]** | Máy ảo thứ nhất, `host-01` | Prometheus, Grafana, Alertmanager, backend, giao diện 8082, `demo-app`, `demo-web` | Terminal của VM1 |
| **[VM2]** | Máy ảo thứ hai, `host-02` | `demo-db`, Watchdog, bộ thu số đo của VM2 | Terminal của VM2 |

**[VM1 và VM2]** nghĩa là chạy trên máy này xong thì chạy lại y hệt trên máy kia. Khối ghi một máy thì **không** dán sang máy khác.

| Bước | Máy chính | VM1 | VM2 |
| --- | :---: | :---: | :---: |
| 1. Cài công cụ và Docker | | x | x |
| 2. Cấp quyền chạy Docker | | x | x |
| 3. Cài SSH | thử kết nối | x | x |
| 4. Đặt IP tĩnh | | | x |
| 5. Tải mã nguồn, tạo `.env` | | x | x |
| 6. Dựng lab | | `./scripts/up.sh` (sau) | `./scripts/up.sh host2` (trước) |
| 7. Mở giao diện | x | | |

**Đặt tên máy trước khi làm**, để nhìn dấu nhắc lệnh là biết đang ở máy nào.

**[VM1]**

```bash
sudo hostnamectl set-hostname vm1
```

**[VM2]**

```bash
sudo hostnamectl set-hostname vm2
```

Mở lại terminal, dấu nhắc phải là `<user>@vm1` hoặc `<user>@vm2`. Nên cài hai máy ảo riêng. Nếu tạo VM2 bằng cách nhân bản (clone) thì clone trước khi dựng lab, và xem [Cả hai máy đều báo là VM2](#cả-hai-máy-đều-báo-là-vm2).

### Bước 1. Cài công cụ và Docker

Lệnh theo [hướng dẫn chính thức của Docker](https://docs.docker.com/engine/install/ubuntu/). Không dùng Docker bản snap: đường dẫn containerd khác với file compose. Nếu `snap list docker` có kết quả thì gỡ bằng `sudo snap remove docker` trước (mất container và dữ liệu của bản snap).

**[VM1 và VM2]**

```bash
# Công cụ cần cho lab
sudo apt update
sudo apt install -y ca-certificates curl git python3

# Gỡ các gói có thể xung đột; báo gói chưa cài là bình thường
for p in docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc; do
  sudo apt remove -y "$p" || true
done

# Thêm kho phần mềm của Docker
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

# Cài Docker Engine và Compose plugin
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Kiểm tra
sudo systemctl enable --now docker
sudo docker run --rm hello-world     # phải thấy "Hello from Docker!"
```

### Bước 2. Cấp quyền chạy Docker không cần `sudo`

**[VM1 và VM2]**

```bash
sudo usermod -aG docker "$USER"
```

Khởi động lại máy ảo (hoặc đăng xuất rồi đăng nhập lại) để quyền có hiệu lực, sau đó kiểm tra.

**[VM1 và VM2]**

```bash
id -nG | grep -w docker     # phải thấy docker
docker ps                   # không báo "permission denied"
docker compose version      # phải in ra phiên bản
```

Người trong nhóm `docker` có quyền tương đương `root` trên máy đó, nên chỉ thêm tài khoản dùng cho lab.

### Bước 3. Cài SSH

VM1 cần SSH để máy chính mở được giao diện. VM2 cần khi muốn dựng cả hai máy bằng một lệnh.

**[VM1 và VM2]**

```bash
sudo apt install -y openssh-server
sudo systemctl enable --now ssh
systemctl is-active ssh     # phải ra active
hostname -I                 # địa chỉ đầu tiên thường là IP của máy ảo
```

Máy ảo nào có `sudo ufw status` ra `active` thì mở cổng SSH trên máy đó: `sudo ufw allow OpenSSH`.

Thử kết nối.

**[Máy chính]**

```powershell
ssh <user>@<IP VM1>
```

Lần đầu gõ `yes`, rồi nhập mật khẩu của tài khoản trên VM1. Vào được thì gõ `exit` để thoát.

**Tùy chọn: VM1 vào VM2 không cần mật khẩu**, để dùng `./scripts/up.sh all`. Làm sau bước 4.

**[VM1]**

```bash
[ -f ~/.ssh/id_ed25519 ] || ssh-keygen -t ed25519     # Enter để nhận mặc định, để trống passphrase
ssh-copy-id <user>@<IP VM2>
ssh <user>@<IP VM2> hostname                          # in tên VM2, không hỏi mật khẩu
```

Sau bước 5, điền `VM2_SSH=<user>@<IP VM2>` vào `.env` của VM1. Không commit khóa SSH.

### Bước 4. Đặt IP tĩnh cho VM2

**[VM2]** Settings > Network > IPv4 > Manual, giữ nguyên gateway của mạng NAT. IP này phải khác IP của VM1. Khởi động lại rồi ghi lại IP mà `hostname -I` in ra.

**[VM1]** Kiểm tra, phải có trả lời:

```bash
ping -c 3 <IP VM2>
```

### Bước 5. Tải mã nguồn và tạo `.env`

**[VM1 và VM2]**

```bash
cd ~
git clone https://github.com/Tin180105/Infrastructure-Observability.git
cd Infrastructure-Observability
[ -f .env ] || cp .env.example .env     # đã có .env thì giữ nguyên, không ghi đè
nano .env
```

**Chỗ cần đổi IP trong `.env`**

| Dòng trong `.env` | Trên VM1 | Trên VM2 |
| --- | --- | --- |
| `DEMO_DB_HOST=` | **BẮT BUỘC đổi** thành IP của **VM2** (không phải IP của VM1) | Không dùng, để nguyên |
| `VM2_SSH=` | Chỉ điền khi dùng `up.sh all`: `<user>@<IP VM2>` | Để trống |
| `DEMO_DB_PASSWORD=` | Đặt một mật khẩu thử | Giống hệt VM1 |

Các dòng khác giữ nguyên. IP `192.168.53.50` có sẵn trong file chỉ là ví dụ. Ví dụ `hostname -I` trên VM2 in ra `192.168.109.50` thì `.env` **trên VM1** ghi:

```
DEMO_DB_HOST=192.168.109.50
```

- Không cần sửa IP trong `prometheus.yml`, `docker-compose.yml` hay file nào khác: tất cả lấy từ `DEMO_DB_HOST`.
- IP của VM1 không ghi vào `.env`. Chỉ dùng nó trong lệnh `ssh` trên máy chính ở bước 7.
- Đặt `DEMO_DB_PASSWORD` xong rồi mới dựng VM2. Mật khẩu chỉ được nhận ở lần tạo database đầu tiên, sửa `.env` sau đó không đổi được mật khẩu đã tạo.

**[VM1]** Kiểm tra IP đã điền đúng, phải có trả lời:

```bash
grep '^DEMO_DB_HOST=' .env
ping -c 3 "$(grep '^DEMO_DB_HOST=' .env | cut -d= -f2)"
```

### Bước 6. Dựng lab

Hai máy chạy hai lệnh khác nhau. VM2 làm trước.

**[VM2]** Chạy trước, có chữ `host2`:

```bash
cd ~/Infrastructure-Observability
./scripts/up.sh host2
```

Chờ in `Xong: host-02 đã chạy`, rồi mới sang VM1.

**[VM1]** Chạy sau, **không** có chữ `host2`:

```bash
cd ~/Infrastructure-Observability
./scripts/up.sh
```

Đạt khi VM1 in `Target: 13/13 UP`. Nếu báo `Permission denied` ở chính file script: `chmod +x scripts/up.sh scripts/down.sh scenarios/*.sh`. Nếu báo `permission denied` khi gọi Docker: làm lại bước 2.

### Bước 7. Mở giao diện trên máy chính

Các cổng trên VM1 chỉ mở ở `127.0.0.1`, nên gõ IP của VM1 vào trình duyệt sẽ không vào được. Mở thẳng trình duyệt trong VM1, hoặc chạy lệnh sau trong PowerShell và giữ cửa sổ đó mở.

**[Máy chính]**

```powershell
ssh -L 8082:127.0.0.1:8082 -L 8081:127.0.0.1:8081 -L 3000:127.0.0.1:3000 -L 9090:127.0.0.1:9090 -L 9093:127.0.0.1:9093 -L 8001:127.0.0.1:8001 -L 8080:127.0.0.1:8080 <user>@<IP VM1>
```

Sau đó, trên trình duyệt của máy chính, mở http://localhost:8082 (giao diện giám sát) và các địa chỉ `localhost` khác trong bảng ở mục 1.

- SSH báo không mở được một cổng (`Address already in use` hoặc `Permission denied` ở dòng `bind`): cổng đó trên Windows đang bận. Đổi số đầu tiên, ví dụ `-L 18082:127.0.0.1:8082`, rồi mở `http://localhost:18082`.
- Trang 8082 không mở được: trên **[VM1]** chạy `curl -s localhost:8082/healthz`, phải ra `ok`. Nếu không, xem `docker compose logs console`.

### Cả hai máy đều báo là VM2

`up.sh` báo "có vẻ là VM2" khi thấy container `n47-demo-db` đang chạy. Trên VM1 thì có hai khả năng: đã chạy nhầm `./scripts/up.sh host2` (hay gặp nhất là dán cả hai lệnh của bước 6 vào cùng một máy), hoặc VM1 được clone từ VM2 đã dựng lab. Trên VM2 thì câu báo này là đúng: VM2 chỉ chạy `./scripts/up.sh host2`, không cần chạy lệnh nào nữa.

**[VM1 và VM2]** Kiểm tra:

```bash
hostname
hostname -I
cat /etc/machine-id
docker ps --format '{{.Names}}'
```

**[VM1]** Gỡ phần chạy nhầm (không xóa dữ liệu):

```bash
cd ~/Infrastructure-Observability
./scripts/down.sh host2
```

Nếu `machine-id` của hai máy trùng nhau thì đó là máy clone, làm thêm:

1. **[VM1]** Tạo machine-id mới:

   ```bash
   sudo rm -f /etc/machine-id /var/lib/dbus/machine-id
   sudo systemd-machine-id-setup
   sudo ln -s /etc/machine-id /var/lib/dbus/machine-id
   ```

2. **[VM1]** Settings > Network > IPv4: đổi về Automatic (DHCP), hoặc đặt IP khác VM2.
3. **[Máy chính]** Tắt VM1, vào VMware > Settings > Network Adapter > Advanced > MAC Address, bấm **Generate**, rồi bật lại VM1.

Xong thì đặt lại tên máy, sửa `DEMO_DB_HOST` trong `.env` của VM1 nếu cần, và làm lại bước 6.

## 1. Chạy lab

Trước khi chạy, cả hai máy phải có `.env` đã sửa theo [bước 5](#bước-5-tải-mã-nguồn-và-tạo-env). Dựng VM2 trước, VM1 sau. Thiếu `DEMO_DB_HOST` thì mọi lệnh `docker compose` trên VM1 đều báo lỗi.

**IP của VM2 chỉ khai ở một nơi:** `DEMO_DB_HOST` trong `.env` của VM1 (xem IP bằng `hostname -I` trên VM2). Prometheus, Blackbox và Alertmanager dùng tên `host-02`, trỏ tới IP này. VM2 đổi IP thì sửa `.env` trên VM1 rồi chạy lại `./scripts/up.sh` trên VM1; cảnh báo của IP cũ có thể còn vài phút mới hết.

### Một lệnh dựng/gỡ lab

| Việc | VM2 (host-02) | VM1 (host-01) |
| --- | --- | --- |
| Dựng | `./scripts/up.sh host2` | `./scripts/up.sh` |
| Gỡ, giữ dữ liệu | `./scripts/down.sh host2` | `./scripts/down.sh` |
| Gỡ và XÓA dữ liệu | `./scripts/down.sh host2 --volumes` | `./scripts/down.sh --volumes` (phải gõ `XOA` để xác nhận) |

- Dựng VM2 trước, rồi VM1. `up.sh` kiểm `.env`, cấu hình compose, dựng container, chờ các dịch vụ chính trả lời, rồi in số target UP/DOWN. Mã thoát khác 0 nếu dịch vụ chính không lên.
- Chạy cả hai máy từ VM1: đặt `VM2_SSH=user@<IP VM2>` (và `VM2_REPO_DIR` nếu repo trên VM2 không ở `~/Infrastructure-Observability`) trong `.env` của VM1, rồi `./scripts/up.sh all` hoặc `./scripts/down.sh all`. VM1 phải SSH được vào VM2 không cần mật khẩu, xem [bước 3](#bước-3-cài-ssh).
- Script tự dừng khi thấy container của máy kia đang chạy; trên máy trống thì không nhận ra được, nên xem kỹ đang đứng ở VM nào. `--help` để xem cách dùng.

Sau khi `git pull` trên máy nào thì gỡ rồi dựng lại trên máy đó để container nhận file cấu hình mới: **[VM2]** `./scripts/down.sh host2` rồi `./scripts/up.sh host2`; **[VM1]** `./scripts/down.sh` rồi `./scripts/up.sh`.

Các địa chỉ dưới đây đều do VM1 cung cấp. Mở bằng trình duyệt trong **[VM1]**, hoặc trên **[Máy chính]** khi cửa sổ SSH ở [bước 7](#bước-7-mở-giao-diện-trên-máy-chính) đang mở.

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

Lệnh trong mục này chạy trên **[VM1]**, tại thư mục repo.

1. Prometheus > Status > Targets: tất cả đều UP. `curl -s 'localhost:9090/api/v1/query?query=probe_success==0'` ra `"result":[]`.
2. Grafana > Dashboards > N4.7 > "Host và dịch vụ (tổng quan)": có số liệu sau khoảng 1 phút.
3. `curl -s 'localhost:8081/incidents?state=open'` ra `[]`. Alertmanager chỉ có `Watchdog`: cảnh báo này luôn bật để chứng minh đường cảnh báo còn sống.
4. Giao diện giám sát: `curl -s localhost:8082/healthz` ra `ok`; mở http://localhost:8082 thấy trang Tổng quan có số liệu.
5. Kiểm tra cú pháp luật cảnh báo:
   `docker compose exec prometheus promtool check rules /etc/prometheus/rules/alerts.yml`

## 3. Thử kịch bản

Ngưỡng và thời gian `for` trong `infra/prometheus/rules/alerts.yml` chỉ là giá trị nháp, sẽ chỉnh sau khi đo baseline và thống nhất với UTH, mentor VNPT.

**S1 - CPU cao** (cảnh báo `HostHighCpu` sau khoảng 3 phút, là số ước tính: gần 1 phút để trung bình 1 phút vượt 80%, cộng `for: 2m`; cần Internet để cài `stress-ng`).

**[VM1]**

```bash
docker compose exec ubuntu-target bash -c \
  "apt-get update && apt-get install -y stress-ng && stress-ng --cpu 0 --timeout 300s"
```

**S3 - Service down** (cảnh báo `EndpointDown`).

**[VM1]**

```bash
./scenarios/s3_service_down.sh     # tắt demo-app, chờ 150 giây, tự bật lại
```

Muốn chờ ngắn hơn thì chạy `WAIT_SECONDS=90 ./scenarios/s3_service_down.sh` thay cho lệnh trên.

Không cần dừng script; nếu bấm Ctrl+C, script vẫn tự bật lại dịch vụ. Xem trên trang demo:

| Sau khi gây lỗi | Trang demo |
| --- | --- |
| Vài giây | API "Lỗi", Web "Bị ảnh hưởng" |
| Khoảng 40-70 giây | 2 cảnh báo gom thành một sự cố, nguyên nhân gốc `demo-app`, ảnh hưởng `demo-web` |
| 150 giây | Dịch vụ được bật lại; sự cố đóng sau đó khoảng nửa phút đến một phút |

Cảnh báo của `demo-web` có thể tới trước `demo-app` một nhịp 15 giây; trong lúc đó gốc tạm hiện là `demo-web`, rồi tự sửa lại.

Minh chứng một lượt chạy: `docs/evidence/t56-s3-*`. Đặc tả các kịch bản: [scenarios/README.md](scenarios/README.md).

**S6 - Lỗi lan qua 3 tầng.**

**[VM2]** Gây lỗi, rồi chờ 1-2 phút và xem trang demo hoặc `/incidents`:

```bash
docker stop n47-demo-db
```

**[VM2]** Khôi phục:

```bash
docker start n47-demo-db
```

Kỳ vọng: 3 cảnh báo `EndpointDown` gom thành một sự cố, gốc `demo-db`, ảnh hưởng `demo-app` và `demo-web`.

**S8 - Hệ thống giám sát hỏng.** Dừng một thành phần trên VM1, xem Watchdog trên VM2.

**[VM1]** Gây lỗi:

```bash
docker compose stop prometheus        # hoặc alertmanager
```

**[VM2]** Sau vài phút `"state"` thành `"down"`:

```bash
curl -s localhost:9099/status
```

**[VM1]** Khôi phục, `"state"` trên VM2 về `"up"`:

```bash
docker compose start prometheus
```

Cách xử lý từng cảnh báo và phân biệt cảnh báo giả: thư mục [runbooks/](runbooks/).

**Trước mỗi lượt chạy:** `/incidents?state=open` phải ra `[]`, và chờ ít nhất 2 phút sau khi sự cố trước đã đóng, nếu không hai lượt có thể bị gom làm một.

**Sự cố bị treo.** Nếu lab bị tắt lúc đang có cảnh báo, backend không nhận được bản "đã hết", nên sự cố cũ vẫn mở và làm sai kết luận của lượt sau. Khi Alertmanager chỉ còn `Watchdog` mà `/incidents?state=open` vẫn khác `[]`, cất database cũ (không xóa) rồi chạy lại.

**[VM1]**

```bash
docker compose stop backend
docker compose run --rm --no-deps backend sh -c 'D=/data/backup-$(date +%Y%m%d-%H%M%S); mkdir "$D" && mv /data/lab.db* "$D"/ && ls -l "$D"'
docker compose start backend
```

**Prometheus báo Firing nhưng `/incidents` vẫn trống sau 90 giây.** Lab đã bị tắt giữa lúc có cảnh báo; Alertmanager nhớ là đã gửi nên trong 1 giờ (`repeat_interval`) không gửi lại. Xóa bộ nhớ của Alertmanager (chỉ mất lịch sử gửi).

**[VM1]**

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

Đã có `.env` ở cả hai máy ([bước 5](#bước-5-tải-mã-nguồn-và-tạo-env)).

**[VM2]** Chạy trước, `demo-db` phải healthy:

```bash
./scripts/up.sh host2
```

**[VM1]** Chạy sau, `demo-app` và `demo-web` phải OK:

```bash
./scripts/up.sh
```

Lưu ý: đừng chạy lại `cp .env.example .env` trên VM1, vì `DEMO_DB_HOST` sẽ bị ghi đè về giá trị mẫu và `/health` sẽ báo `db: down`. Cần đặt IP tĩnh cho VM2, vì IP đổi thì mọi thứ phụ thuộc vào nó đều hỏng.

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

Chạy trên **[VM1]**, trừ khi ghi khác.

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

GitHub Actions (`.github/workflows/ci.yml`) chạy các bước này khi push hoặc mở pull request vào `main`, `develop`. Chạy tay tại thư mục gốc của repo.

**[VM1]**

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
| `frontend/` | Giao diện giám sát, cổng 8082 ([hướng dẫn](frontend/README.md)) |
| `watchdog/` | Canh hệ thống giám sát từ VM2 |
| `demo-app/` | Dịch vụ mẫu và trang demo |
| `scenarios/`, `runbooks/` | Kịch bản lỗi; cách xử lý từng cảnh báo |
| `scripts/` | Dựng, gỡ lab; đo baseline |
| `data/baseline/` | Số đo lúc bình thường |
| `docs/` | Yêu cầu, thiết kế, minh chứng ([mục lục](docs/README.md)); [khảo sát dữ liệu public](docs/public-datasets.md) |
