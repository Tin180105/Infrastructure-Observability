"""Kiểm tra CSDL người dùng, 15 quyền RBAC (Administrator / Viewer), Ack và Nhật ký."""
import copy
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import WEBHOOK_PATH, create_app

FIRING = json.loads((Path(__file__).parent / "data" / "alertmanager_firing.json").read_text())

EXPECTED_ADMIN_ONLY = {
    "target:manage",
    "alert:threshold_config",
    "alert:ack",
    "user:manage",
    "system:config",
    "telegram:config",
    "audit:view",
}
EXPECTED_SHARED = {
    "dashboard:view",
    "host:view",
    "service:view",
    "alert:view",
    "topology:view",
    "anomaly:view",
    "ims_health:view",
    "profile:view",
}


@pytest.fixture
def client(tmp_path):
    path = str(tmp_path / "lab.db")
    with TestClient(create_app(path)) as c:
        c.db_path = path
        yield c


def login(client, username: str, password: str):
    return client.post("/auth/login", json={"username": username, "password": password})


def headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_rbac_matrix_matches_15_permissions(client):
    roles = {r["name"]: set(r["permissions"]) for r in client.get("/roles").json()}
    perms = client.get("/permissions").json()
    assert len(perms) == 15
    assert roles["Administrator"] == EXPECTED_ADMIN_ONLY | EXPECTED_SHARED
    assert roles["Viewer"] == EXPECTED_SHARED
    assert roles["Viewer"].isdisjoint(EXPECTED_ADMIN_ONLY)


def test_login_and_inactive_lockout(client):
    assert login(client, "admin", "wrong").status_code == 401
    assert login(client, "viewer03", "viewer-lab").status_code == 403

    adm = login(client, "admin", "admin-lab")
    assert adm.status_code == 200
    adm_body = adm.json()
    assert adm_body["user"]["role"] == "Administrator"
    assert set(adm_body["permissions"]) == EXPECTED_ADMIN_ONLY | EXPECTED_SHARED

    vw = login(client, "viewer01", "viewer-lab")
    assert vw.status_code == 200
    vw_body = vw.json()
    assert vw_body["user"]["role"] == "Viewer"
    assert set(vw_body["permissions"]) == EXPECTED_SHARED

    me_adm = client.get("/auth/me", headers=headers(adm_body["token"]))
    me_vw = client.get("/auth/me", headers=headers(vw_body["token"]))
    assert me_adm.status_code == 200 and me_vw.status_code == 200


def test_viewer_blocked_from_admin_endpoints_and_logged(client):
    vw_token = login(client, "viewer01", "viewer-lab").json()["token"]
    adm_token = login(client, "admin", "admin-lab").json()["token"]

    assert client.get("/users").status_code == 401
    assert client.get("/users", headers=headers(vw_token)).status_code == 403
    assert client.post(
        "/users",
        headers=headers(vw_token),
        json={"username": "u1", "full_name": "U1", "password": "secret", "role": "Viewer"},
    ).status_code == 403
    assert client.get("/audit-logs", headers=headers(vw_token)).status_code == 403

    logs = client.get("/audit-logs", headers=headers(adm_token)).json()
    assert any(log["actor_username"] == "viewer01" and log["result"] == "denied" for log in logs)


def test_admin_user_crud_and_alert_ack(client):
    adm_token = login(client, "admin", "admin-lab").json()["token"]
    vw_token = login(client, "viewer01", "viewer-lab").json()["token"]

    created = client.post(
        "/users",
        headers=headers(adm_token),
        json={
            "username": "ops01",
            "full_name": "Vận hành 01",
            "password": "ops-password",
            "role": "Viewer",
            "email": "ops01@ims.local",
        },
    )
    assert created.status_code == 201
    uid = created.json()["id"]
    # Newly created user appears first in GET /users
    assert client.get("/users", headers=headers(adm_token)).json()[0]["username"] == "ops01"

    patched = client.patch(
        f"/users/{uid}",
        headers=headers(adm_token),
        json={"role": "Administrator", "full_name": "Vận hành 01 (Admin)"},
    )
    assert patched.status_code == 200
    assert patched.json()["role"] == "Administrator"

    ops_login = login(client, "ops01", "ops-password").json()
    assert "user:manage" in ops_login["permissions"]

    assert client.post(WEBHOOK_PATH, json=copy.deepcopy(FIRING)).status_code == 200
    alert_id = client.get("/alerts").json()[0]["id"]
    ack_vw = client.post(f"/alerts/{alert_id}/ack", headers=headers(vw_token), json={"note": "x"})
    assert ack_vw.status_code == 403
    ack_res = client.post(
        f"/alerts/{alert_id}/ack",
        headers=headers(adm_token),
        json={"note": "Đang xử lý demo-web"},
    )
    assert ack_res.status_code == 200
    assert client.get("/alerts").json()[0]["acked_by"] == "admin"

    # Delete created user
    assert client.delete(f"/users/{uid}", headers=headers(adm_token)).status_code == 200
    assert db.schema_version(client.db_path) == 4


