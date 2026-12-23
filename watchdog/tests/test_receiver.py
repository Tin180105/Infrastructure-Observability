"""T57: logic của watchdog, dùng giờ giả nên không phải chờ."""
import json
import threading
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

import pytest
from receiver import Watchdog, make_handler


def payload(name="Watchdog", status="firing", **labels):
    return {"alerts": [{"status": status, "labels": {"alertname": name, **labels}}]}


def names(dog):
    return [e["event"] for e in dog.events]


def test_silence_reports_down_once_then_up_again():
    dog = Watchdog(timeout=150, now=0)
    dog.receive(payload(), now=10)
    dog.check(now=160)                      
    assert dog.state == "up"
    dog.check(now=161)
    dog.check(now=166)                       # không báo lặp
    assert names(dog) == ["STACK_UP", "STACK_DOWN"]
    dog.receive(payload(), now=200)
    assert names(dog) == ["STACK_UP", "STACK_DOWN", "STACK_UP"]


def test_never_received_is_also_down():
    dog = Watchdog(timeout=150, now=0)
    dog.check(now=151)
    assert dog.state == "down"


def test_resolved_watchdog_is_down_immediately():
    dog = Watchdog(timeout=150, now=0)
    dog.receive(payload(), now=10)
    dog.receive(payload(status="resolved"), now=20)
    assert dog.state == "down"


def test_other_alert_is_logged_but_is_not_a_heartbeat():
    dog = Watchdog(timeout=150, now=0)
    dog.receive(payload(), now=10)
    dog.receive(payload("ExporterDown", service="grafana"), now=100)
    assert dog.events[-1]["detail"] == "ExporterDown firing (grafana)"
    dog.check(now=161)
    assert dog.state == "down"


def test_http_webhook_and_status():
    dog = Watchdog(timeout=150, now=0)
    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(dog))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}"
    try:
        urllib.request.urlopen(url + "/webhook", json.dumps(payload()).encode())
        with urllib.request.urlopen(url + "/status") as response:
            assert json.load(response)["state"] == "up"
        with pytest.raises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(url + "/webhook", b"khong phai json")
        assert error.value.code == 400
    finally:
        server.shutdown()