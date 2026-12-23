# backend/ – tương quan cảnh báo và chạy thí nghiệm

Service Python 3.12 (FastAPI) + SQLite. Không có giao diện web; `/docs` chỉ là trang API tự sinh của FastAPI.

## Cấu trúc

| Đường dẫn | Nội dung | Task |
| --- | --- | --- |
| `app/main.py` | Tạo app và các endpoint | T28 |
| `app/config.py`, `app/db.py` | Biến `DB_PATH`, khởi tạo SQLite, lưu webhook | T28, T45 |
| `app/webhook.py` | Kiểu dữ liệu payload Alertmanager, giờ UTC | T45 |
| `app/correlation/` | Gom cảnh báo thành incident theo `infra/topology.yml` | T35, T56 |
| `app/experiments/` | Chạy thí nghiệm, tính chỉ số (còn trống) | T68 |
| `tests/` | pytest | T28 trở đi |

## Chạy (từ thư mục gốc repo)

```bash
docker compose up -d --build backend
curl -s localhost:8001/health      # {"status":"ok","db":"up","schema_version":3}
```

Cổng host là 8001 (8000 đã dùng cho demo-app). Trong mạng compose: `http://backend:8000`.
Dữ liệu nằm ở volume `backend-data`, file `/data/lab.db`.

## Webhook Alertmanager (T45)

| Endpoint | Việc |
| --- | --- |
| `POST /webhook/alertmanager` | Alertmanager gọi (URL trong compose: `http://backend:8000/webhook/alertmanager`). Ghi `received_at` (UTC, mili giây) trước mọi xử lý, lưu payload gốc vào `webhook_events`, từng cảnh báo vào `webhook_alerts`. Payload sai: 422 (Alertmanager không gửi lại); db lỗi: 503 (Alertmanager gửi lại) |
| `GET /webhook/episodes?limit=50` | Mỗi đợt cảnh báo (`fingerprint` + `startsAt`) một dòng: `t_firing` = `startsAt`, `t_notify` = lần đầu nhận bản firing, `t_resolved` = lần đầu nhận bản resolved |

Định nghĩa mốc: `claude/t38-muc-nghien-cuu.md` mục 2.2. Schema lên phiên bản 2; db cũ (phiên bản 1) tự thêm bảng khi khởi động.

```bash
curl -s localhost:8001/webhook/episodes | python3 -m json.tool
```

## Cảnh báo và incident (T55, T56)

| Endpoint | Việc |
| --- | --- |
| `GET /alerts?status=firing&limit=50` | Mỗi đợt cảnh báo một dòng, kèm nhãn topology |
| `GET /incidents?state=open&limit=50` | Cảnh báo đã gom thành incident: nguyên nhân gốc (`roots`), cảnh báo được giải thích (`explained`), service bị ảnh hưởng đã thấy (`affected_observed`) và có thể bị (`affected_potential`) |
| `GET /incidents/{id}` | Một incident |
| `GET /topology` | Topology đang đọc từ `infra/topology.yml` |

Incident được tính lại từ bảng `alerts` mỗi lần gọi, chưa lưu vào db. `incident_id` là `id` cảnh báo nhỏ nhất trong incident, nên khi hai incident hợp nhất thì id lớn hơn biến mất.

Luật gom: R1 theo chuỗi `depends_on`; R2 khi host chết (Node Exporter mất kết nối **và** có thêm tín hiệu down khác trên host đó); R3 chỉ gợi ý (`hints`), không gộp. Chưa có chống chập chờn (T80).

Trong compose, file được mount vào `/config/topology.yml`. Sửa `topology.yml` xong thì chạy `docker compose restart backend`.

```bash
curl -s localhost:8001/incidents | python3 -m json.tool
```

## Test

Mount cả repo vì test đọc `infra/topology.yml` và `infra/prometheus/prometheus.yml`.

```bash
docker run --rm -e PYTHONDONTWRITEBYTECODE=1 -v "$PWD":/src:ro -w /src/backend python:3.12-slim \
  sh -c "pip install -q -r requirements-dev.txt && pytest -q -p no:cacheprovider"
```
