"""Đọc và kiểm infra/topology.yml."""
from dataclasses import dataclass
from pathlib import Path

import yaml


class TopologyError(ValueError):
    """File topology sai cấu trúc hoặc tham chiếu tên không tồn tại."""


@dataclass(frozen=True)
class Topology:
    hosts: dict[str, dict]
    services: dict[str, dict]

    def is_monitoring_host(self, host: str | None) -> bool:
        return bool(self.hosts.get(host, {}).get("monitoring"))

    def host_of(self, service: str) -> str | None:
        """Host của service đặt ở đúng một host; exporter chạy nhiều host thì None."""
        return self.services.get(service, {}).get("host")

    def is_app_service(self, service: str | None) -> bool:
        """Service nghiệp vụ: tham gia chuỗi phụ thuộc."""
        host = self.host_of(service)
        return host is not None and not self.is_monitoring_host(host)

    def requires(self, service: str) -> set[str]:
        """Mọi service mà `service` phụ thuộc, trực tiếp hoặc bắc cầu."""
        found: set[str] = set()
        todo = list(self.services[service].get("depends_on", []))
        while todo:
            name = todo.pop()
            if name not in found:
                found.add(name)
                todo.extend(self.services[name].get("depends_on", []))
        return found

    def dependents(self, service: str) -> set[str]:
        """Mọi service phụ thuộc vào `service`, trực tiếp hoặc bắc cầu."""
        return {name for name in self.services if service in self.requires(name)}

    def services_on(self, host: str) -> set[str]:
        return {name for name in self.services if self.host_of(name) == host}


def load_topology(path: str | Path) -> Topology:
    data = yaml.safe_load(Path(path).read_text(encoding="utf-8"))
    try:
        topology = Topology(hosts=dict(data["hosts"]), services=dict(data["services"]))
        _check(topology)
    except (KeyError, TypeError, AttributeError) as exc:
        raise TopologyError(f"sai cấu trúc hoặc thiếu tên: {exc!r}") from exc
    return topology


def _check(topology: Topology) -> None:
    for name, service in topology.services.items():
        hosts = service.get("hosts") or [service["host"]]
        for host in hosts:
            if host not in topology.hosts:
                raise TopologyError(f"service {name}: host {host} không có trong hosts")
        for dependency in service.get("depends_on", []):
            if dependency not in topology.services:
                raise TopologyError(f"service {name}: phụ thuộc {dependency} không tồn tại")
    for name in topology.services:
        if name in topology.requires(name):
            raise TopologyError(f"service {name}: phụ thuộc vòng")
