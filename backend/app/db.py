"""Kết nối và khởi tạo SQLite (thư viện chuẩn sqlite3).

Bảng:
- meta: phiên bản schema (T28).
- webhook_events, webhook_alerts, alerts: dữ liệu cảnh báo từ Alertmanager (T45, T55).
- roles, permissions, role_permissions, users, user_sessions, alert_acks, audit_logs:
  CSDL người dùng và phân quyền RBAC (Administrator / Viewer).
"""
import hashlib
import hmac
import json
import secrets
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

SCHEMA_VERSION = 4

PERMISSIONS: list[tuple[str, str, str, bool]] = [
    # (code, name, category, viewer_allowed)
    ("dashboard:view", "Xem Dashboard tổng quan", "Theo dõi", True),
    ("host:view", "Xem thông tin máy chủ", "Theo dõi", True),
    ("target:manage", "Thêm, sửa, xóa đối tượng giám sát", "Vận hành", False),
    ("service:view", "Xem dịch vụ và Container", "Theo dõi", True),
    ("alert:view", "Xem cảnh báo, sự cố", "Theo dõi", True),
    ("alert:threshold_config", "Cấu hình ngưỡng cảnh báo", "Vận hành", False),
    ("alert:ack", "Xác nhận cảnh báo (Ack)", "Vận hành", False),
    ("topology:view", "Xem Topology", "Theo dõi", True),
    ("anomaly:view", "Xem bất thường", "Theo dõi", True),
    ("ims_health:view", "Xem sức khỏe IMS", "Theo dõi", True),
    ("user:manage", "Quản lý người dùng", "Quản trị", False),
    ("system:config", "Cấu hình hệ thống", "Quản trị", False),
    ("telegram:config", "Cấu hình Telegram", "Quản trị", False),
    ("audit:view", "Xem nhật ký quản trị", "Quản trị", False),
    ("profile:view", "Xem thông tin tài khoản cá nhân", "Cá nhân", True),
]

ROLES: list[tuple[str, str]] = [
    (
        "Administrator",
        "Toàn quyền giám sát, cấu hình hệ thống, quản lý người dùng và xác nhận cảnh báo.",
    ),
    (
        "Viewer",
        "Chỉ xem dashboard, máy chủ, dịch vụ, cảnh báo, sự cố, topology và tài khoản cá nhân.",
    ),
]

SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    received_at TEXT NOT NULL,
    status      TEXT NOT NULL,
    receiver    TEXT,
    group_key   TEXT,
    alert_count INTEGER NOT NULL,
    payload     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_alerts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id    INTEGER NOT NULL REFERENCES webhook_events(id) ON DELETE CASCADE,
    received_at TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    alertname   TEXT,
    status      TEXT NOT NULL,
    starts_at   TEXT NOT NULL,
    ends_at     TEXT,
    labels      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_webhook_alerts_episode
    ON webhook_alerts (fingerprint, starts_at, status, received_at);

CREATE TABLE IF NOT EXISTS alerts (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    fingerprint      TEXT NOT NULL,
    starts_at        TEXT NOT NULL,
    alertname        TEXT,
    severity         TEXT,
    status           TEXT NOT NULL CHECK (status IN ('firing', 'resolved')),
    env              TEXT,
    zone             TEXT,
    rack             TEXT,
    host             TEXT,
    service          TEXT,
    tier             TEXT,
    instance         TEXT,
    ends_at          TEXT,
    t_notify         TEXT,
    t_resolved       TEXT,
    last_received_at TEXT NOT NULL,
    labels           TEXT NOT NULL,
    UNIQUE (fingerprint, starts_at)
);

CREATE INDEX IF NOT EXISTS ix_alerts_status ON alerts (status, starts_at);

CREATE TABLE IF NOT EXISTS roles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS permissions (
    code     TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id         INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_code TEXT NOT NULL REFERENCES permissions(code) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_code)
);

CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    full_name     TEXT NOT NULL,
    phone         TEXT,
    email         TEXT,
    password_hash TEXT NOT NULL,
    role_id       INTEGER NOT NULL REFERENCES roles(id),
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    last_login_at TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alert_acks (
    alert_id   INTEGER PRIMARY KEY REFERENCES alerts(id) ON DELETE CASCADE,
    acked_by   TEXT NOT NULL,
    acked_at   TEXT NOT NULL,
    note       TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at     TEXT NOT NULL,
    actor_username TEXT NOT NULL,
    actor_role     TEXT NOT NULL,
    action         TEXT NOT NULL,
    target         TEXT NOT NULL,
    result         TEXT NOT NULL CHECK (result IN ('success', 'denied')),
    detail         TEXT
);

CREATE TABLE IF NOT EXISTS registered_hosts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    ip         TEXT NOT NULL,
    port       INTEGER NOT NULL DEFAULT 9100,
    vm         TEXT,
    zone       TEXT NOT NULL,
    rack       TEXT NOT NULL,
    created_by TEXT,
    created_at TEXT NOT NULL
);
"""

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
WHERE true
ON CONFLICT (fingerprint, starts_at) DO UPDATE SET
    status           = excluded.status,
    ends_at          = excluded.ends_at,
    t_notify         = excluded.t_notify,
    t_resolved       = excluded.t_resolved,
    last_received_at = excluded.last_received_at
"""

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

_USER_JOIN = (
    "SELECT u.*, r.name AS role_name "
    "FROM users u JOIN roles r ON r.id = u.role_id"
)


def now_iso(offset_hours: int = 0) -> str:
    dt = datetime.now(UTC) + timedelta(hours=offset_hours)
    return dt.isoformat(timespec="milliseconds").replace("+00:00", "Z")


def hash_password(password: str, salt: str | None = None) -> str:
    """Băm mật khẩu bằng PBKDF2-SHA256 (thư viện chuẩn Python)."""
    s = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), s.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${s}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt, digest = stored_hash.split("$", 2)
    except ValueError:
        return False
    if scheme != "pbkdf2_sha256":
        return False
    candidate = hash_password(password, salt).split("$", 2)[2]
    return hmac.compare_digest(candidate, digest)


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


def _migrate_users_table(conn: sqlite3.Connection) -> None:
    cols = {r["name"] for r in conn.execute("PRAGMA table_info(users)").fetchall()}
    if "phone" not in cols:
        conn.execute("ALTER TABLE users ADD COLUMN phone TEXT")
    default_phones = {
        "admin": "0901000001",
        "n47_admin": "0901000002",
        "viewer01": "0901000003",
        "viewer02": "0901000004",
        "viewer03": "0901000005",
    }
    for uname, phone in default_phones.items():
        conn.execute(
            "UPDATE users SET phone = ? WHERE username = ? AND (phone IS NULL OR phone = '')",
            (phone, uname),
        )


