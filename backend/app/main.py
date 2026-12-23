"""Backend N4.7: tương quan cảnh báo và chạy thí nghiệm. Không có giao diện web."""
import sqlite3
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, Query, Request
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from starlette.concurrency import run_in_threadpool

from . import config, db
from .webhook import WebhookPayload, utc_now_iso

WEBHOOK_PATH = "/webhook/alertmanager"


def create_app(db_path: str | None = None) -> FastAPI:
    path = db_path or config.db_path()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        db.init_db(path)
        yield

    app = FastAPI(title="N4.7 backend", version="0.2.0", lifespan=lifespan)

    @app.get("/health")
    def health():
        try:
            version = db.schema_version(path)
        except sqlite3.Error:
            return JSONResponse({"status": "degraded", "db": "down"}, status_code=503)
        return {"status": "ok", "db": "up", "schema_version": version}

    @app.post(WEBHOOK_PATH)
    async def alertmanager_webhook(request: Request):
        # Ghi giờ nhận trước mọi xử lý khác: đây là t_notify (T38 mục 2.2).
        received_at = utc_now_iso()
        raw = (await request.body()).decode("utf-8", errors="replace")
        try:
            payload = WebhookPayload.model_validate_json(raw)
        except ValidationError as exc:
            # 4xx: Alertmanager không gửi lại, tránh lặp vô hạn với payload hỏng.
            return JSONResponse(
                {"detail": exc.errors(include_url=False, include_input=False)},
                status_code=422,
            )
        try:
            event_id = await run_in_threadpool(db.save_webhook, path, received_at, raw, payload)
        except sqlite3.Error:
            # 5xx: Alertmanager sẽ gửi lại, nên không mất cảnh báo khi db tạm lỗi.
            return JSONResponse({"detail": "db error"}, status_code=503)
        return {"event_id": event_id, "alerts": len(payload.alerts), "received_at": received_at}

    @app.get("/webhook/episodes")
    def webhook_episodes(limit: int = Query(50, ge=1, le=1000)):
        """Mỗi đợt cảnh báo một dòng: t_firing (startsAt), t_notify, t_resolved."""
        return db.episodes(path, limit)

    @app.get("/alerts")
    def alerts(
        status: Literal["firing", "resolved"] | None = None,
        limit: int = Query(50, ge=1, le=1000),
    ):
        """Mỗi đợt cảnh báo một dòng, kèm nhãn topology (T55)."""
        return db.list_alerts(path, status, limit)
    return app


app = create_app()
