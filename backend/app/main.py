"""Backend N4.7: tương quan cảnh báo, CSDL user/phân quyền RBAC và chạy thí nghiệm."""
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Literal

import yaml
from fastapi import FastAPI, Header, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, ValidationError
from starlette.concurrency import run_in_threadpool

from . import config, db, rules as rule_store
from .correlation import TopologyError, correlate, load_topology
from .webhook import WebhookPayload, utc_now_iso

WEBHOOK_PATH = "/webhook/alertmanager"


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class UserCreateRequest(BaseModel):
    username: str = Field(min_length=2, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    full_name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=4, max_length=128)
    role: Literal["Administrator", "Viewer"]
    email: str | None = Field(default=None, max_length=160)
    phone: str | None = Field(default=None, max_length=32)
    is_active: bool = True


class UserUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    phone: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=160)
    role: Literal["Administrator", "Viewer"] | None = None
    is_active: bool | None = None
    password: str | None = Field(default=None, min_length=4, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    phone: str | None = Field(default=None, max_length=32)


class ChangePasswordRequest(BaseModel):
    old_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=4, max_length=128)


class AckRequest(BaseModel):
    note: str | None = Field(default=None, max_length=300)


class AlertRuleCreateRequest(BaseModel):
    name: str = Field(min_length=3, max_length=64)
    group: Literal["host", "service", "stack"] = "host"
    preset: str = Field(default="custom", min_length=1, max_length=40)
    op: Literal[">", ">=", "<", "<=", "=="] = ">"
    threshold: float | None = None
    expr: str | None = Field(default=None, max_length=1000)
    for_duration: str | None = Field(default="2m", max_length=16)
    severity: Literal["warning", "critical"] = "warning"
    summary: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=500)


class AlertRuleUpdateRequest(BaseModel):
    threshold: float | None = None
    expr: str | None = Field(default=None, max_length=1000)
    for_duration: str | None = Field(default=None, max_length=16)
    clear_for: bool = False
    severity: Literal["warning", "critical"] | None = None
    summary: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=500)


class HostCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")
    ip: str = Field(min_length=1, max_length=128)
    port: int = Field(default=9100, ge=1, le=65535)
    vm: str | None = Field(default="vm3", max_length=64)
    zone: str = Field(default="zone-a", min_length=1, max_length=64)
    rack: str = Field(default="rack-04", min_length=1, max_length=64)