def _seed_rbac(conn: sqlite3.Connection) -> None:
    _migrate_users_table(conn)
    for role_name, desc in ROLES:
        conn.execute(
            "INSERT INTO roles (name, description) VALUES (?, ?) "
            "ON CONFLICT(name) DO UPDATE SET description = excluded.description",
            (role_name, desc),
        )
    role_ids = {
        r["name"]: r["id"]
        for r in conn.execute("SELECT id, name FROM roles").fetchall()
    }
    for code, name, category, _ in PERMISSIONS:
        conn.execute(
            "INSERT INTO permissions (code, name, category) VALUES (?, ?, ?) "
            "ON CONFLICT(code) DO UPDATE SET name = excluded.name, category = excluded.category",
            (code, name, category),
        )

    conn.execute(
        "DELETE FROM role_permissions WHERE role_id IN (?, ?)",
        (role_ids["Administrator"], role_ids["Viewer"]),
    )
    for code, _, _, viewer_allowed in PERMISSIONS:
        conn.execute(
            "INSERT INTO role_permissions (role_id, permission_code) VALUES (?, ?)",
            (role_ids["Administrator"], code),
        )
        if viewer_allowed:
            conn.execute(
                "INSERT INTO role_permissions (role_id, permission_code) VALUES (?, ?)",
                (role_ids["Viewer"], code),
            )

    user_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if user_count == 0:
        ts = now_iso()
        default_users = [
            (
                "admin",
                "Quản trị hệ thống",
                "0901000001",
                "admin@ims.local",
                "admin-lab",
                "Administrator",
                1,
            ),
            (
                "n47_admin",
                "Nguyễn Minh Khoa",
                "0901000002",
                "khoa@ims.local",
                "admin-lab",
                "Administrator",
                1,
            ),
            (
                "viewer01",
                "Trần Hải Nam",
                "0901000003",
                "nam@ims.local",
                "viewer-lab",
                "Viewer",
                1,
            ),
            (
                "viewer02",
                "Lê Thu Phương",
                "0901000004",
                "phuong@ims.local",
                "viewer-lab",
                "Viewer",
                1,
            ),
            (
                "viewer03",
                "Phạm Quốc Huy",
                "0901000005",
                "huy@ims.local",
                "viewer-lab",
                "Viewer",
                0,
            ),
        ]
        for username, full_name, phone, email, pwd, role_name, active in default_users:
            conn.execute(
                "INSERT INTO users (username, full_name, phone, email, password_hash, "
                "role_id, is_active, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    username,
                    full_name,
                    phone,
                    email,
                    hash_password(pwd),
                    role_ids[role_name],
                    active,
                    ts,
                    ts,
                ),
            )
        conn.execute(
            "INSERT INTO audit_logs "
            "(created_at, actor_username, actor_role, action, target, result, detail) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                ts,
                "system",
                "Administrator",
                "Khởi tạo RBAC",
                "roles/users",
                "success",
                "Khởi tạo bảng phân quyền mặc định Lab N4.7",
            ),
        )


def init_db(path: str) -> None:
    """Tạo thư mục, file và bảng nếu chưa có. Chạy lại nhiều lần vẫn an toàn."""
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as conn:
        conn.executescript(SCHEMA)
        conn.execute(
            "INSERT INTO meta (key, value) VALUES ('schema_version', ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (str(SCHEMA_VERSION),),
        )
        _seed_rbac(conn)
        keys = conn.execute(
            "SELECT fingerprint, starts_at FROM webhook_alerts "
            "GROUP BY fingerprint, starts_at ORDER BY MIN(id)"
        ).fetchall()
        sync_alerts(conn, [tuple(k) for k in keys])


def sync_alerts(conn: sqlite3.Connection, keys) -> None:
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
    with connect(path) as conn:
        rows = conn.execute("SELECT * FROM alerts ORDER BY id").fetchall()
    return [{**dict(r), "labels": json.loads(r["labels"])} for r in rows]


def list_alerts(path: str, status: str | None = None, limit: int = 50) -> list[dict]:
    with connect(path) as conn:
        rows = conn.execute(
            "SELECT a.*, k.acked_by, k.acked_at, k.note AS ack_note "
            "FROM alerts a LEFT JOIN alert_acks k ON k.alert_id = a.id "
            "WHERE (:status IS NULL OR a.status = :status) "
            "ORDER BY a.starts_at DESC, a.id DESC LIMIT :limit",
            {"status": status, "limit": limit},
        ).fetchall()
    return [{**dict(r), "labels": json.loads(r["labels"])} for r in rows]


def _user_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "username": row["username"],
        "full_name": row["full_name"],
        "phone": row["phone"],
        "email": row["email"],
        "role": row["role_name"],
        "is_active": bool(row["is_active"]),
        "last_login_at": row["last_login_at"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def user_permissions(conn: sqlite3.Connection, role_id: int) -> list[str]:
    rows = conn.execute(
        "SELECT permission_code FROM role_permissions "
        "WHERE role_id = ? ORDER BY permission_code",
        (role_id,),
    ).fetchall()
    return [r["permission_code"] for r in rows]


def authenticate_user(path: str, username: str, password: str) -> dict[str, Any] | None:
    with connect(path) as conn:
        row = conn.execute(f"{_USER_JOIN} WHERE u.username = ?", (username,)).fetchone()
        if row is None or not verify_password(password, row["password_hash"]):
            return None
        if not row["is_active"]:
            return {"disabled": True, "username": row["username"], "role": row["role_name"]}
        ts = now_iso()
        exp = now_iso(offset_hours=24)
        token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO user_sessions (token, user_id, created_at, expires_at) "
            "VALUES (?, ?, ?, ?)",
            (token, row["id"], ts, exp),
        )
        conn.execute(
            "UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?",
            (ts, ts, row["id"]),
        )
        perms = user_permissions(conn, row["role_id"])
        refreshed = conn.execute(f"{_USER_JOIN} WHERE u.id = ?", (row["id"],)).fetchone()
        return {
            "token": token,
            "expires_at": exp,
            "user": _user_dict(refreshed),
            "permissions": perms,
        }


