"""Kết nối và khởi tạo SQLite (thư viện chuẩn sqlite3).

Bảng:
- meta: phiên bản schema (T28).
- webhook_events: mỗi lần Alertmanager gọi webhook là một dòng, giữ nguyên payload (T45).
- webhook_alerts: mỗi cảnh báo trong payload là một dòng, có received_at để tính
  t_notify và t_resolved (T45, định nghĩa mốc ở T38 mục 2.2).
Bảng nghiệp vụ còn lại thêm ở task sau (alerts: T55; incident: T56; thí nghiệm: T68).
"""
import json
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

SCHEMA_VERSION = 3

SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    received_at TEXT NOT NULL,          -- UTC ISO 8601, mili giây, đồng hồ host chạy backend
    status      TEXT NOT NULL,          -- firing | resolved (trạng thái cả nhóm)
    receiver    TEXT,
    group_key   TEXT,
    alert_count INTEGER NOT NULL,
    payload     TEXT NOT NULL           -- body nhận được, giữ nguyên
);

CREATE TABLE IF NOT EXISTS webhook_alerts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id    INTEGER NOT NULL REFERENCES webhook_events(id) ON DELETE CASCADE,
    received_at TEXT NOT NULL,          -- chép từ webhook_events để truy vấn mốc nhanh
    fingerprint TEXT NOT NULL,
    alertname   TEXT,
    status      TEXT NOT NULL,          -- firing | resolved (của riêng cảnh báo này)
    starts_at   TEXT NOT NULL,          -- startsAt của Alertmanager, dùng cho t_firing
    ends_at     TEXT,
    labels      TEXT NOT NULL           -- JSON
);

CREATE INDEX IF NOT EXISTS ix_webhook_alerts_episode
    ON webhook_alerts (fingerprint, starts_at, status, received_at);



CREATE TABLE IF NOT EXISTS alerts (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    fingerprint      TEXT NOT NULL,
    starts_at        TEXT NOT NULL,      -- t_firing
    alertname        TEXT,
    severity         TEXT,
    status           TEXT NOT NULL CHECK (status IN ('firing', 'resolved')),
    env              TEXT,               -- 6 nhãn topology, thiếu thì NULL
    zone             TEXT,
    rack             TEXT,
    host             TEXT,
    service          TEXT,
    tier             TEXT,
    instance         TEXT,
    ends_at          TEXT,               -- NULL khi còn firing
    t_notify         TEXT,               -- lần đầu nhận firing
    t_resolved       TEXT,               -- lần đầu nhận resolved sau bản firing cuối
    last_received_at TEXT NOT NULL,
    labels           TEXT NOT NULL,      -- JSON, đủ mọi nhãn
    UNIQUE (fingerprint, starts_at)
);

CREATE INDEX IF NOT EXISTS ix_alerts_status ON alerts (status, starts_at);
"""


# Dựng một dòng alerts từ mọi bản ghi webhook_alerts của một đợt.
SYNC_ALERT_SQL = """
INSERT INTO alerts (
    fingerprint, starts_at, alertname, severity, status,
    env, zone, rack, host, service, tier, instance,
    ends_at, t_notify, t_resolved, last_received_at, labels
)
SELECT w.fingerprint, w.starts_at, w.alertname, json_extract(w.labels, '$.severity'), w.status,
       json_extract(w.labels, '$.env'),  json_extract(w.labels, '$.zone'),
       json_extract(w.labels, '$.rack'), json_extract(w.labels, '$.host'),
       json_extract(w.labels, '$.service'), json_extract(w.labels, '$.tier'),
       json_extract(w.labels, '$.instance'),
       CASE WHEN w.status = 'resolved' THEN w.ends_at END,
       e.t_notify,
       (SELECT MIN(r.received_at) FROM webhook_alerts r
         WHERE r.fingerprint = w.fingerprint AND r.starts_at = w.starts_at
           AND r.status = 'resolved' AND r.id > COALESCE(e.last_firing_id, 0)),
       w.received_at, w.labels
FROM (
    SELECT MAX(id) AS last_id,
           MAX(CASE WHEN status = 'firing' THEN id END)          AS last_firing_id,
           MIN(CASE WHEN status = 'firing' THEN received_at END) AS t_notify
    FROM webhook_alerts
    WHERE fingerprint = ? AND starts_at = ?
) e
JOIN webhook_alerts w ON w.id = e.last_id
WHERE true  -- bắt buộc, nếu bỏ thì SQLite hiểu nhầm ON CONFLICT là điều kiện JOIN
ON CONFLICT (fingerprint, starts_at) DO UPDATE SET
    status           = excluded.status,
    ends_at          = excluded.ends_at,
    t_notify         = excluded.t_notify,
    t_resolved       = excluded.t_resolved,
    last_received_at = excluded.last_received_at
