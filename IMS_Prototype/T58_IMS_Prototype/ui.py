"""Local web dashboard for observing IMS T58 Demo and Lab anomaly detection."""
from __future__ import annotations

import argparse
import copy
import json
import math
import mimetypes
import threading
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import numpy as np
import pandas as pd

import prototype as p

ROOT = Path(__file__).resolve().parent
DASHBOARD_HTML = ROOT / "dashboard.html"
RUN_LOCK = threading.Lock()


def clean_scalar(value):
    """Convert NaN/NA/numpy scalars into JSON-safe Python primitives."""
    if value is None:
        return None
    if isinstance(value, (bool, np.bool_)):
        return bool(value)
    if isinstance(value, (int, np.integer)):
        return int(value)
    if isinstance(value, (float, np.floating)):
        v = float(value)
        return v if math.isfinite(v) else None
    if pd.isna(value):
        return None
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    return str(value) if not isinstance(value, str) else value


def clean_records(df: pd.DataFrame) -> list[dict]:
    records = []
    for row in df.to_dict(orient="records"):
        records.append({k: clean_scalar(v) for k, v in row.items()})
    return records


def safe_resolve(rel_path: str | Path, must_exist: bool = False) -> Path:
    """Resolve a path inside ROOT, rejecting path traversal outside workspace."""
    candidate = Path(rel_path)
    resolved = candidate.resolve() if candidate.is_absolute() else (ROOT / candidate).resolve()
    root_resolved = ROOT.resolve()
    if not (resolved == root_resolved or resolved.is_relative_to(root_resolved)):
        raise ValueError(f"Path must stay inside project folder: {rel_path}")
    if must_exist and not resolved.exists():
        raise FileNotFoundError(f"Path does not exist: {rel_path}")
    return resolved


def validate_cfg(cfg: dict) -> dict:
    for key in ("step_seconds", "max_age_seconds", "window"):
        if not isinstance(cfg.get(key), int) or cfg[key] <= 0:
            raise ValueError(f"{key} must be a positive integer")
    if not (0 < float(cfg["min_valid_fraction"]) <= 1):
        raise ValueError("min_valid_fraction must be in (0, 1]")
    if not (
        0 < float(cfg["train_fraction"]) < 1
        and 0 < float(cfg["validation_fraction"]) < 1
        and float(cfg["train_fraction"]) + float(cfg["validation_fraction"]) < 1
    ):
        raise ValueError("train_fraction + validation_fraction must be < 1 and > 0")
    for key in ("z_threshold", "mad_threshold"):
        if float(cfg[key]) <= 0:
            raise ValueError(f"{key} must be positive")
    if cfg["window"] < 2:
        raise ValueError("window must be >= 2")
    return cfg


def merge_cfg(overrides: dict | None) -> dict:
    cfg = copy.deepcopy(p.load_config())
    if not overrides:
        return cfg
    int_keys = ("window", "step_seconds", "max_age_seconds")
    float_keys = ("min_valid_fraction", "z_threshold", "mad_threshold", "train_fraction", "validation_fraction")
    for k in int_keys:
        if k in overrides and overrides[k] is not None and overrides[k] != "":
            cfg[k] = int(overrides[k])
    for k in float_keys:
        if k in overrides and overrides[k] is not None and overrides[k] != "":
            cfg[k] = float(overrides[k])
    return validate_cfg(cfg)


def list_result_dirs() -> list[str]:
    results_root = ROOT / "results"
    if not results_root.exists():
        return []
    dirs = []
    for child in sorted(results_root.iterdir()):
        if child.is_dir() and (child / "predictions.csv").exists():
            dirs.append(child.relative_to(ROOT).as_posix())
    return dirs


def list_data_files() -> dict[str, list[str]]:
    data_root = ROOT / "data"
    metrics_files, event_files = [], []
    if data_root.exists():
        for csv_path in sorted(data_root.rglob("*.csv")):
            rel = csv_path.relative_to(ROOT).as_posix()
            name = csv_path.name.lower()
            if "event" in name:
                event_files.append(rel)
            else:
                metrics_files.append(rel)
    return {"metrics": metrics_files, "events": event_files}


def load_results_overview(result_dir: str) -> dict:
    target = safe_resolve(result_dir, must_exist=True)
    pred_path = target / "predictions.csv"
    if not pred_path.exists():
        raise FileNotFoundError(f"Missing predictions.csv in {result_dir}")

    manifest = {}
    if (target / "run_manifest.json").exists():
        manifest = json.loads((target / "run_manifest.json").read_text(encoding="utf-8"))

    config_used = {}
    if (target / "config_used.json").exists():
        config_used = json.loads((target / "config_used.json").read_text(encoding="utf-8"))

    summary_rows = []
    if (target / "summary.csv").exists():
        summary_df = pd.read_csv(target / "summary.csv")
        summary_rows = clean_records(summary_df)

    events_rows = []
    if (target / "anomaly_events.csv").exists():
        events_df = pd.read_csv(target / "anomaly_events.csv")
        events_rows = clean_records(events_df)

    # Read minimal columns from predictions.csv to list available series_ids and metadata
    meta_df = pd.read_csv(pred_path, usecols=["series_id", "metric", "host", "unit"])
    series_list = []
    for sid, g in meta_df.groupby("series_id", sort=True):
        series_list.append({
            "series_id": str(sid),
            "metric": str(g["metric"].iloc[0]),
            "host": str(g["host"].iloc[0]),
            "unit": str(g["unit"].iloc[0]),
        })

    charts = sorted(f.name for f in target.glob("*.png"))
    return {
        "dir": target.relative_to(ROOT).as_posix(),
        "manifest": manifest,
        "config_used": config_used,
        "series": series_list,
        "summary": summary_rows,
        "anomaly_events": events_rows,
        "charts": charts,
    }


