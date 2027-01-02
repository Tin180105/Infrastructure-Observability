"""Cấu hình đọc từ biến môi trường."""
import os
from pathlib import Path

DEFAULT_DB_PATH = "data/lab.db"
# Chạy từ repo (pytest, uvicorn): <repo>/infra/topology.yml. Trong compose đặt TOPOLOGY_PATH.
DEFAULT_TOPOLOGY_PATH = Path(__file__).resolve().parents[2] / "infra" / "topology.yml"
DEFAULT_RULES_DIR = Path(__file__).resolve().parents[2] / "infra" / "prometheus" / "rules"


def db_path() -> str:
    return os.getenv("DB_PATH", DEFAULT_DB_PATH)


def topology_path() -> str:
    return os.getenv("TOPOLOGY_PATH", str(DEFAULT_TOPOLOGY_PATH))


def rules_dir() -> Path:
    return Path(os.getenv("RULES_DIR", str(DEFAULT_RULES_DIR)))


def prometheus_url() -> str | None:
    raw = os.getenv("PROMETHEUS_URL", "http://prometheus:9090").strip()
    return raw or None
