"""Cấu hình đọc từ biến môi trường."""
import os

DEFAULT_DB_PATH = "data/lab.db"


def db_path() -> str:
    return os.getenv("DB_PATH", DEFAULT_DB_PATH)
