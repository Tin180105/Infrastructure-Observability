# backend/ – tương quan cảnh báo và chạy thí nghiệm

Service Python 3.12 (FastAPI) + SQLite. Không có giao diện web; `/docs` chỉ là trang API tự sinh của FastAPI.

## Cấu trúc

| Đường dẫn | Nội dung | Task |
| --- | --- | --- |
| `app/main.py` | Tạo app, `GET /health` | T28 |
| `app/config.py`, `app/db.py` | Biến `DB_PATH`, khởi tạo SQLite | T28 |
| `app/correlation/` | Gom cảnh báo thành incident (còn trống) | T35, T56 |
| `app/experiments/` | Chạy thí nghiệm, tính chỉ số (còn trống) | T68 |
| `tests/` | pytest | T28 trở đi |

## Chạy (từ thư mục gốc repo)

```bash
docker compose up -d --build backend
curl -s localhost:8001/health      # {"status":"ok","db":"up","schema_version":1}
```

Cổng host là 8001 (8000 đã dùng cho demo-app). Trong mạng compose: `http://backend:8000`.
Dữ liệu nằm ở volume `backend-data`, file `/data/lab.db`.

## Test

```bash
docker run --rm -e PYTHONDONTWRITEBYTECODE=1 -v "$PWD/backend":/src:ro -w /src python:3.12-slim \
  sh -c "pip install -q -r requirements-dev.txt && pytest -q -p no:cacheprovider"
```
