"""Quản lý luật cảnh báo Prometheus (alerts.yml + custom_alerts.yml) và hot-reload."""
from __future__ import annotations

import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import yaml

CORE_RULES_FILE = "alerts.yml"
CUSTOM_RULES_FILE = "custom_alerts.yml"

_THRESHOLD_RE = re.compile(
    r"^(.+?)\s*(>=|<=|==|!=|>|<)\s*(-?\d+(?:\.\d+)?)\s*$",
    re.DOTALL,
)
_DURATION_RE = re.compile(r"^\d+[smhd]$")
_NAME_RE = re.compile(r"^[A-Za-z][A-Za-z0-9_]{2,63}$")

METRIC_PRESETS: dict[str, tuple[str, str]] = {
    "cpu": (
        "100 - (avg by (env, zone, rack, host, service, tier) "
        '(rate(node_cpu_seconds_total{mode="idle"}[1m])) * 100)',
        "%",
    ),
    "memory": (
        "(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100",
        "%",
    ),
    "disk": (
        '(1 - node_filesystem_avail_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"} '
        '/ node_filesystem_size_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs|fuse.*"}) * 100',
        "%",
    ),
    "probe_latency": (
        "max by (env, zone, rack, host, service, tier) (probe_duration_seconds)",
        "s",
    ),
    "http_status": (
        "max by (env, zone, rack, host, service, tier) (probe_http_status_code)",
        "",
    ),
    "container_cpu": (
        '100 * sum by (host, name) (rate(container_cpu_usage_seconds_total{name!=""}[1m]))',
        "%",
    ),
    "container_ram": (
        'sum by (host, name) (container_memory_working_set_bytes{name!=""}) / 1048576',
        "MB",
    ),
    "scrape_duration": (
        "max by (host, job, service) (scrape_duration_seconds)",
        "s",
    ),
    "notify_failed": (
        "sum by (integration) (increase(alertmanager_notifications_failed_total[5m]))",
        "",
    ),
}

FIXED_PRESETS: dict[str, str] = {
    "probe_down": "probe_success == 0",
    "host_down": "up == 0",
    "target_down": "up == 0",
}


class RuleError(ValueError):
    """Lỗi dữ liệu hoặc cú pháp luật cảnh báo."""


class RuleConflictError(RuleError):
    """Tên luật đã tồn tại."""


class RuleNotFoundError(RuleError):
    """Không tìm thấy luật."""


def extract_threshold(expr: str) -> dict[str, Any] | None:
    """Tách biểu thức có so sánh số ở cuối, ví dụ `... > 80`."""
    match = _THRESHOLD_RE.match((expr or "").strip())
    if not match:
        return None
    left, op, raw_val = match.groups()
    num = float(raw_val)
    val: int | float = int(num) if num.is_integer() else num
    return {"left": left.strip(), "op": op, "threshold": val}


def _fmt_num(val: float | int) -> str:
    return str(int(val)) if float(val).is_integer() else f"{float(val):g}"


def _read_yaml(file_path: Path) -> dict[str, Any]:
    if not file_path.exists():
        return {"groups": []}
    data = yaml.safe_load(file_path.read_text(encoding="utf-8")) or {}
    if not isinstance(data, dict) or not isinstance(data.get("groups", []), list):
        raise RuleError(f"File {file_path.name} không đúng định dạng Prometheus groups")
    data.setdefault("groups", [])
    return data


def _serialize_rule(rule: dict[str, Any], group_name: str, source_file: str) -> dict[str, Any]:
    expr = str(rule.get("expr", "")).strip()
    parsed = extract_threshold(expr)
    labels = rule.get("labels") or {}
    annotations = rule.get("annotations") or {}
    name = str(rule.get("alert", ""))
    return {
        "name": name,
        "group": group_name,
        "source_file": source_file,
        "editable": name != "Watchdog",
        "deletable": name != "Watchdog",
        "expr": expr,
        "op": parsed["op"] if parsed else None,
        "threshold": parsed["threshold"] if parsed else None,
        "for_duration": str(rule["for"]) if rule.get("for") else None,
        "severity": str(labels.get("severity") or "warning"),
        "summary": str(annotations.get("summary") or ""),
        "description": str(annotations.get("description") or ""),
    }


def list_rules(rules_dir: Path) -> list[dict[str, Any]]:
    """Đọc toàn bộ luật; luật mới thêm trong custom_alerts.yml hiện lên đầu tiên."""
    items: list[dict[str, Any]] = []
    for fname in (CUSTOM_RULES_FILE, CORE_RULES_FILE):
        fpath = rules_dir / fname
        if not fpath.exists():
            continue
        doc = _read_yaml(fpath)
        for grp in doc["groups"]:
            gname = str(grp.get("name") or "custom")
            for rule in grp.get("rules") or []:
                if isinstance(rule, dict) and rule.get("alert"):
                    items.append(_serialize_rule(rule, gname, fname))
    return items