def _extract_bearer(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip()
    return None


def create_app(
    db_path: str | None = None,
    topology_path: str | None = None,
    rules_dir: str | Path | None = None,
    prometheus_url: str | None = None,
) -> FastAPI:
    path = db_path or config.db_path()
    topo_path = topology_path or config.topology_path()
    rdir = Path(rules_dir) if rules_dir is not None else config.rules_dir()
    prom_url = config.prometheus_url() if prometheus_url is None else (prometheus_url or None)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        db.init_db(path)
        yield

    app = FastAPI(title="N4.7 backend", version="0.4.0", lifespan=lifespan)

    def current_user(authorization: str | None) -> dict[str, Any]:
        token = _extract_bearer(authorization)
        user = db.get_session_user(path, token) if token else None
        if user is None:
            raise HTTPException(401, "Chưa đăng nhập hoặc phiên đã hết hạn")
        return user

    def authorize(
        authorization: str | None, code: str, action_label: str, target: str
    ) -> dict[str, Any]:
        user = current_user(authorization)
        if code not in user["permissions"]:
            db.add_audit_log(
                path,
                user["username"],
                user["role"],
                action_label,
                target,
                "denied",
                f"Thiếu quyền {code}",
            )
            raise HTTPException(403, f"Vai trò {user['role']} không có quyền: {code}")
        return user

    @app.get("/health")
    def health():
        try:
            version = db.schema_version(path)
        except sqlite3.Error:
            return JSONResponse({"status": "degraded", "db": "down"}, status_code=503)
        return {"status": "ok", "db": "up", "schema_version": version}

    @app.post(WEBHOOK_PATH)
    async def alertmanager_webhook(request: Request):
        received_at = utc_now_iso()
        raw = (await request.body()).decode("utf-8", errors="replace")
        try:
            payload = WebhookPayload.model_validate_json(raw)
        except ValidationError as exc:
            return JSONResponse(
                {"detail": exc.errors(include_url=False, include_input=False)},
                status_code=422,
            )
        try:
            event_id = await run_in_threadpool(db.save_webhook, path, received_at, raw, payload)
        except sqlite3.Error:
            return JSONResponse({"detail": "db error"}, status_code=503)
        return {"event_id": event_id, "alerts": len(payload.alerts), "received_at": received_at}

    @app.get("/webhook/episodes")
    def webhook_episodes(limit: int = Query(50, ge=1, le=1000)):
        return db.episodes(path, limit)

    @app.get("/alerts")
    def alerts(
        status: Literal["firing", "resolved"] | None = None,
        limit: int = Query(50, ge=1, le=1000),
    ):
        return db.list_alerts(path, status, limit)

    @app.post("/alerts/{alert_id}/ack")
    def ack_alert(
        alert_id: int,
        body: AckRequest,
        authorization: str | None = Header(default=None),
    ):
        user = authorize(authorization, "alert:ack", "Xác nhận cảnh báo (Ack)", f"alert:{alert_id}")
        acked = db.ack_alert(path, alert_id, user["username"], body.note)
        if acked is None:
            raise HTTPException(404, "Không tìm thấy cảnh báo")
        db.add_audit_log(
            path,
            user["username"],
            user["role"],
            "Xác nhận cảnh báo",
            f"alert:{alert_id}",
            "success",
            body.note or "Đã xác nhận cảnh báo",
        )
        return acked

    def topology_or_503():
        try:
            return load_topology(topo_path)
        except (OSError, yaml.YAMLError, TopologyError) as exc:
            raise HTTPException(503, f"topology error: {exc}") from exc

    @app.get("/topology")
    def topology():
        loaded = topology_or_503()
        merged_hosts: dict[str, dict[str, Any]] = {}
        for h in db.list_registered_hosts(path):
            merged_hosts[h["name"]] = {
                "zone": h["zone"],
                "rack": h["rack"],
                "vm": h["vm"] or "vm3",
                "ip": h["ip"],
                "port": h["port"],
                "custom": True,
                "created_at": h["created_at"],
            }
        for name, info in loaded.hosts.items():
            if name not in merged_hosts:
                merged_hosts[name] = info
        return {"hosts": merged_hosts, "services": loaded.services}

    @app.get("/incidents")
    def incidents(
        state: Literal["open", "resolved"] | None = None,
        limit: int = Query(50, ge=1, le=1000),
    ):
        found = correlate(db.all_alerts(path), topology_or_503())
        return [i for i in found if state in (None, i["state"])][:limit]

    @app.get("/incidents/{incident_id}")
    def incident(incident_id: int):
        for found in correlate(db.all_alerts(path), topology_or_503()):
            if found["incident_id"] == incident_id:
                return found
        raise HTTPException(404, "không có incident này")

    @app.post("/auth/login")
    def auth_login(body: LoginRequest):
        auth = db.authenticate_user(path, body.username, body.password)
        if auth is None:
            db.add_audit_log(
                path,
                body.username,
                "Anonymous",
                "Đăng nhập",
                "Hệ thống",
                "denied",
                "Sai tài khoản hoặc mật khẩu",
            )
            raise HTTPException(401, "Sai tên đăng nhập hoặc mật khẩu")
        if auth.get("disabled"):
            db.add_audit_log(
                path,
                auth["username"],
                auth["role"],
                "Đăng nhập",
                "Hệ thống",
                "denied",
                "Tài khoản đang bị khóa",
            )
            raise HTTPException(403, "Tài khoản đang bị vô hiệu hóa")
        db.add_audit_log(
            path,
            auth["user"]["username"],
            auth["user"]["role"],
            "Đăng nhập",
            "Hệ thống",
            "success",
            "Đăng nhập thành công",
        )
        return auth

    @app.post("/auth/logout")
    def auth_logout(authorization: str | None = Header(default=None)):
        user = current_user(authorization)
        token = _extract_bearer(authorization)
        if token:
            db.delete_session(path, token)
        db.add_audit_log(
            path, user["username"], user["role"], "Đăng xuất", "Hệ thống", "success", None
        )
        return {"ok": True}

    @app.get("/auth/me")
    def auth_me(authorization: str | None = Header(default=None)):
        return authorize(
            authorization, "profile:view", "Xem thông tin tài khoản cá nhân", "profile"
        )

    @app.patch("/auth/profile")
    def auth_update_profile(
        body: ProfileUpdateRequest,
        authorization: str | None = Header(default=None),
    ):
        user = authorize(
            authorization, "profile:view", "Cập nhật hồ sơ cá nhân", "profile"
        )
        updated = db.update_user(
            path,
            user["id"],
            full_name=body.full_name,
            phone=body.phone,
        )
        db.add_audit_log(
            path,
            user["username"],
            user["role"],
            "Cập nhật hồ sơ cá nhân",
            user["username"],
            "success",
            None,
        )
        return {**updated, "permissions": user["permissions"]}

    @app.post("/auth/change-password")
    def auth_change_password(
        body: ChangePasswordRequest,
        authorization: str | None = Header(default=None),
    ):
        user = authorize(
            authorization, "profile:view", "Đổi mật khẩu cá nhân", "profile"
        )
        ok = db.change_own_password(path, user["id"], body.old_password, body.new_password)
        if not ok:
            db.add_audit_log(
                path,
                user["username"],
                user["role"],
                "Đổi mật khẩu cá nhân",
                user["username"],
                "denied",
                "Mật khẩu cũ không đúng",
            )
            raise HTTPException(400, "Mật khẩu cũ không đúng")
        db.add_audit_log(
            path,
            user["username"],
            user["role"],
            "Đổi mật khẩu cá nhân",
            user["username"],
            "success",
            "Đã đăng xuất các phiên cũ",
        )
        return {"ok": True, "logged_out": True}

    @app.get("/permissions")
    def permissions_catalog():
        return db.list_permissions_catalog(path)

    @app.get("/roles")
    def roles_matrix():
        return db.list_roles_matrix(path)

    @app.get("/users")
    def list_users(authorization: str | None = Header(default=None)):
        authorize(authorization, "user:manage", "Xem danh sách người dùng", "users")
        return db.list_users(path)

    @app.post("/users", status_code=201)
    def create_user(body: UserCreateRequest, authorization: str | None = Header(default=None)):
        actor = authorize(authorization, "user:manage", "Thêm người dùng", body.username)
        try:
            created = db.create_user(
                path,
                body.username,
                body.full_name,
                body.password,
                body.role,
                body.email,
                body.phone,
                body.is_active,
            )
        except sqlite3.IntegrityError as exc:
            raise HTTPException(409, "Tên đăng nhập đã tồn tại") from exc
        except ValueError as exc:
            raise HTTPException(400, str(exc)) from exc
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Thêm người dùng",
            created["username"],
            "success",
            f"Vai trò {created['role']}",
        )
        return created

    @app.patch("/users/{user_id}")
    def update_user(
        user_id: int,
        body: UserUpdateRequest,
        authorization: str | None = Header(default=None),
    ):
        actor = authorize(authorization, "user:manage", "Cập nhật người dùng", f"user:{user_id}")
        if actor["id"] == user_id and body.is_active is False:
            raise HTTPException(400, "Không thể tự khóa tài khoản đang đăng nhập")
        updated = db.update_user(
            path,
            user_id,
            full_name=body.full_name,
            phone=body.phone,
            email=body.email,
            role_name=body.role,
            is_active=body.is_active,
            password=body.password,
        )
        if updated is None:
            raise HTTPException(404, "Không tìm thấy người dùng")
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Cập nhật người dùng",
            updated["username"],
            "success",
            f"Vai trò={updated['role']}, active={updated['is_active']}",
        )
        return updated

    @app.delete("/users/{user_id}")
    def delete_user(user_id: int, authorization: str | None = Header(default=None)):
        actor = authorize(authorization, "user:manage", "Xóa người dùng", f"user:{user_id}")
        if actor["id"] == user_id:
            raise HTTPException(400, "Không thể tự xóa tài khoản đang đăng nhập")
        deleted = db.delete_user(path, user_id)
        if not deleted:
            raise HTTPException(404, "Không tìm thấy người dùng")
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Xóa người dùng",
            f"user:{user_id}",
            "success",
            None,
        )
        return {"deleted": True, "id": user_id}

    @app.get("/audit-logs")
    def audit_logs(
        limit: int = Query(100, ge=1, le=500),
        authorization: str | None = Header(default=None),
    ):
        authorize(authorization, "audit:view", "Xem nhật ký quản trị", "audit_logs")
        return db.list_audit_logs(path, limit)

    @app.get("/alert-rules")
    def get_alert_rules(authorization: str | None = Header(default=None)):
        authorize(authorization, "alert:view", "Xem luật cảnh báo", "alert_rules")
        try:
            return rule_store.list_rules(rdir)
        except rule_store.RuleError as exc:
            raise HTTPException(500, str(exc)) from exc

    @app.post("/alert-rules", status_code=201)
    def add_alert_rule(
        body: AlertRuleCreateRequest,
        authorization: str | None = Header(default=None),
    ):
        actor = authorize(
            authorization, "alert:threshold_config", "Thêm luật cảnh báo", body.name
        )
        try:
            result = rule_store.create_rule(
                rdir,
                name=body.name,
                group=body.group,
                preset=body.preset,
                op=body.op,
                threshold=body.threshold,
                expr=body.expr,
                for_duration=body.for_duration,
                severity=body.severity,
                summary=body.summary,
                description=body.description,
                prometheus_url=prom_url,
            )
        except rule_store.RuleConflictError as exc:
            raise HTTPException(409, str(exc)) from exc
        except rule_store.RuleError as exc:
            raise HTTPException(400, str(exc)) from exc
        except OSError as exc:
            raise HTTPException(500, f"Không ghi được file luật cảnh báo: {exc}") from exc
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Thêm luật cảnh báo",
            result["rule"]["name"],
            "success",
            f"expr={result['rule']['expr']}, reloaded={result['reloaded']}",
        )
        return result

    @app.patch("/alert-rules/{rule_name}")
    def patch_alert_rule(
        rule_name: str,
        body: AlertRuleUpdateRequest,
        authorization: str | None = Header(default=None),
    ):
        actor = authorize(
            authorization, "alert:threshold_config", "Cập nhật luật cảnh báo", rule_name
        )
        try:
            result = rule_store.update_rule(
                rdir,
                rule_name,
                threshold=body.threshold,
                expr=body.expr,
                for_duration=body.for_duration,
                clear_for=body.clear_for,
                severity=body.severity,
                summary=body.summary,
                description=body.description,
                prometheus_url=prom_url,
            )
        except rule_store.RuleNotFoundError as exc:
            raise HTTPException(404, str(exc)) from exc
        except rule_store.RuleError as exc:
            raise HTTPException(400, str(exc)) from exc
        except OSError as exc:
            raise HTTPException(500, f"Không ghi được file luật cảnh báo: {exc}") from exc
        detail = f"threshold={result['rule']['threshold']}, for={result['rule']['for_duration']}"
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Cập nhật ngưỡng cảnh báo",
            rule_name,
            "success",
            detail,
        )
        return result

    @app.post("/hosts", status_code=201)
    def add_host(
        body: HostCreateRequest,
        authorization: str | None = Header(default=None),
    ):
        actor = authorize(
            authorization, "target:manage", "Đăng ký host", body.name
        )
        loaded = topology_or_503()
        name = body.name.strip()
        if name in loaded.hosts:
            raise HTTPException(409, f"Host '{name}' đã tồn tại trong topology.yml")
        try:
            created = db.create_registered_host(
                path,
                name=name,
                ip=body.ip.strip(),
                port=body.port,
                vm=(body.vm or "vm3").strip() or "vm3",
                zone=body.zone.strip() or "zone-a",
                rack=body.rack.strip() or "rack-04",
                created_by=actor["username"],
            )
        except sqlite3.IntegrityError as exc:
            raise HTTPException(409, f"Host '{name}' đã được đăng ký trước đó") from exc
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Đăng ký host",
            name,
            "success",
            f"ip={created['ip']}:{created['port']}, zone={created['zone']}, rack={created['rack']}",
        )
        return created

    @app.delete("/hosts/{host_name}")
    def remove_host(
        host_name: str,
        authorization: str | None = Header(default=None),
    ):
        actor = authorize(
            authorization, "target:manage", "Xóa host", host_name
        )
        loaded = topology_or_503()
        if host_name in loaded.hosts:
            raise HTTPException(400, f"Host mặc định '{host_name}' không thể xóa")
        if not db.delete_registered_host(path, host_name):
            raise HTTPException(404, f"Không tìm thấy host '{host_name}'")
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Xóa host",
            host_name,
            "success",
            None,
        )
        return {"deleted": True, "name": host_name}

    @app.delete("/alert-rules/{rule_name}")
    def remove_alert_rule(rule_name: str, authorization: str | None = Header(default=None)):
        actor = authorize(
            authorization, "alert:threshold_config", "Xóa luật cảnh báo", rule_name
        )
        try:
            result = rule_store.delete_rule(rdir, rule_name, prometheus_url=prom_url)
        except rule_store.RuleNotFoundError as exc:
            raise HTTPException(404, str(exc)) from exc
        except rule_store.RuleError as exc:
            raise HTTPException(400, str(exc)) from exc
        except OSError as exc:
            raise HTTPException(500, f"Không ghi được file luật cảnh báo: {exc}") from exc
        db.add_audit_log(
            path,
            actor["username"],
            actor["role"],
            "Xóa luật cảnh báo",
            rule_name,
            "success",
            None,
        )
        return result

    return app


app = create_app()