def load_series_data(result_dir: str, series_id: str) -> dict:
    target = safe_resolve(result_dir, must_exist=True)
    pred_path = target / "predictions.csv"
    df = pd.read_csv(pred_path)
    sub = df[df["series_id"].astype(str) == str(series_id)].copy()
    if sub.empty:
        raise ValueError(f"Series not found: {series_id}")

    sub["timestamp_dt"] = pd.to_datetime(sub["timestamp_utc"], utc=True)
    sub = sub.sort_values(["timestamp_dt", "method"]).reset_index(drop=True)

    # Build shared time axis from unique timestamps
    base = sub.drop_duplicates(subset=["timestamp_utc"]).sort_values("timestamp_dt").reset_index(drop=True)
    timestamps = base["timestamp_utc"].astype(str).tolist()
    ts_index = {t: i for i, t in enumerate(timestamps)}
    n = len(timestamps)

    methods_payload = {}
    for method, g in sub.groupby("method", sort=True):
        baseline = [None] * n
        score = [None] * n
        lower_band = [None] * n
        upper_band = [None] * n
        predicted_label = [None] * n
        status = [None] * n
        threshold = clean_scalar(g["score_threshold"].dropna().iloc[0]) if g["score_threshold"].notna().any() else None
        for row in g.itertuples(index=False):
            idx = ts_index[str(row.timestamp_utc)]
            baseline[idx] = clean_scalar(row.baseline)
            score[idx] = clean_scalar(row.score)
            lower_band[idx] = clean_scalar(row.lower_band)
            upper_band[idx] = clean_scalar(row.upper_band)
            predicted_label[idx] = clean_scalar(row.predicted_label)
            status[idx] = clean_scalar(row.status)
        methods_payload[str(method)] = {
            "score_threshold": threshold,
            "baseline": baseline,
            "score": score,
            "lower_band": lower_band,
            "upper_band": upper_band,
            "predicted_label": predicted_label,
            "status": status,
        }

    return {
        "series_id": str(series_id),
        "dataset_id": clean_scalar(base["dataset_id"].iloc[0]),
        "host": clean_scalar(base["host"].iloc[0]),
        "metric": clean_scalar(base["metric"].iloc[0]),
        "unit": clean_scalar(base["unit"].iloc[0]),
        "timestamps": timestamps,
        "values": [clean_scalar(v) for v in base["value"].tolist()],
        "quality": [clean_scalar(v) for v in base["quality"].tolist()],
        "split": [clean_scalar(v) for v in base["split"].tolist()],
        "ground_truth": [clean_scalar(v) for v in base["ground_truth"].tolist()],
        "methods": methods_payload,
    }


def save_uploaded_csv(filename: str, content: str, folder: str = "data/lab/uploads") -> Path:
    if not content or not content.strip():
        raise ValueError(f"Uploaded file {filename} is empty")
    safe_name = Path(filename).name
    if not safe_name.lower().endswith(".csv"):
        raise ValueError("Only .csv files are accepted")
    dest_dir = safe_resolve(folder)
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = (dest_dir / safe_name).resolve()
    if not dest.is_relative_to(dest_dir.resolve()):
        raise ValueError("Invalid upload filename")
    dest.write_text(content, encoding="utf-8")
    return dest


def json_bytes(payload: dict) -> bytes:
    return json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")


class DashboardHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args) -> None:
        # Keep console output clean unless debugging
        pass

    def send_json(self, status: int, payload: dict) -> None:
        body = json_bytes(payload)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path: Path) -> None:
        data = path.read_bytes()
        mime, _ = mimetypes.guess_type(path.name)
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        if length > 50 * 1024 * 1024:
            raise ValueError("Request body too large (max 50 MB)")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        try:
            if parsed.path == "/":
                self.send_file(DASHBOARD_HTML)
            elif parsed.path == "/api/state":
                self.send_json(HTTPStatus.OK, {
                    "ok": True,
                    "default_config": p.load_config(),
                    "result_dirs": list_result_dirs(),
                    "data_files": list_data_files(),
                })
            elif parsed.path == "/api/results":
                rel_dir = qs.get("dir", ["results/demo"])[0]
                overview = load_results_overview(rel_dir)
                self.send_json(HTTPStatus.OK, {"ok": True, **overview})
            elif parsed.path == "/api/series":
                rel_dir = qs.get("dir", ["results/demo"])[0]
                series_id = qs.get("series_id", [""])[0]
                if not series_id:
                    raise ValueError("Missing series_id")
                data = load_series_data(rel_dir, series_id)
                self.send_json(HTTPStatus.OK, {"ok": True, **data})
            elif parsed.path == "/api/image":
                rel_dir = qs.get("dir", ["results/demo"])[0]
                name = qs.get("name", [""])[0]
                target = safe_resolve(Path(rel_dir) / Path(name).name, must_exist=True)
                if target.suffix.lower() != ".png":
                    raise ValueError("Only PNG images are served")
                self.send_file(target)
            else:
                self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
        except FileNotFoundError as exc:
            self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": str(exc)})
        except Exception as exc:
            self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"{type(exc).__name__}: {exc}"})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        try:
            body = self.read_json_body()
            if parsed.path == "/api/run-demo":
                with RUN_LOCK:
                    cfg = merge_cfg(body.get("config"))
                    out_dir = safe_resolve(body.get("out_dir") or "results/demo")
                    data_dir = safe_resolve(body.get("data_dir") or "data/demo")
                    make_charts = bool(body.get("make_charts", True))
                    path = p.demo_data(data_dir, cfg)
                    p.analyze(path / "metrics.csv", out_dir, cfg, path / "events.csv", make_charts=make_charts)
                self.send_json(HTTPStatus.OK, {
                    "ok": True,
                    "dir": out_dir.relative_to(ROOT).as_posix(),
                    "result_dirs": list_result_dirs(),
                    "data_files": list_data_files(),
                })
            elif parsed.path == "/api/collect":
                with RUN_LOCK:
                    cfg = merge_cfg(body.get("config"))
                    url = (body.get("url") or "http://localhost:9090").strip()
                    start = (body.get("start") or "").strip()
                    end = (body.get("end") or "").strip()
                    if not start or not end:
                        raise ValueError("Start and End timestamps (with timezone) are required")
                    out_dir = safe_resolve(body.get("out_dir") or "data/lab")
                    metrics = body.get("metrics") or None
                    collected_dir = p.collect(url, start, end, out_dir, cfg, metrics)
                    manifest = json.loads((collected_dir / "manifest.json").read_text(encoding="utf-8"))
                self.send_json(HTTPStatus.OK, {
                    "ok": True,
                    "out_dir": collected_dir.relative_to(ROOT).as_posix(),
                    "metrics_path": (collected_dir / "metrics.csv").relative_to(ROOT).as_posix(),
                    "manifest": manifest,
                    "data_files": list_data_files(),
                })
            elif parsed.path == "/api/analyze":
                with RUN_LOCK:
                    cfg = merge_cfg(body.get("config"))
                    if body.get("metrics_csv_content"):
                        metrics_path = save_uploaded_csv(
                            body.get("metrics_filename") or "uploaded_metrics.csv",
                            body["metrics_csv_content"],
                        )
                    elif body.get("metrics_path"):
                        metrics_path = safe_resolve(body["metrics_path"], must_exist=True)
                    else:
                        raise ValueError("Provide a metrics CSV path or upload a metrics CSV file")

                    events_path = None
                    if body.get("events_csv_content"):
                        events_path = save_uploaded_csv(
                            body.get("events_filename") or "uploaded_events.csv",
                            body["events_csv_content"],
                        )
                    elif body.get("events_path"):
                        events_path = safe_resolve(body["events_path"], must_exist=True)

                    out_dir = safe_resolve(body.get("out_dir") or "results/lab")
                    train_end = (body.get("train_end") or "").strip() or None
                    validation_end = (body.get("validation_end") or "").strip() or None
                    make_charts = bool(body.get("make_charts", True))
                    p.analyze(
                        metrics_path,
                        out_dir,
                        cfg,
                        events_path=events_path,
                        train_end=train_end,
                        validation_end=validation_end,
                        make_charts=make_charts,
                    )
                self.send_json(HTTPStatus.OK, {
                    "ok": True,
                    "dir": out_dir.relative_to(ROOT).as_posix(),
                    "result_dirs": list_result_dirs(),
                    "data_files": list_data_files(),
                })
            else:
                self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
        except Exception as exc:
            self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"{type(exc).__name__}: {exc}"})


def serve(host: str = "127.0.0.1", port: int = 8501, open_browser: bool = True) -> None:
    server = ThreadingHTTPServer((host, port), DashboardHandler)
    url = f"http://{host}:{server.server_address[1]}"
    print(f"IMS T58 Dashboard running at {url}")
    print("Press Ctrl+C to stop.")
    if open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping dashboard...")
    finally:
        server.server_close()


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8501)
    parser.add_argument("--no-open", action="store_true", help="Do not auto-open browser")
    args = parser.parse_args(argv)
    serve(args.host, args.port, not args.no_open)


if __name__ == "__main__":
    main()
