import sqlite3

import pytest

from app import db


def test_init_db_creates_folder_and_schema(tmp_path):
    path = str(tmp_path / "sub" / "lab.db")
    db.init_db(path)
    assert db.schema_version(path) == db.SCHEMA_VERSION


def test_init_db_can_run_twice(tmp_path):
    path = str(tmp_path / "lab.db")
    db.init_db(path)
    db.init_db(path)
    with db.connect(path) as conn:
        assert conn.execute("SELECT COUNT(*) FROM meta").fetchone()[0] == 1


def test_uninitialised_db_raises(tmp_path):
    with pytest.raises(sqlite3.Error):
        db.schema_version(str(tmp_path / "empty.db"))
