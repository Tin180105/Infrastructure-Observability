"""T56: gom cảnh báo thành incident.

- Dữ liệu S3 thật: bảng alerts ghi ở T55 (chạy trên lab ngày 23/12/2026).
- Lỗi dây chuyền (S6), host chết (S9): payload GIẢ LẬP, đi qua webhook như thật.
  Cảnh báo kỳ vọng suy từ cấu hình (T35 phụ lục D), chưa chạy trên lab.
"""
import json
from datetime import datetime, timedelta
from pathlib import Path

import pytest
import yaml
from fastapi.testclient import TestClient

from app.config import DEFAULT_TOPOLOGY_PATH
from app.correlation import TopologyError, correlate, load_topology
from app.main import WEBHOOK_PATH, create_app

DATA = Path(__file__).parent / "data"
TOPOLOGY = load_topology(DEFAULT_TOPOLOGY_PATH)
T0 = datetime.fromisoformat("2027-01-01T00:00:00+00:00")

HOSTS = {"host-01": "rack-02", "host-02": "rack-03", "monitoring-01": "rack-01"}


def at(seconds):
    return (T0 + timedelta(seconds=seconds)).isoformat().replace("+00:00", "Z")


def down(service):
    return ("EndpointDown", TOPOLOGY.host_of(service), service)


def exporter(host, service="node-exporter"):
    return ("ExporterDown", host, service)


def row(number, alert, start=0, end=None):
    """Một dòng của bảng alerts."""
    alertname, host, service = alert
    return {
        "id": number,
        "fingerprint": f"{alertname}/{host}/{service}",
        "alertname": alertname,
        "host": host,
        "service": service,
        "status": "firing" if end is None else "resolved",
        "starts_at": at(start),
        "t_notify": at(start),
        "t_resolved": None if end is None else at(end),
        "ends_at": None if end is None else at(end),
        "last_received_at": at(start if end is None else end),
        "labels": {},
    }


def run(*alerts):
    """alerts: (cảnh báo, giây bắt đầu[, giây hết]). Trả incident, cũ nhất trước."""
    return correlate([row(n, *a) for n, a in enumerate(alerts, 1)], TOPOLOGY)[::-1]


def roots(incident):
    return [r["entity"] for r in incident["roots"]]


# --- S3 thật -----------------------------------------------------------------

@pytest.mark.parametrize(
    "file, state", [("s3_t55_alerts_firing.json", "open"),
                    ("s3_t55_alerts_resolved.json", "resolved")],
)
def test_real_s3_is_one_incident_rooted_at_demo_app(file, state):
    alerts = json.loads((DATA / file).read_text(encoding="utf-8"))
    [incident] = correlate(alerts, TOPOLOGY)
    assert (incident["state"], incident["confidence"]) == (state, "high")
    assert incident["root_candidate"] == "service:demo-app"
    assert incident["affected_observed"] == ["demo-web"]
    assert incident["affected_potential"] == []
    assert incident["alert_ids"] == [1, 2]


# --- Lỗi dây chuyền giả lập --------------------------------------------------

def webhook(status, alertname, host, service, start, end=None):
    return {
        "version": "4",
        "status": status,
        "alerts": [{
            "status": status,
            "labels": {
                "alertname": alertname, "env": "lab", "zone": "zone-a",
                "rack": HOSTS[host], "host": host, "service": service,
            },
            "startsAt": at(start),
            "endsAt": at(end) if end is not None else "0001-01-01T00:00:00Z",
            "fingerprint": f"{alertname}-{host}-{service}",
        }],
    }


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(str(tmp_path / "lab.db"))) as c:
        yield c


def test_cascade_through_webhook(client):
    """S6: dừng demo-db. Triệu chứng tới trước, gốc tới sau."""
    for service in ("demo-web", "demo-app", "demo-db"):
        payload = webhook("firing", *down(service), start=0)
        assert client.post(WEBHOOK_PATH, json=payload).status_code == 200
    client.post(WEBHOOK_PATH, json=payload)  # Alertmanager gửi lặp

    [incident] = client.get("/incidents?state=open").json()
    assert incident["root_candidate"] == "service:demo-db"
    assert incident["affected_observed"] == ["demo-app", "demo-web"]
    assert [e["rule"] for e in incident["explained"]] == ["R1", "R1"]
    assert len(incident["alert_ids"]) == 3
    assert client.get(f"/incidents/{incident['incident_id']}").json() == incident
    assert client.get("/incidents?state=resolved").json() == []
    assert client.get("/incidents/999").status_code == 404


