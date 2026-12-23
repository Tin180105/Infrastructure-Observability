"""T55: bảng alerts dựng từ webhook_alerts, kèm nhãn topology."""
import copy
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import WEBHOOK_PATH, create_app

DATA = Path(__file__).parent / "data" / "alertmanager_firing.json"
FIRING = json.loads(DATA.read_text(encoding="utf-8"))
RESOLVED = copy.deepcopy(FIRING)
RESOLVED["status"] = "resolved"
RESOLVED["alerts"][0]["status"] = "resolved"
RESOLVED["alerts"][0]["endsAt"] = "2026-12-16T08:45:23.731Z"


@pytest.fixture
def client(tmp_path):
    path = str(tmp_path / "lab.db")
    with TestClient(create_app(path)) as c:
        c.db_path = path
        yield c


def send(client, payload):
    response = client.post(WEBHOOK_PATH, json=payload)
    assert response.status_code == 200
    return response.json()["received_at"]


def test_firing_then_resolved_is_one_row_with_topology(client):
    first = send(client, FIRING)
    send(client, FIRING)                                    # Alertmanager gửi lặp
    [row] = client.get("/alerts?status=firing").json()
    assert row["t_notify"] == first
    assert row["ends_at"] is None and row["t_resolved"] is None
    labels = [row[c] for c in ("env", "zone", "rack", "host", "service", "tier")]
    assert labels == ["lab", "zone-a", "rack-02", "host-01", "demo-web", "web"]

    last = send(client, RESOLVED)
    [after] = client.get("/alerts").json()
    assert after["id"] == row["id"]
    assert (after["status"], after["t_notify"], after["t_resolved"]) == ("resolved", first, last)


def test_firing_again_with_same_starts_at_reopens(client):
    for payload in (FIRING, RESOLVED, FIRING):
        send(client, payload)
    [row] = client.get("/alerts").json()
    assert (row["status"], row["t_resolved"]) == ("firing", None)


def test_missing_labels_are_null_not_dropped(client):
    payload = copy.deepcopy(FIRING)
    payload["alerts"][0]["labels"] = {"alertname": "Watchdog"}
    send(client, payload)
    [row] = client.get("/alerts").json()
    assert row["alertname"] == "Watchdog" and row["host"] is None


def test_restart_rebuilds_alerts_from_old_data(client):
    send(client, FIRING)
    expected = db.list_alerts(client.db_path)
    with db.connect(client.db_path) as conn:
        conn.execute("DROP TABLE alerts")               
    db.init_db(client.db_path)
    assert db.list_alerts(client.db_path) == expected
    