import os, time, multiprocessing as mp
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
import psycopg

DSN = (f"host={os.getenv('DB_HOST','demo-db')} dbname={os.getenv('DB_NAME','demo')} "
       f"user={os.getenv('DB_USER','demo')} password={os.environ['DB_PASSWORD']} connect_timeout=2")
MAX_SECONDS, MAX_WORKERS, MAX_ROWS = 60, 2, 10000   # giới hạn an toàn
app = FastAPI(title="n47 demo-app")
@app.exception_handler(psycopg.OperationalError)
async def db_unreachable(request: Request, exc: psycopg.OperationalError):
    # db chết hoặc không tới được: trả 503 thay vì 500
    return JSONResponse({"status": "degraded", "db": "down"}, status_code=503)
_procs: list[mp.Process] = []

def _burn(deadline: float):
    while time.time() < deadline:
        pass

def _busy() -> bool:
    _procs[:] = [p for p in _procs if p.is_alive()]
    return bool(_procs)

@app.get("/health")
def health():
    try:
        with psycopg.connect(DSN) as c:
            c.execute("SELECT 1")
        return {"status": "ok", "db": "up"}
    except Exception:
        return JSONResponse({"status": "degraded", "db": "down"}, status_code=503)

@app.get("/items")
def list_items():
    with psycopg.connect(DSN) as c:
        return c.execute("SELECT id, name FROM items ORDER BY id DESC LIMIT 50").fetchall()

@app.post("/items")
def add_item(name: str):
    with psycopg.connect(DSN) as c:
        c.execute("INSERT INTO items(name) VALUES (%s)", (name,))
    return {"ok": True}

@app.post("/load/cpu", status_code=202)
def load_cpu(seconds: int = 30, workers: int = 1):
    if _busy():
        raise HTTPException(409, "Đang có tải chạy")
    seconds, workers = min(seconds, MAX_SECONDS), min(workers, MAX_WORKERS)
    deadline = time.time() + seconds
    for _ in range(workers):
        p = mp.Process(target=_burn, args=(deadline,), daemon=True)
        p.start(); _procs.append(p)
    return {"seconds": seconds, "workers": workers}

@app.post("/load/db")
def load_db(rows: int = 1000):
    rows = min(rows, MAX_ROWS)
    with psycopg.connect(DSN) as c:
        c.execute("INSERT INTO items(name) SELECT 'load-'||g FROM generate_series(1,%s) g", (rows,))
    return {"inserted": rows}

@app.get("/load/db")
def count_db():
    # Đếm lại toàn bảng: vừa là tải đọc, vừa để đối chiếu số dòng đã ghi
    with psycopg.connect(DSN) as c:
        return {"total": c.execute("SELECT count(*) FROM items").fetchone()[0]}

@app.delete("/load/db")
def clean_db():
    # Chỉ xóa dòng do POST /load/db tạo, theo lô để không quá timeout của nginx
    with psycopg.connect(DSN) as c:
        done = c.execute("DELETE FROM items WHERE id IN (SELECT id FROM items "
                         "WHERE name ~ '^load-[0-9]+$' LIMIT 50000)").rowcount
    return {"deleted": done}

@app.get("/load/status")
def load_status():
    return {"cpu_load_running": _busy()}