def test_profile_edit_change_password_and_admin_reset_password(client):
    vw_token = login(client, "viewer01", "viewer-lab").json()["token"]
    adm_token = login(client, "admin", "admin-lab").json()["token"]

    # Viewer updates own full_name and phone; email and role stay untouched
    prof = client.patch(
        "/auth/profile",
        headers=headers(vw_token),
        json={"full_name": "Trần Hải Nam Updated", "phone": "0988777666"},
    )
    assert prof.status_code == 200
    assert prof.json()["full_name"] == "Trần Hải Nam Updated"
    assert prof.json()["phone"] == "0988777666"
    assert prof.json()["email"] == "nam@ims.local"
    assert prof.json()["role"] == "Viewer"

    # Wrong old password fails
    bad_pw = client.post(
        "/auth/change-password",
        headers=headers(vw_token),
        json={"old_password": "wrong", "new_password": "new-pass-123"},
    )
    assert bad_pw.status_code == 400

    # Correct old password succeeds and invalidates current session token
    ok_pw = client.post(
        "/auth/change-password",
        headers=headers(vw_token),
        json={"old_password": "viewer-lab", "new_password": "new-pass-123"},
    )
    assert ok_pw.status_code == 200
    assert client.get("/auth/me", headers=headers(vw_token)).status_code == 401
    assert login(client, "viewer01", "new-pass-123").status_code == 200

    # Admin resets password for another admin (n47_admin) who forgot password
    users = client.get("/users", headers=headers(adm_token)).json()
    n47_admin = next(u for u in users if u["username"] == "n47_admin")
    reset_res = client.patch(
        f"/users/{n47_admin['id']}",
        headers=headers(adm_token),
        json={"password": "admin-reset-99"},
    )
    assert reset_res.status_code == 200
    assert login(client, "n47_admin", "admin-reset-99").status_code == 200


