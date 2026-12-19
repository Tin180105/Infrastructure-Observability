"""T45: endpoint webhook, lưu payload, ghi t_notify và t_resolved.

Payload mẫu lấy từ webhook thật ghi ở T44 (docs/evidence/t44-webhook.txt, nhánh T44).
"""
import copy
import json
import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import WEBHOOK_PATH, create_app

FIRING = json.loads((Path(__file__).parent / "data" / "alertmanager_firing.json").read_text())


def resolved_of(payload: dict) -> dict:
    p = copy.deepcopy(payload)
    p["status"] = "resolved"
    for a in p["alerts"]:
        a["status"] = "resolved"
        a["endsAt"] = "2026-12-16T08:45:23.731Z"
    return p


@pytest.fixture
def client(tmp_path):
    path = str(tmp_path / "lab.db")
    with TestClient(create_app(path)) as c:
        c.db_path = path
        yield c


def test_webhook_stores_payload_and_t_notify(client):
    # Firing gửi 2 lần (Alertmanager gửi lại theo nhịp nhóm), rồi resolved.
    first = client.post(WEBHOOK_PATH, json=FIRING)
    assert first.status_code == 200
    assert first.json()["alerts"] == 1
    assert client.post(WEBHOOK_PATH, json=FIRING).status_code == 200
    last = client.post(WEBHOOK_PATH, json=resolved_of(FIRING))
    assert last.status_code == 200

    with db.connect(client.db_path) as conn:
        events = conn.execute("SELECT * FROM webhook_events ORDER BY id").fetchall()
    assert [e["status"] for e in events] == ["firing", "firing", "resolved"]
    assert json.loads(events[0]["payload"]) == FIRING      # payload giữ nguyên

    [ep] = client.get("/webhook/episodes").json()            # một đợt cảnh báo
    assert ep["fingerprint"] == "3906060c8120fbbd"
    assert ep["alertname"] == "EndpointDown"
    assert ep["t_firing"] == "2026-12-16T08:35:53.731Z"
    assert ep["t_notify"] == first.json()["received_at"]     # lần nhận firing đầu tiên
    assert ep["t_resolved"] == last.json()["received_at"]
    assert ep["t_notify"].endswith("Z") and len(ep["t_notify"]) == 24  # ...THH:MM:SS.mmmZ
    assert ep["t_notify"] <= ep["t_resolved"]
    assert ep["labels"]["service"] == "demo-web"


@pytest.mark.parametrize(
    "body",
    [
        "không phải json",
        json.dumps({**FIRING, "alerts": []}),
        json.dumps({**FIRING, "status": "unknown"}),
        json.dumps({**FIRING, "alerts": [{"status": "firing"}]}),
    ],
)
def test_webhook_rejects_bad_payload(client, body):
    response = client.post(WEBHOOK_PATH, content=body,
                           headers={"Content-Type": "application/json"})
    assert response.status_code == 422
    with db.connect(client.db_path) as conn:
        assert conn.execute("SELECT COUNT(*) FROM webhook_events").fetchone()[0] == 0


def test_init_db_upgrades_v1_database(tmp_path):
    # Db tạo bởi bản T28 (schema 1, chỉ có bảng meta) phải dùng được sau khi lên bản T45.
    path = str(tmp_path / "lab.db")
    conn = sqlite3.connect(path)
    conn.executescript(
        "CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);"
        "INSERT INTO meta VALUES ('schema_version', '1');"
    )
    conn.commit()
    conn.close()
    db.init_db(path)
    assert db.schema_version(path) == db.SCHEMA_VERSION
    with db.connect(path) as c:
        assert c.execute("SELECT COUNT(*) FROM webhook_alerts").fetchone()[0] == 0
