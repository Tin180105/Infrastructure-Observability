"""Gom các dòng của bảng alerts (T55) thành incident (T35 mục 2.3 đến 2.5).

Hàm thuần: cùng dữ liệu và cùng topology thì cùng kết quả, không đọc giờ hệ thống.

Quan hệ "giải thích được" (không phải chứng minh nhân quả):
- R1: service_down của service c giải thích service_down của service phụ thuộc vào c.
- R2: host_unreachable của host H giải thích cảnh báo trên H, và service_down của
  service đặt trên H hoặc phụ thuộc vào service đặt trên H.
- R3 (mềm): resource_saturation trên H với service_down của service trên H,
  chỉ ghi gợi ý, không gộp.

Chưa làm: chống chập chờn và thời điểm gửi thông báo (B6, B7 của T35, để T80).
"""
from dataclasses import dataclass
from datetime import datetime, timedelta

from .topology import Topology

QUIET = timedelta(seconds=120)  # R: incident còn mở thêm R sau khi mọi cảnh báo đã hết
RESOURCE_ALERTS = {"HostHighCpu", "HostHighMemory", "HostDiskAlmostFull"}
HOST_EXPORTERS = {"node-exporter", "cadvisor"}


@dataclass
class Event:
    row: dict
    kind: str
    entity: str  # "service:demo-db", "host:host-02" hoặc "alert:<tên luật>"
    host: str | None
    start: datetime
    end: datetime | None  # None: còn firing

    @property
    def name(self) -> str:
        return self.entity.split(":", 1)[1]


def _time(text: str) -> datetime:
    return datetime.fromisoformat(text)


def _classify(row: dict, topology: Topology) -> Event:
    alertname, host, service = row["alertname"], row["host"], row["service"]
    kind, entity = "unmapped", f"alert:{alertname}"
    if row["labels"].get("scope") == "stack" or topology.is_monitoring_host(host):
        kind = "stack_health"
        entity = f"service:{service}" if service else entity
    elif alertname == "EndpointDown" and topology.is_app_service(service):
        kind, entity, host = "service_down", f"service:{service}", topology.host_of(service)
    elif alertname == "ExporterDown" and service in HOST_EXPORTERS and host in topology.hosts:
        kind, entity = "exporter_down", f"host:{host}"
    elif alertname in RESOURCE_ALERTS and host in topology.hosts:
        kind, entity = "resource_saturation", f"host:{host}"

    ended = row["t_resolved"] or row["ends_at"]
    return Event(
        row=row,
        kind=kind,
        entity=entity,
        host=host,
        start=_time(row["t_notify"] or row["starts_at"]),
        end=_time(ended) if row["status"] == "resolved" and ended else None,
    )


def _overlap(a: Event, b: Event) -> bool:
    return (a.end is None or b.start <= a.end + QUIET) and (
        b.end is None or a.start <= b.end + QUIET
    )


def _mark_unreachable_hosts(events: list[Event]) -> None:
    """Node Exporter mất kết nối chỉ thành "host chết" khi cùng lúc có tín hiệu down khác."""
    for event in events:
        if event.kind != "exporter_down" or event.row["service"] != "node-exporter":
            continue
        if any(
            other.host == event.host
            and (
                other.kind == "service_down"
                or (other.kind == "exporter_down" and other.row["service"] == "cadvisor")
            )
            and _overlap(event, other)
            for other in events
        ):
            event.kind = "host_unreachable"


def _rule(cause: Event, effect: Event, topology: Topology) -> str | None:
    """Tên luật nếu `cause` giải thích được `effect`."""
    if cause.kind == "service_down" and effect.kind == "service_down":
        return "R1" if cause.name in topology.requires(effect.name) else None
    if cause.kind == "host_unreachable":
        if effect.kind in ("exporter_down", "resource_saturation"):
            return "R2" if effect.host == cause.host else None
        if effect.kind == "service_down":
            needed = {effect.name} | topology.requires(effect.name)
            return "R2" if needed & topology.services_on(cause.host) else None
    return None