def get_session_user(path: str, token: str) -> dict[str, Any] | None:
    if not token:
        return None
    now = now_iso()
    with connect(path) as conn:
        row = conn.execute(
            "SELECT u.*, r.name AS role_name, s.expires_at "
            "FROM user_sessions s "
            "JOIN users u ON u.id = s.user_id "
            "JOIN roles r ON r.id = u.role_id "
            "WHERE s.token = ?",
            (token,),
        ).fetchone()
        if row is None or not row["is_active"] or row["expires_at"] < now:
            return None
        return {**_user_dict(row), "permissions": user_permissions(conn, row["role_id"])}


def delete_session(path: str, token: str) -> None:
    with connect(path) as conn:
        conn.execute("DELETE FROM user_sessions WHERE token = ?", (token,))


def list_roles_matrix(path: str) -> list[dict[str, Any]]:
    with connect(path) as conn:
        roles = conn.execute("SELECT * FROM roles ORDER BY id").fetchall()
        out = []
        for r in roles:
            perms = user_permissions(conn, r["id"])
            cnt = conn.execute(
                "SELECT COUNT(*) FROM users WHERE role_id = ?", (r["id"],)
            ).fetchone()[0]
            out.append({
                "id": r["id"],
                "name": r["name"],
                "description": r["description"],
                "permissions": perms,
                "user_count": cnt,
            })
        return out


def list_permissions_catalog(path: str) -> list[dict[str, Any]]:
    with connect(path) as conn:
        perms = conn.execute("SELECT * FROM permissions").fetchall()
        rp = conn.execute(
            "SELECT r.name AS role_name, rp.permission_code "
            "FROM role_permissions rp JOIN roles r ON r.id = rp.role_id"
        ).fetchall()
    by_perm: dict[str, set[str]] = {}
    for row in rp:
        by_perm.setdefault(row["permission_code"], set()).add(row["role_name"])
    return [
        {
            "code": p["code"],
            "name": p["name"],
            "category": p["category"],
            "roles": sorted(by_perm.get(p["code"], set())),
        }
        for p in perms
    ]


def list_users(path: str) -> list[dict[str, Any]]:
    with connect(path) as conn:
        rows = conn.execute(f"{_USER_JOIN} ORDER BY u.id DESC").fetchall()
    return [_user_dict(r) for r in rows]


def create_user(
    path: str,
    username: str,
    full_name: str,
    password: str,
    role_name: str,
    email: str | None = None,
    phone: str | None = None,
    is_active: bool = True,
) -> dict[str, Any]:
    ts = now_iso()
    with connect(path) as conn:
        role = conn.execute("SELECT id FROM roles WHERE name = ?", (role_name,)).fetchone()
        if role is None:
            raise ValueError(f"Vai trò không hợp lệ: {role_name}")
        cur = conn.execute(
            "INSERT INTO users (username, full_name, phone, email, password_hash, "
            "role_id, is_active, created_at, updated_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                username,
                full_name,
                phone,
                email,
                hash_password(password),
                role["id"],
                int(is_active),
                ts,
                ts,
            ),
        )
        row = conn.execute(f"{_USER_JOIN} WHERE u.id = ?", (cur.lastrowid,)).fetchone()
    return _user_dict(row)