def test_only_symptom_so_far_lists_potential_impact():
    [incident] = run((down("demo-db"), 0))
    assert incident["affected_observed"] == []
    assert incident["affected_potential"] == ["demo-app", "demo-web"]


@pytest.mark.parametrize("root_at", [20, 130])
def test_dead_host_is_the_root_even_when_it_arrives_late(root_at):
    """S9: host-02 chết. Ca gốc đến muộn (130 s) vẫn thay gốc cũ."""
    [incident] = run(
        (down("demo-web"), 0),
        (down("demo-app"), 0),
        (down("demo-db"), 0),
        (exporter("host-02", "cadvisor"), 30),
        (exporter("host-02"), root_at),
    )
    assert roots(incident) == ["host:host-02"]
    assert incident["roots"][0]["kind"] == "host_unreachable"
    assert incident["confidence"] == "high"
    assert incident["affected_observed"] == ["demo-app", "demo-db", "demo-web"]
    assert len(incident["explained"]) == 4


def test_node_exporter_alone_is_not_a_dead_host():
    [incident] = run((exporter("host-02"), 0))
    assert incident["roots"][0]["kind"] == "exporter_down"
    assert incident["confidence"] == "low"
    assert incident["affected_potential"] == []


def test_independent_faults_stay_apart_with_a_hint():
    """S1 chạy cùng S6: CPU cao ở host-01 và demo-db dừng."""
    cpu, db = run(
        (("HostHighCpu", "host-01", "node-exporter"), 0),
        (down("demo-db"), 10),
        (down("demo-app"), 10),
        (down("demo-web"), 10),
    )
    assert (roots(cpu), roots(db)) == (["host:host-01"], ["service:demo-db"])
    assert cpu["hints"] == [{"incident_id": db["incident_id"], "rule": "R3"}]
    assert db["hints"] == [{"incident_id": cpu["incident_id"], "rule": "R3"}]


def test_two_unrelated_roots_in_one_incident_are_low_confidence():
    [incident] = run(
        (down("demo-db"), 0),
        (down("demo-web"), 0),
        (exporter("host-01"), 10),
        (exporter("host-01", "cadvisor"), 10),
    )
    assert sorted(roots(incident)) == ["host:host-01", "service:demo-db"]
    assert (incident["confidence"], incident["root_candidate"]) == ("low", None)


def test_separate_runs_are_separate_incidents_but_quick_refire_is_not():
    first, second = run((down("demo-app"), 0, 60), (down("demo-app"), 3600, 3660))
    assert first["incident_id"] != second["incident_id"]
    assert len(run((down("demo-app"), 0, 60), (down("demo-app"), 120, 180))) == 1


def test_stack_and_unknown_alerts_are_kept_apart():
    incidents = run(
        (down("demo-app"), 0),
        (("ExporterDown", "monitoring-01", "prometheus"), 0),
        (("SomethingNew", "host-01", "demo-app"), 0),
    )
    assert [i["roots"][0]["kind"] for i in incidents] == [
        "service_down", "stack_health", "unmapped",
    ]


def test_no_alerts_no_incidents(client):
    assert client.get("/incidents").json() == []


# --- Topology ----------------------------------------------------------------

def test_bad_topology_breaks_incidents_but_not_webhook(tmp_path):
    bad = tmp_path / "topology.yml"
    bad.write_text(
        "hosts: {h: {}}\nservices: {a: {host: h, depends_on: [missing]}}\n", encoding="utf-8"
    )
    with pytest.raises(TopologyError):
        load_topology(bad)
    with TestClient(create_app(str(tmp_path / "lab.db"), str(bad))) as c:
        assert c.post(WEBHOOK_PATH, json=webhook("firing", *down("demo-app"), start=0)).is_success
        assert c.get("/incidents").status_code == 503


def test_prometheus_labels_match_topology():
    """Nhãn lệch topology thì cảnh báo rơi vào unmapped, nên chặn ngay ở CI."""
    config = DEFAULT_TOPOLOGY_PATH.parent / "prometheus" / "prometheus.yml"
    jobs = yaml.safe_load(config.read_text(encoding="utf-8"))["scrape_configs"]
    targets = [s["labels"] for job in jobs for s in job["static_configs"]]
    assert targets
    for labels in targets:
        service = TOPOLOGY.services[labels["service"]]
        assert labels["host"] in (service.get("hosts") or [service["host"]]), labels
        host = TOPOLOGY.hosts[labels["host"]]
        assert (labels["zone"], labels["rack"]) == (host["zone"], host["rack"]), labels
        assert labels["tier"] == service["tier"], labels
