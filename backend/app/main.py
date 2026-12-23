"""Backend N4.7: tương quan cảnh báo và chạy thí nghiệm. Không có giao diện web."""
import sqlite3
from contextlib import asynccontextmanager
from typing import Literal

import yaml
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from starlette.concurrency import run_in_threadpool

from . import config, db
from .correlation import TopologyError, correlate, load_topology
from .webhook import WebhookPayload, utc_now_iso

WEBHOOK_PATH = "/webhook/alertmanager"


def create_app(db_path: str | None = None, topology_path: str | None = None) -> FastAPI:
    path = db_path or config.db_path()
    topo_path = topology_path or config.topology_path()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        db.init_db(path)
        yield

    app = FastAPI(title="N4.7 backend", version="0.3.0", lifespan=lifespan)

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

    def topology_or_503():
        # Đọc mỗi lần gọi. File lỗi chỉ làm hỏng các endpoint này, webhook vẫn nhận.
        try:
            return load_topology(topo_path)
        except (OSError, yaml.YAMLError, TopologyError) as exc:
            raise HTTPException(503, f"topology error: {exc}") from exc

    @app.get("/topology")
    def topology():
        loaded = topology_or_503()
        return {"hosts": loaded.hosts, "services": loaded.services}

    @app.get("/incidents")
    def incidents(
        state: Literal["open", "resolved"] | None = None,
        limit: int = Query(50, ge=1, le=1000),
    ):
        """Cảnh báo đã gom thành incident, kèm nguyên nhân gốc và phạm vi ảnh hưởng (T56)."""
        found = correlate(db.all_alerts(path), topology_or_503())
        return [i for i in found if state in (None, i["state"])][:limit]

    @app.get("/incidents/{incident_id}")
    def incident(incident_id: int):
        for found in correlate(db.all_alerts(path), topology_or_503()):
            if found["incident_id"] == incident_id:
                return found
        raise HTTPException(404, "không có incident này")

    return app


app = create_app()