def _group(events: list[Event], topology: Topology) -> list[list[Event]]:
    groups: list[list[Event]] = []
    for event in sorted(events, key=lambda e: (e.start, e.row["id"])):
        matched = [
            group
            for group in groups
            if any(m.end is None or event.start <= m.end + QUIET for m in group)  # còn mở
            and any(
                m.row["fingerprint"] == event.row["fingerprint"]  # cùng cảnh báo firing lại
                or _rule(m, event, topology)
                or _rule(event, m, topology)
                for m in group
            )
        ]
        merged = [m for group in matched for m in group] + [event]
        groups = [g for g in groups if all(g is not m for m in matched)] + [merged]
    return groups


def _describe(members: list[Event], topology: Topology) -> dict:
    roots, explained = [], []
    for event in members:
        causes = [(c, r) for c in members if (r := _rule(c, event, topology))]
        item = {
            "alert_id": event.row["id"],
            "alertname": event.row["alertname"],
            "entity": event.entity,
            "kind": event.kind,
        }
        if not causes:
            roots.append(item)
            continue
        # Ưu tiên nguyên nhân mà bản thân nó không bị ai giải thích (là gốc).
        cause, rule = min(
            causes, key=lambda cr: any(_rule(c, cr[0], topology) for c in members)
        )
        explained.append(item | {"rule": rule, "by": cause.entity})

    observed = {e["entity"].split(":", 1)[1] for e in explained if e["kind"] == "service_down"}
    potential: set[str] = set()
    for root in roots:
        name = root["entity"].split(":", 1)[1]
        if root["kind"] == "service_down":
            potential |= topology.dependents(name)
            observed.discard(name)
        elif root["kind"] == "host_unreachable":
            for service in topology.services_on(name):
                if topology.is_app_service(service):
                    potential |= {service} | topology.dependents(service)
        elif root["kind"] == "resource_saturation":
            potential |= {s for s in topology.services_on(name) if topology.is_app_service(s)}
    potential -= observed
    potential -= {r["entity"].split(":", 1)[1] for r in roots if r["kind"] == "service_down"}

    distinct_roots = {(r["alertname"], r["entity"]) for r in roots}
    low = len(distinct_roots) > 1 or any(r["kind"] in ("exporter_down", "unmapped") for r in roots)
    firing = any(m.end is None for m in members)
    return {
        "incident_id": min(m.row["id"] for m in members),
        "state": "open" if firing else "resolved",
        "confidence": "low" if low else "high",
        "opened_at": min(members, key=lambda m: m.start).start,
        "updated_at": max(_time(m.row["last_received_at"]) for m in members),
        "resolved_at": None if firing else max(m.end for m in members),
        "alert_ids": sorted(m.row["id"] for m in members),
        # Nhiều gốc khác nhau thì không chọn bừa một cái.
        "root_candidate": roots[0]["entity"] if len(distinct_roots) == 1 else None,
        "roots": roots,
        "explained": explained,
        "affected_observed": sorted(observed),
        "affected_potential": sorted(potential),
        "hints": [],
    }


def _add_hints(groups: list[list[Event]], incidents: list[dict], topology: Topology) -> None:
    """R3: chỉ gợi ý hai incident có thể liên quan, không gộp."""
    for i, first in enumerate(groups):
        for j, second in enumerate(groups):
            if i != j and any(
                r.kind == "resource_saturation"
                and s.kind == "service_down"
                and topology.host_of(s.name) == r.host
                and _overlap(r, s)
                for r in first
                for s in second
            ):
                for a, b in ((i, j), (j, i)):
                    hint = {"incident_id": incidents[b]["incident_id"], "rule": "R3"}
                    if hint not in incidents[a]["hints"]:
                        incidents[a]["hints"].append(hint)


def _iso(value: datetime | None) -> str | None:
    return value and value.isoformat(timespec="milliseconds").replace("+00:00", "Z")


def correlate(alerts: list[dict], topology: Topology) -> list[dict]:
    """Nhận các dòng của bảng alerts, trả danh sách incident, mới nhất trước."""
    events = [_classify(row, topology) for row in alerts]
    _mark_unreachable_hosts(events)
    groups = _group(events, topology)
    incidents = [_describe(group, topology) for group in groups]
    _add_hints(groups, incidents, topology)
    incidents.sort(key=lambda i: (i["opened_at"], i["incident_id"]), reverse=True)
    for incident in incidents:
        for key in ("opened_at", "updated_at", "resolved_at"):
            incident[key] = _iso(incident[key])
    return incidents