"""

# Mỗi đợt cảnh báo (fingerprint + startsAt) một dòng.
# t_notify = lần đầu nhận bản firing; t_resolved = lần đầu nhận bản resolved.
# Alertmanager gửi lại cả nhóm ở mỗi nhịp group_interval/repeat_interval nên phải lấy MIN.
EPISODES_SQL = """
SELECT fingerprint,
       MAX(alertname) AS alertname,
       starts_at      AS t_firing,
       MIN(CASE WHEN status = 'firing'   THEN received_at END) AS t_notify,
       MIN(CASE WHEN status = 'resolved' THEN received_at END) AS t_resolved,
       MAX(labels)    AS labels
FROM webhook_alerts
GROUP BY fingerprint, starts_at
ORDER BY t_firing DESC
LIMIT ?
"""


@contextmanager
def connect(path: str) -> Iterator[sqlite3.Connection]:
    """Mở kết nối, commit khi thành công, rollback khi lỗi, luôn đóng."""
    conn = sqlite3.connect(path, timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        with conn:
            yield conn
    finally:
        conn.close()


def init_db(path: str) -> None:
    """Tạo thư mục, file và bảng nếu chưa có. Chạy lại nhiều lần vẫn an toàn.

    Nâng phiên bản chỉ thêm bảng. Sau đó dựng lại alerts từ webhook_alerts,
    nên webhook đã nhận trước T55 cũng có mặt trong alerts.
    """
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as conn:
        conn.executescript(SCHEMA)
        conn.execute(
            "INSERT INTO meta (key, value) VALUES ('schema_version', ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (str(SCHEMA_VERSION),),
        )
        keys = conn.execute(
            "SELECT fingerprint, starts_at FROM webhook_alerts "
            "GROUP BY fingerprint, starts_at ORDER BY MIN(id)"
        ).fetchall()
        sync_alerts(conn, [tuple(k) for k in keys])


def sync_alerts(conn: sqlite3.Connection, keys) -> None:
    """Dựng hoặc cập nhật alerts cho các đợt (fingerprint, starts_at)."""
    conn.executemany(SYNC_ALERT_SQL, keys)


def schema_version(path: str) -> int:
    with connect(path) as conn:
        row = conn.execute(
            "SELECT value FROM meta WHERE key = 'schema_version'"
        ).fetchone()
    if row is None:
        raise sqlite3.DatabaseError("database chưa được khởi tạo")
    return int(row["value"])


def save_webhook(path: str, received_at: str, raw_body: str, payload: Any) -> int:
    """Lưu một lần gọi webhook và từng cảnh báo trong đó. Trả về id của webhook_events."""
    with connect(path) as conn:
        cur = conn.execute(
            "INSERT INTO webhook_events "
            "(received_at, status, receiver, group_key, alert_count, payload) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (
                received_at,
                payload.status,
                payload.receiver,
                payload.groupKey,
                len(payload.alerts),
                raw_body,
            ),
        )
        event_id = cur.lastrowid
        conn.executemany(
            "INSERT INTO webhook_alerts "
            "(event_id, received_at, fingerprint, alertname, status, starts_at, ends_at, labels) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (
                    event_id,
                    received_at,
                    a.fingerprint,
                    a.labels.get("alertname"),
                    a.status,
                    a.startsAt,
                    a.endsAt,
                    json.dumps(a.labels, ensure_ascii=False, sort_keys=True),
                )
                for a in payload.alerts
            ],
        )
        sync_alerts(conn, [(a.fingerprint, a.startsAt) for a in payload.alerts])
    return event_id


def episodes(path: str, limit: int = 50) -> list[dict]:
    with connect(path) as conn:
        rows = conn.execute(EPISODES_SQL, (limit,)).fetchall()
    return [{**dict(r), "labels": json.loads(r["labels"])} for r in rows]


def all_alerts(path: str) -> list[dict]:
    """Toàn bộ bảng alerts theo thứ tự id, đầu vào của bộ tương quan (T56)."""
    with connect(path) as conn:
        rows = conn.execute("SELECT * FROM alerts ORDER BY id").fetchall()
    return [{**dict(r), "labels": json.loads(r["labels"])} for r in rows]


def list_alerts(path: str, status: str | None = None, limit: int = 50) -> list[dict]:
    """Các đợt cảnh báo, mới nhất trước."""
    with connect(path) as conn:
        rows = conn.execute(
            "SELECT * FROM alerts WHERE (:status IS NULL OR status = :status) "
            "ORDER BY starts_at DESC, id DESC LIMIT :limit",
            {"status": status, "limit": limit},
        ).fetchall()
    return [{**dict(r), "labels": json.loads(r["labels"])} for r in rows]
