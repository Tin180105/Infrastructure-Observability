"""Backend N4.7: tương quan cảnh báo và chạy thí nghiệm. Không có giao diện web."""
import sqlite3
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import JSONResponse

from . import config, db


def create_app(db_path: str | None = None) -> FastAPI:
    path = db_path or config.db_path()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        db.init_db(path)
        yield

    app = FastAPI(title="N4.7 backend", version="0.1.0", lifespan=lifespan)

    @app.get("/health")
    def health():
        try:
            version = db.schema_version(path)
        except sqlite3.Error:
            return JSONResponse({"status": "degraded", "db": "down"}, status_code=503)
        return {"status": "ok", "db": "up", "schema_version": version}

    return app


app = create_app()
