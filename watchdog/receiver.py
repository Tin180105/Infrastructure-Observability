"""T57: watchdog chạy trên VM2, ngoài stack giám sát chính (VM1).

Alertmanager gửi cảnh báo Watchdog (luôn firing) tới đây mỗi phút.
Quá WATCHDOG_TIMEOUT giây không nhận được thì coi như stack hỏng và ghi STACK_DOWN.
Chỉ dùng thư viện chuẩn. Kênh báo là log của container: docker logs n47-watchdog.
"""
import json
import os
import threading
import time
from datetime import UTC, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Watchdog:
    def __init__(self, timeout, now):
        self.timeout = timeout
        self.last_seen = now   # tính từ lúc khởi động, nên chưa từng nhận cũng sẽ báo
        self.state = "waiting"  # waiting | up | down
        self.events = []
        self.lock = threading.Lock()

    def emit(self, now, event, detail):
        stamp = datetime.fromtimestamp(now, UTC).isoformat(timespec="milliseconds")
        item = {"time": stamp.replace("+00:00", "Z"), "event": event, "detail": detail}
        self.events = (self.events + [item])[-50:]
        print(json.dumps(item, ensure_ascii=False), flush=True)

    def set_state(self, now, state, detail):
        if state != self.state:
            self.state = state
            self.emit(now, "STACK_UP" if state == "up" else "STACK_DOWN", detail)

    def receive(self, payload, now):
        with self.lock:
            for alert in payload["alerts"]:
                name, status = alert["labels"]["alertname"], alert["status"]
                if name != "Watchdog":
                    where = alert["labels"].get("service", "-")
                    self.emit(now, "ALERT", f"{name} {status} ({where})")
                elif status == "firing":
                    self.last_seen = now
                    self.set_state(now, "up", "nhận được Watchdog")
                else:
                    # Alertmanager còn sống nhưng Prometheus thôi gửi Watchdog.
                    self.set_state(now, "down", "Prometheus ngừng gửi Watchdog")

    def check(self, now):
        with self.lock:
            silent = now - self.last_seen
            if silent > self.timeout:
                self.set_state(now, "down", f"không nhận Watchdog trong {silent:.0f} giây")

    def status(self, now):
        with self.lock:
            return {"state": self.state, "seconds_since_last": round(now - self.last_seen, 1),
                    "timeout": self.timeout, "events": self.events}


def make_handler(dog):
    class Handler(BaseHTTPRequestHandler):
        def reply(self, code, body):
            data = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == "/status":
                self.reply(200, dog.status(time.time()))
            else:
                self.reply(404, {"detail": "not found"})

        def do_POST(self):
            if self.path != "/webhook":
                return self.reply(404, {"detail": "not found"})
            try:
                size = int(self.headers.get("Content-Length", 0))
                dog.receive(json.loads(self.rfile.read(size)), time.time())
            except (ValueError, KeyError, TypeError, AttributeError):
                return self.reply(400, {"detail": "payload sai"})
            self.reply(200, {"ok": True})

        def log_message(self, *args):
            pass   # không ghi từng request, log chỉ còn sự kiện

    return Handler


def main():
    dog = Watchdog(float(os.getenv("WATCHDOG_TIMEOUT", "150")), time.time())
    server = ThreadingHTTPServer(("0.0.0.0", 9099), make_handler(dog))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    dog.emit(time.time(), "START", f"timeout {dog.timeout:.0f} giây")
    while True:
        time.sleep(5)
        dog.check(time.time())


if __name__ == "__main__":
    main()