def update_user(
    path: str,
    user_id: int,
    *,
    full_name: str | None = None,
    phone: str | None = None,
    email: str | None = None,
    role_name: str | None = None,
    is_active: bool | None = None,
    password: str | None = None,
) -> dict[str, Any] | None:
    with connect(path) as conn:
        existing = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if existing is None:
            return None
        role_id = existing["role_id"]
        if role_name is not None:
            role = conn.execute("SELECT id FROM roles WHERE name = ?", (role_name,)).fetchone()
            if role is None:
                raise ValueError(f"Vai trò không hợp lệ: {role_name}")
            role_id = role["id"]
        ts = now_iso()
        conn.execute(
            "UPDATE users SET full_name = ?, phone = ?, email = ?, role_id = ?, "
            "is_active = ?, password_hash = ?, updated_at = ? WHERE id = ?",
            (
                full_name if full_name is not None else existing["full_name"],
                phone if phone is not None else existing["phone"],
                email if email is not None else existing["email"],
                role_id,
                int(is_active) if is_active is not None else existing["is_active"],
                hash_password(password) if password else existing["password_hash"],
                ts,
                user_id,
            ),
        )
        if is_active is False or password:
            conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user_id,))
        row = conn.execute(f"{_USER_JOIN} WHERE u.id = ?", (user_id,)).fetchone()
    return _user_dict(row)


def change_own_password(
    path: str, user_id: int, old_password: str, new_password: str
) -> bool:
    with connect(path) as conn:
        existing = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if existing is None or not verify_password(old_password, existing["password_hash"]):
            return False
        ts = now_iso()
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (hash_password(new_password), ts, user_id),
        )
        conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user_id,))
    return True


def delete_user(path: str, user_id: int) -> bool:
    with connect(path) as conn:
        cur = conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    return cur.rowcount > 0


def ack_alert(
    path: str, alert_id: int, username: str, note: str | None = None
) -> dict[str, Any] | None:
    ts = now_iso()
    with connect(path) as conn:
        alert = conn.execute("SELECT id FROM alerts WHERE id = ?", (alert_id,)).fetchone()
        if alert is None:
            return None
        conn.execute(
            "INSERT INTO alert_acks (alert_id, acked_by, acked_at, note) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(alert_id) DO UPDATE SET "
            "acked_by = excluded.acked_by, acked_at = excluded.acked_at, note = excluded.note",
            (alert_id, username, ts, note),
        )
    return {"alert_id": alert_id, "acked_by": username, "acked_at": ts, "note": note}


def add_audit_log(
    path: str,
    actor_username: str,
    actor_role: str,
    action: str,
    target: str,
    result: str,
    detail: str | None = None,
) -> dict[str, Any]:
    ts = now_iso()
    with connect(path) as conn:
        cur = conn.execute(
            "INSERT INTO audit_logs "
            "(created_at, actor_username, actor_role, action, target, result, detail) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (ts, actor_username, actor_role, action, target, result, detail),
        )
        row = conn.execute("SELECT * FROM audit_logs WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


def list_audit_logs(path: str, limit: int = 100) -> list[dict[str, Any]]:
    with connect(path) as conn:
        rows = conn.execute(
            "SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    return [dict(r) for r in rows]


def list_registered_hosts(path: str) -> list[dict[str, Any]]:
    """Tra ve danh sach host da dang ky thu cong, moi nhat len dau."""
    with connect(path) as conn:
        rows = conn.execute(
            "SELECT id, name, ip, port, vm, zone, rack, created_by, created_at "
            "FROM registered_hosts ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


def create_registered_host(
    path: str,
    *,
    name: str,
    ip: str,
    port: int = 9100,
    vm: str | None = None,
    zone: str = "zone-a",
    rack: str = "rack-04",
    created_by: str | None = None,
) -> dict[str, Any]:
    """Luu mot host moi dang ky vao SQLite."""
    ts = now_iso()
    with connect(path) as conn:
        cur = conn.execute(
            "INSERT INTO registered_hosts "
            "(name, ip, port, vm, zone, rack, created_by, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (name, ip, port, vm, zone, rack, created_by, ts),
        )
        row = conn.execute(
            "SELECT id, name, ip, port, vm, zone, rack, created_by, created_at "
            "FROM registered_hosts WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
    return dict(row)


def delete_registered_host(path: str, name: str) -> bool:
    """Xoa mot host da dang ky thu cong khoi SQLite."""
    with connect(path) as conn:
        cur = conn.execute("DELETE FROM registered_hosts WHERE name = ?", (name,))
    return cur.rowcount > 0