def _reload_prometheus(prometheus_url: str | None) -> bool:
    if not prometheus_url:
        return True
    url = f"{prometheus_url.rstrip('/')}/-/reload"
    req = urllib.request.Request(url, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return 200 <= resp.status < 300
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace").strip()
        raise RuleError(f"Prometheus từ chối luật (HTTP {exc.code}): {detail}") from exc
    except urllib.error.URLError:
        return False


class _RuleDumper(yaml.SafeDumper):
    """YAML dumper giữ block nhiều dòng sạch (style='|') và không ngắt dòng dài."""


def _str_representer(dumper: yaml.SafeDumper, data: str):
    style = "|" if "\n" in data else None
    return dumper.represent_scalar("tag:yaml.org,2002:str", data, style=style)


_RuleDumper.add_representer(str, _str_representer)


def _write_and_reload(
    file_path: Path, data: dict[str, Any], prometheus_url: str | None
) -> bool:
    existed = file_path.exists()
    previous = file_path.read_text(encoding="utf-8") if existed else None
    file_path.parent.mkdir(parents=True, exist_ok=True)
    rendered = yaml.dump(
        data,
        Dumper=_RuleDumper,
        allow_unicode=True,
        sort_keys=False,
        default_flow_style=False,
        width=4096,
    )
    file_path.write_text(rendered, encoding="utf-8")
    try:
        return _reload_prometheus(prometheus_url)
    except Exception:
        if previous is not None:
            file_path.write_text(previous, encoding="utf-8")
        elif not existed and file_path.exists():
            file_path.unlink()
        raise


def _validate_duration(val: str | None) -> str | None:
    if val is None or val == "":
        return None
    cleaned = val.strip()
    if not _DURATION_RE.match(cleaned):
        raise RuleError("Thời gian duy trì phải đúng định dạng như 30s, 1m, 2m, 5m")
    return cleaned


def update_rule(
    rules_dir: Path,
    name: str,
    *,
    threshold: float | None = None,
    expr: str | None = None,
    for_duration: str | None = None,
    clear_for: bool = False,
    severity: str | None = None,
    summary: str | None = None,
    description: str | None = None,
    prometheus_url: str | None = None,
) -> dict[str, Any]:
    """Cập nhật ngưỡng hoặc thuộc tính của luật cảnh báo đã có."""
    if name == "Watchdog":
        raise RuleError("Không thể chỉnh sửa luật tín hiệu sống Watchdog")

    target_file: Path | None = None
    target_doc: dict[str, Any] | None = None
    target_group = ""
    target_rule: dict[str, Any] | None = None

    for fname in (CUSTOM_RULES_FILE, CORE_RULES_FILE):
        fpath = rules_dir / fname
        if not fpath.exists():
            continue
        doc = _read_yaml(fpath)
        for grp in doc["groups"]:
            for rule in grp.get("rules") or []:
                if isinstance(rule, dict) and rule.get("alert") == name:
                    target_file = fpath
                    target_doc = doc
                    target_group = str(grp.get("name") or "custom")
                    target_rule = rule
                    break
            if target_rule is not None:
                break
        if target_rule is not None:
            break

    if target_rule is None or target_file is None or target_doc is None:
        raise RuleNotFoundError(f"Không tìm thấy luật cảnh báo {name}")

    old_parsed = extract_threshold(str(target_rule.get("expr", "")))
    if expr is not None:
        cleaned_expr = expr.strip()
        if not cleaned_expr:
            raise RuleError("Biểu thức PromQL không được để trống")
        target_rule["expr"] = cleaned_expr
    elif threshold is not None:
        if old_parsed is None:
            raise RuleError(f"Luật {name} không phải dạng so sánh số để đổi ngưỡng nhanh")
        new_num = _fmt_num(threshold)
        target_rule["expr"] = f"{old_parsed['left']} {old_parsed['op']} {new_num}"
        old_num = _fmt_num(old_parsed["threshold"])
        annotations = target_rule.setdefault("annotations", {})
        if isinstance(annotations.get("description"), str) and description is None:
            annotations["description"] = annotations["description"].replace(
                f"ngưỡng {old_num}%", f"ngưỡng {new_num}%"
            )

    if clear_for:
        target_rule.pop("for", None)
    elif for_duration is not None:
        valid_for = _validate_duration(for_duration)
        if valid_for:
            target_rule["for"] = valid_for
        else:
            target_rule.pop("for", None)

    if severity is not None:
        target_rule.setdefault("labels", {})["severity"] = severity
    if summary is not None:
        target_rule.setdefault("annotations", {})["summary"] = summary.strip()
    if description is not None:
        target_rule.setdefault("annotations", {})["description"] = description.strip()

    reloaded = _write_and_reload(target_file, target_doc, prometheus_url)
    return {
        "rule": _serialize_rule(target_rule, target_group, target_file.name),
        "reloaded": reloaded,
    }


def create_rule(
    rules_dir: Path,
    *,
    name: str,
    group: str = "host",
    preset: str = "custom",
    op: str = ">",
    threshold: float | None = None,
    expr: str | None = None,
    for_duration: str | None = "2m",
    severity: str = "warning",
    summary: str = "",
    description: str = "",
    prometheus_url: str | None = None,
) -> dict[str, Any]:
    """Thêm luật cảnh báo mới vào custom_alerts.yml và reload Prometheus."""
    cleaned_name = name.strip()
    if not _NAME_RE.match(cleaned_name):
        raise RuleError(
            "Tên luật chỉ gồm chữ cái, số, dấu _ (3-64 ký tự, bắt đầu bằng chữ cái)"
        )
    existing = {r["name"] for r in list_rules(rules_dir)}
    if cleaned_name in existing:
        raise RuleConflictError(f"Luật cảnh báo {cleaned_name} đã tồn tại")

    if preset in METRIC_PRESETS:
        if threshold is None:
            raise RuleError("Cần nhập giá trị ngưỡng cho loại chỉ số này")
        base_expr, unit = METRIC_PRESETS[preset]
        num_str = _fmt_num(threshold)
        final_expr = f"{base_expr} {op} {num_str}"
        if not summary:
            target_lbl = "{{ $labels.service }}" if group == "service" else "{{ $labels.host }}"
            summary = f"{cleaned_name} trên {target_lbl}"
        if not description:
            description = (
                f"Giá trị đo {{{{ $value | printf \"%.1f\" }}}}{unit} (ngưỡng {num_str}{unit})."
            )
    elif preset in FIXED_PRESETS:
        final_expr = FIXED_PRESETS[preset]
        if not summary:
            summary = f"{cleaned_name} trên {{{{ $labels.instance }}}}"
    elif preset == "custom":
        final_expr = (expr or "").strip()
        if not final_expr:
            raise RuleError("Biểu thức PromQL không được để trống")
        if not summary:
            summary = cleaned_name
    else:
        raise RuleError(f"Loại chỉ số không hợp lệ: {preset}")

    valid_for = _validate_duration(for_duration)
    new_rule: dict[str, Any] = {
        "alert": cleaned_name,
        "expr": final_expr,
        "labels": {"severity": severity},
        "annotations": {"summary": summary, "description": description},
    }
    if valid_for:
        new_rule["for"] = valid_for

    fpath = rules_dir / CUSTOM_RULES_FILE
    doc = _read_yaml(fpath)
    grp = next((g for g in doc["groups"] if g.get("name") == group), None)
    if grp is None:
        grp = {"name": group, "rules": []}
        doc["groups"].insert(0, grp)
    else:
        doc["groups"].remove(grp)
        doc["groups"].insert(0, grp)
    grp.setdefault("rules", []).insert(0, new_rule)

    reloaded = _write_and_reload(fpath, doc, prometheus_url)
    return {
        "rule": _serialize_rule(new_rule, group, CUSTOM_RULES_FILE),
        "reloaded": reloaded,
    }


def delete_rule(
    rules_dir: Path, name: str, prometheus_url: str | None = None
) -> dict[str, Any]:
    """Xóa luật cảnh báo (ngoại trừ Watchdog) và nạp lại Prometheus."""
    if name == "Watchdog":
        raise RuleError("Không thể xóa luật tín hiệu sống Watchdog")

    for fname in (CUSTOM_RULES_FILE, CORE_RULES_FILE):
        fpath = rules_dir / fname
        if not fpath.exists():
            continue
        doc = _read_yaml(fpath)
        removed = False
        kept_groups: list[dict[str, Any]] = []
        for grp in doc["groups"]:
            rules = [
                r
                for r in (grp.get("rules") or [])
                if not (isinstance(r, dict) and r.get("alert") == name)
            ]
            if len(rules) != len(grp.get("rules") or []):
                removed = True
            if rules:
                grp["rules"] = rules
                kept_groups.append(grp)
        if removed:
            doc["groups"] = kept_groups
            reloaded = _write_and_reload(fpath, doc, prometheus_url)
            return {"deleted": True, "name": name, "reloaded": reloaded}

    raise RuleNotFoundError(f"Không tìm thấy luật cảnh báo {name}")
