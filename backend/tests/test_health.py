from fastapi.testclient import TestClient

from app import db
from app.main import create_app


def test_health_ok(tmp_path):
    with TestClient(create_app(str(tmp_path / "lab.db"))) as client:
        response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "db": "up", "schema_version": db.SCHEMA_VERSION}


def test_health_503_when_db_broken(tmp_path):
    path = tmp_path / "lab.db"
    with TestClient(create_app(str(path))) as client:
        path.write_bytes(b"not a sqlite file" * 100)
        response = client.get("/health")
    assert response.status_code == 503
    assert response.json()["db"] == "down"
