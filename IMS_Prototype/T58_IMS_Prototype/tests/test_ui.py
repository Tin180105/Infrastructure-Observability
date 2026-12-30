import json
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import pandas as pd

import ui


class DashboardTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), ui.DashboardHandler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def get_json(self, path):
        with urlopen(f"http://127.0.0.1:{self.port}{path}", timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))

    def post_json(self, path, body):
        req = Request(
            f"http://127.0.0.1:{self.port}{path}",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urlopen(req, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))

    def test_index_serves_html(self):
        with urlopen(f"http://127.0.0.1:{self.port}/", timeout=5) as resp:
            html = resp.read().decode("utf-8")
            self.assertEqual(resp.status, 200)
            self.assertIn("IMS T58", html)

    def test_state_and_demo_results(self):
        status, state = self.get_json("/api/state")
        self.assertEqual(status, 200)
        self.assertTrue(state["ok"])
        self.assertIn("results/demo", state["result_dirs"])

        status, ov = self.get_json("/api/results?dir=results/demo")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(len(ov["series"]), 1)
        sid = ov["series"][0]["series_id"]

        status, series = self.get_json(f"/api/series?dir=results/demo&series_id={sid}")
        self.assertEqual(status, 200)
        self.assertEqual(len(series["timestamps"]), len(series["values"]))
        self.assertIn("M2_ZSCORE", series["methods"])
        self.assertIn("M3_MAD", series["methods"])

    def test_path_traversal_rejected(self):
        with self.assertRaises(HTTPError) as ctx:
            self.get_json("/api/results?dir=../../Windows")
        self.assertEqual(ctx.exception.code, 400)

    def test_analyze_uploaded_unlabeled_csv(self):
        grid = pd.date_range("2026-12-24", periods=30, freq="30s", tz="UTC")
        df = pd.DataFrame({
            "dataset_id": "LAB_TEST",
            "series_id": "cpu_usage/lab-vm",
            "timestamp_utc": grid.astype(str),
            "host": "lab-vm",
            "metric": "cpu_usage",
            "value": [25.0] * 25 + [80.0] + [25.0] * 4,
            "unit": "%",
            "quality": ["OK"] * 30,
        })
        with tempfile.TemporaryDirectory(dir=ui.ROOT / "data") as tmp_data, \
             tempfile.TemporaryDirectory(dir=ui.ROOT / "results") as tmp_res:
            csv_path = Path(tmp_data) / "lab_sample.csv"
            df.to_csv(csv_path, index=False)
            rel_csv = csv_path.relative_to(ui.ROOT).as_posix()
            rel_out = Path(tmp_res).relative_to(ui.ROOT).as_posix()
            status, res = self.post_json("/api/analyze", {
                "metrics_path": rel_csv,
                "out_dir": rel_out,
                "make_charts": False,
                "config": {"window": 5},
            })
            self.assertEqual(status, 200)
            self.assertTrue(res["ok"])

            status, ov = self.get_json(f"/api/results?dir={rel_out}")
            self.assertEqual(status, 200)
            self.assertEqual(ov["summary"][0]["label_status"], "UNLABELED")


if __name__ == "__main__":
    unittest.main()