def test_admin_can_update_and_create_alert_rules_viewer_denied(tmp_path):
    rdir = tmp_path / "rules"
    rdir.mkdir()
    src_rules = (
        Path(__file__).resolve().parents[2]
        / "infra"
        / "prometheus"
        / "rules"
        / "alerts.yml"
    )
    (rdir / "alerts.yml").write_text(src_rules.read_text(encoding="utf-8"), encoding="utf-8")
    db_file = str(tmp_path / "lab.db")

    with TestClient(create_app(db_file, rules_dir=rdir, prometheus_url="")) as c:
        adm_token = login(c, "admin", "admin-lab").json()["token"]
        vw_token = login(c, "viewer01", "viewer-lab").json()["token"]

        # Both Admin and Viewer can list configured rules
        assert c.get("/alert-rules", headers=headers(vw_token)).status_code == 200

        # Viewer is blocked from editing or adding rules
        assert (
            c.patch(
                "/alert-rules/HostHighCpu",
                headers=headers(vw_token),
                json={"threshold": 75},
            ).status_code
            == 403
        )
        assert (
            c.post(
                "/alert-rules",
                headers=headers(vw_token),
                json={"name": "ViewerRule", "preset": "cpu", "threshold": 70},
            ).status_code
            == 403
        )

        # Admin edits HostHighCpu threshold from 80 -> 75, for_duration -> 1m
        upd = c.patch(
            "/alert-rules/HostHighCpu",
            headers=headers(adm_token),
            json={"threshold": 75, "for_duration": "1m", "severity": "critical"},
        )
        assert upd.status_code == 200
        upd_rule = upd.json()["rule"]
        assert upd_rule["threshold"] == 75
        assert upd_rule["expr"].endswith("> 75")
        assert upd_rule["for_duration"] == "1m"
        assert upd_rule["severity"] == "critical"
        assert "ngưỡng 75%" in upd_rule["description"]
        dumped_core = (rdir / "alerts.yml").read_text(encoding="utf-8")
        assert 'fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"' in dumped_core

        # Admin creates a new custom rule & cannot edit Watchdog
        assert (
            c.patch(
                "/alert-rules/Watchdog",
                headers=headers(adm_token),
                json={"severity": "warning"},
            ).status_code
            == 400
        )

        created = c.post(
            "/alert-rules",
            headers=headers(adm_token),
            json={
                "name": "CustomCpuHigh",
                "group": "host",
                "preset": "cpu",
                "op": ">",
                "threshold": 70,
                "for_duration": "1m",
                "severity": "warning",
            },
        )
        assert created.status_code == 201
        assert created.json()["rule"]["source_file"] == "custom_alerts.yml"

        rules = c.get("/alert-rules", headers=headers(adm_token)).json()
        assert any(r["name"] == "CustomCpuHigh" and r["deletable"] for r in rules)

        # Watchdog cannot be deleted; custom rule and core rules (in tmp_path) can be deleted
        assert (
            c.delete("/alert-rules/Watchdog", headers=headers(adm_token)).status_code
            == 400
        )
        assert (
            c.delete("/alert-rules/CustomCpuHigh", headers=headers(adm_token)).status_code
            == 200
        )
        assert (
            c.delete(
                "/alert-rules/StackConfigReloadFailed", headers=headers(adm_token)
            ).status_code
            == 200
        )

        svc_rule = c.post(
            "/alert-rules",
            headers=headers(adm_token),
            json={
                "name": "ServiceSlowLatency",
                "group": "service",
                "preset": "probe_latency",
                "op": ">",
                "threshold": 1.5,
                "for_duration": "1m",
                "severity": "warning",
            },
        )
        assert svc_rule.status_code == 201
        assert "probe_duration_seconds" in svc_rule.json()["rule"]["expr"]
        assert svc_rule.json()["rule"]["threshold"] == 1.5
        # Newly created rule appears first at the top of GET /alert-rules
        client_rules = c.get("/alert-rules", headers=headers(adm_token)).json()
        assert client_rules[0]["name"] == "ServiceSlowLatency"
        assert len(client_rules) >= 10


def test_admin_can_register_and_delete_hosts_newest_first(client):
    adm_token = login(client, "n47_admin", "admin-lab").json()["token"]
    vwr_token = login(client, "viewer01", "viewer-lab").json()["token"]

    # Viewer denied
    assert (
        client.post(
            "/hosts",
            headers=headers(vwr_token),
            json={"name": "host-03", "ip": "192.168.109.51"},
        ).status_code
        == 403
    )

    # Duplicate with core topology host-01 rejected
    assert (
        client.post(
            "/hosts",
            headers=headers(adm_token),
            json={"name": "host-01", "ip": "192.168.109.11"},
        ).status_code
        == 409
    )

    # Register host-03 then host-04; newest must appear first in GET /topology
    assert (
        client.post(
            "/hosts",
            headers=headers(adm_token),
            json={
                "name": "host-03",
                "ip": "192.168.109.51",
                "port": 9100,
                "vm": "vm3",
                "zone": "zone-a",
                "rack": "rack-04",
            },
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/hosts",
            headers=headers(adm_token),
            json={
                "name": "host-04",
                "ip": "192.168.109.52",
                "port": 9100,
                "vm": "vm4",
                "zone": "zone-a",
                "rack": "rack-05",
            },
        ).status_code
        == 201
    )

    topo_hosts = list(client.get("/topology").json()["hosts"].keys())
    assert topo_hosts[:2] == ["host-04", "host-03"]

    # Core host cannot be deleted; custom host can
    assert (
        client.delete("/hosts/host-01", headers=headers(adm_token)).status_code == 400
    )
    assert (
        client.delete("/hosts/host-03", headers=headers(adm_token)).status_code == 200
    )
    assert "host-03" not in client.get("/topology").json()["hosts"]

