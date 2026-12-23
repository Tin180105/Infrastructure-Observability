"""Cấu hình đọc từ biến môi trường."""
import os
from pathlib import Path

DEFAULT_DB_PATH = "data/lab.db"
# Chạy từ repo (pytest, uvicorn): <repo>/infra/topology.yml. Trong compose đặt TOPOLOGY_PATH.
DEFAULT_TOPOLOGY_PATH = Path(__file__).resolve().parents[2] / "infra" / "topology.yml"


def db_path() -> str:
    return os.getenv("DB_PATH", DEFAULT_DB_PATH)


def topology_path() -> str:
    return os.getenv("TOPOLOGY_PATH", str(DEFAULT_TOPOLOGY_PATH))
