"""IMS T58 – replay baseline anomaly detection; no alert delivery or incident action."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import sys
from datetime import datetime, timezone
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent
CONFIG = ROOT / "config.json"
METRIC_COLS = ["dataset_id", "series_id", "timestamp_utc", "host", "metric", "value", "unit", "quality"]
EVENT_COLS = ["event_id", "scenario_id", "series_id", "start_utc", "end_utc",
              "anomaly_label", "incident_label", "evidence", "run_id"]
METHODS = ["M1_STATIC", "M2_ZSCORE", "M3_MAD"]


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def write_json(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2, default=str, allow_nan=False) + "\n", encoding="utf-8")


def load_config(path=CONFIG):
    cfg = json.loads(Path(path).read_text(encoding="utf-8"))
    for key in ("step_seconds", "max_age_seconds", "window"):
        if not isinstance(cfg[key], int) or cfg[key] <= 0:
            raise ValueError(f"{key} must be a positive integer")
    if not (0 < cfg["min_valid_fraction"] <= 1):
        raise ValueError("Invalid min_valid_fraction")
    if not (0 < cfg["train_fraction"] < 1 and 0 < cfg["validation_fraction"] < 1
            and cfg["train_fraction"] + cfg["validation_fraction"] < 1):
        raise ValueError("Invalid chronological split fractions")
    for key in ("z_threshold", "mad_threshold"):
        if cfg[key] <= 0:
            raise ValueError(f"{key} must be positive")
    if cfg["window"] < 2 or any(m["epsilon"] <= 0 for m in cfg["metrics"].values()):
        raise ValueError("window >= 2 and epsilon > 0 required")
    return cfg


def utc(value):
    t = pd.Timestamp(value)
    if t.tzinfo is None:
        raise ValueError(f"Timestamp must include timezone: {value}")
    return t.tz_convert("UTC")


def utc_series(series):
    return pd.to_datetime([utc(x) for x in series], utc=True)


def split_times(grid, cfg, train_end=None, validation_end=None):
    if bool(train_end) != bool(validation_end):
        raise ValueError("Provide both --train-end and --validation-end")
    if train_end:
        a, b = utc(train_end), utc(validation_end)
    else:
        n = len(grid)
        a = grid[int(n * cfg["train_fraction"])]
        b = grid[int(n * (cfg["train_fraction"] + cfg["validation_fraction"]))]
    if not grid[0] < a < b <= grid[-1]:
        raise ValueError("Invalid split boundaries; train/validation/test must be nonempty")
    return a, b


def demo_data(out, cfg):
    """Synthetic yes; never identify it as actual lab data."""
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(42)
    step = cfg["step_seconds"]
    grid = pd.date_range("2026-12-24T00:00:00Z", periods=24*60*60//step, freq=f"{step}s")
    n = len(grid)
    phase = np.arange(n) * 2 * np.pi / max(n, 1)
    specs = {
        "cpu_usage": (25, 3.0, 2.0, 48, 69),
        "ram_usage": (40, 2.0, 1.0, 21, 52),
        "disk_available": (68, 1.1, 0.6, -23, -62),
        "network_receive": (240000, 25000, 12000, 410000, 850000),
    }
    rows, events = [], []
    event_rng = [(0.64, 0.006, "VALIDATION_UNDER"), (0.73, 0.008, "VALIDATION_HIGH"),
                 (0.83, 0.007, "TEST_DEVIATION"), (0.89, 0.008, "TEST_HIGH"),
                 (0.96, 0.0015, "TEST_SPIKE")]
    for metric, (level, spread, cycle, delta, extreme) in specs.items():
        if metric not in cfg["metrics"]:
            continue
        meta = cfg["metrics"][metric]
        sid = f"demo-host/{metric}"
        values = level + cycle*np.sin(phase) + rng.normal(0, spread, n)
        quality = np.full(n, "OK", dtype=object)
        for j, (s, duration, scenario) in enumerate(event_rng):
            i, length = int(n*s), max(2, int(n*duration))
            change = extreme if "HIGH" in scenario else delta
            values[i:i+length] += change
            events.append([f"{metric}-{j+1}", scenario, sid, grid[i], grid[i+length-1],
                           1, "", "Synthetic injection; not a lab incident", "demo-seed42"])
        # Data outage disjoint from event windows.
        missing = slice(int(n*.92), int(n*.92)+max(3, 360//step))
        values[missing] = np.nan
        quality[missing] = "NO_DATA"
        values = np.clip(values, meta.get("min", -np.inf), meta.get("max", np.inf))
        rows.append(pd.DataFrame({"dataset_id":"SYNTHETIC_DEMO", "series_id":sid,
          "timestamp_utc":grid, "host":"demo-host", "metric":metric, "value":values,
          "unit":meta["unit"], "quality":quality}))
    pd.concat(rows, ignore_index=True).to_csv(out/"metrics.csv", index=False)
    pd.DataFrame(events, columns=EVENT_COLS).to_csv(out/"events.csv", index=False)
    write_json(out/"manifest.json", {"source_type":"SYNTHETIC_DEMO", "seed":42, "step_seconds":step,
        "start_utc":str(grid[0]), "end_utc":str(grid[-1]), "metrics_sha256":digest(out/"metrics.csv"),
        "events_sha256":digest(out/"events.csv"), "warning":"Synthetic data. Not measured lab evidence."})
    return out


def query_range(base, expr, start, end, step):
    """Prometheus HTTP API; optional token from env, never written into outputs."""
    parsed = urlsplit(base)
    if parsed.scheme not in ("http", "https") or not parsed.netloc or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("Use plain http(s) Prometheus base URL without credentials/query/fragment")
    url = base.rstrip("/") + "/api/v1/query_range?" + urlencode({
        "query": expr, "start":start.isoformat(), "end":end.isoformat(), "step":step})
    headers = {"Accept":"application/json"}
    token = os.getenv("PROMETHEUS_TOKEN")
    if token:
        if parsed.scheme != "https":
            raise ValueError("Bearer token requires HTTPS")
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request(url, headers=headers), timeout=60) as response:
        result = json.load(response)
    if result.get("status") != "success" or result.get("data", {}).get("resultType") != "matrix":
        raise RuntimeError("Prometheus did not return a successful matrix")
    if result.get("warnings"):
        print("Prometheus returned warnings; inspect source configuration.", file=sys.stderr)
    return result["data"]["result"]


def key_for(labels):
    return json.dumps({k:v for k,v in labels.items() if k != "__name__"}, sort_keys=True, separators=(",", ":"))


def matrix_map(matrix):
    out = {}
    for series in matrix:
        key = key_for(series["metric"])
        if key in out:
            raise ValueError("Duplicate Prometheus output label set")
        if "values" not in series:
            raise ValueError("Prometheus series is not a float time series")
        out[key] = {pd.Timestamp(float(t), unit="s", tz="UTC"):float(v) for t,v in series["values"]}
    return out


def collect(base, start, end, out, cfg, metrics=None):
    start, end = utc(start), utc(end)
    step = cfg["step_seconds"]
    grid = pd.date_range(start, end, freq=f"{step}s")
    if end <= start or len(grid) > 40000:
        raise ValueError("Use start < end; maximum 40000 points/series per collection")
    selected = metrics or list(cfg["metrics"])
    if not set(selected).issubset(cfg["metrics"]):
        raise ValueError("Unknown metric")
    rows, absent = [], []
    for metric in selected:
        meta = cfg["metrics"][metric]
        values = matrix_map(query_range(base, meta["query"], start, end, step))
        timestamps = matrix_map(query_range(base, meta["freshness_query"], start, end, step))
        if not values and not timestamps:
            absent.append(metric)
        for key in sorted(set(values) | set(timestamps)):
            labels = json.loads(key)
            host = labels.get("instance", labels.get("host", "unknown"))
            sid = metric + "/" + key
            vmap, tmap = values.get(key, {}), timestamps.get(key, {})
            for t in grid:
                v, raw = vmap.get(t, np.nan), tmap.get(t, np.nan)
                if not np.isfinite(v):
                    quality = "NO_DATA"
                elif not np.isfinite(raw):
                    quality = "UNKNOWN"
                elif not (0 <= t.timestamp()-raw <= cfg["max_age_seconds"]):
                    quality = "STALE"
                elif v < meta.get("min", -np.inf) or v > meta.get("max", np.inf):
                    quality = "INVALID"
                else:
                    quality = "OK"
                rows.append(["PROMETHEUS_LAB",sid,t,host,metric,v if np.isfinite(v) else np.nan,meta["unit"],quality])
    if not rows:
        raise ValueError("No series returned. Check exporters, selectors and range; no Lab file created.")
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(rows, columns=METRIC_COLS).to_csv(out/"metrics.csv", index=False)
    pd.DataFrame(columns=EVENT_COLS).to_csv(out/"events_template.csv", index=False)
    write_json(out/"manifest.json", {"source_type":"PROMETHEUS_LAB", "start_utc":str(grid[0]),
      "end_utc":str(grid[-1]), "step_seconds":step, "max_age_seconds":cfg["max_age_seconds"],
      "absent_metrics":absent,"queries":{m:{k:cfg["metrics"][m][k] for k in ("query","freshness_query")} for m in selected},
      "metrics_sha256":digest(out/"metrics.csv"), "collected_utc":datetime.now(timezone.utc).isoformat(),
      "note":"Source not a ground-truth label. Verify scrape cadence and raw input freshness; review missing series."})
    print(f"Collected {len(rows)} rows. Entirely absent metrics: {absent or 'none'}")
    return out


def prepare_metrics(path, cfg):
    df = pd.read_csv(path)
    missing = set(METRIC_COLS)-set(df.columns)
    if missing or df.empty:
        raise ValueError(f"Input empty or missing fields: {sorted(missing)}")
    if df[["dataset_id","series_id","host","metric","unit","quality"]].isna().any().any():
        raise ValueError("Missing required series metadata")
    if df["dataset_id"].nunique() != 1:
        raise ValueError("Analyze one dataset at a time")
    df["timestamp_utc"] = utc_series(df["timestamp_utc"])
    if df.duplicated(["series_id","timestamp_utc"]).any():
        raise ValueError("Duplicate series_id/timestamp; resolve explicitly before analysis")
    step = cfg["step_seconds"]
    start, end = df.timestamp_utc.min(), df.timestamp_utc.max()
    grid = pd.date_range(start, end, freq=f"{step}s")
    if len(grid) < 5 or len(grid) > 40000 or not df.timestamp_utc.isin(grid).all():
        raise ValueError("Use a regular timestamp grid matching step_seconds (max 40000 points)")
    prepared=[]
    for sid, g in df.groupby("series_id", sort=True):
        g = g.set_index("timestamp_utc").sort_index()
        for k in ("dataset_id","host","metric","unit"):
            if g[k].nunique() != 1:
                raise ValueError(f"Series metadata changed: {sid}/{k}")
        metric = g.metric.iloc[0]
        if metric not in cfg["metrics"] or g.unit.iloc[0] != cfg["metrics"][metric]["unit"]:
            raise ValueError(f"Unknown metric or unit mismatch: {sid}")
        meta = cfg["metrics"][metric]
        g = g.reindex(grid)
        for k in ("dataset_id","host","metric","unit"):
            g[k] = g[k].dropna().iloc[0]
        g["series_id"] = sid
        g["quality"] = g["quality"].fillna("NO_DATA").astype(str).str.strip().str.upper()
        allowed={"OK","NO_DATA","STALE","UNKNOWN","INVALID","QUERY_ERROR"}
        if not g["quality"].isin(allowed).all():
            raise ValueError(f"Unrecognized quality value in {sid}")
        v = pd.to_numeric(g["value"], errors="coerce")
        valid = np.isfinite(v) & v.ge(meta.get("min", -np.inf)) & v.le(meta.get("max", np.inf))
        g.loc[g.quality.eq("OK") & ~valid,"quality"] = "INVALID"
        g["value"] = v.mask(~np.isfinite(v))
        g.index.name = "timestamp_utc"
        prepared.append(g.reset_index())
    return pd.concat(prepared, ignore_index=True), grid


def detector(g, cfg, initial_ok=True):
    """Current sample never enters its own rolling baseline."""
    meta = cfg["metrics"][g.metric.iloc[0]]
    x = g.value.where(g.quality.eq("OK"))
    W = cfg["window"]
    needed = math.ceil(W*cfg["min_valid_fraction"])
    past=x.shift(1)
    rolling=past.rolling(W, min_periods=needed)
    mean, std = rolling.mean(), rolling.std(ddof=0)
    median = rolling.median()
    def mad(a):
        m=np.nanmedian(a)
        return np.nanmedian(np.abs(a-m))
    scale_mad = rolling.apply(mad, raw=True)*1.4826
    outputs=[]
    for name, baseline, scale, threshold in [
        ("M2_ZSCORE",mean,std,cfg["z_threshold"]),
        ("M3_MAD",median,scale_mad,cfg["mad_threshold"])]:
        base = baseline.copy()
        scale = scale.clip(lower=meta["epsilon"])
        # Require full chronological window even when >=80% has arrived.
        eligible = g.quality.eq("OK") & x.notna() & base.notna() & scale.notna() & (np.arange(len(g))>=W) & initial_ok
        score = (x-base).abs()/scale
        status=np.where(~g.quality.eq("OK"),g.quality,np.where(eligible,"OK","INSUFFICIENT_DATA"))
        outputs.append(pd.DataFrame({"method":name,"baseline":base.where(eligible),"score":score.where(eligible),
            "score_threshold":threshold,"lower_band":(base-threshold*scale).where(eligible),
            "upper_band":(base+threshold*scale).where(eligible),"predicted_label":(score>=threshold).where(eligible).astype("Int64"),
            "status":status}))
    if "static_lower" in meta or "static_upper" in meta:
        upper, lower = meta.get("static_upper",np.inf), meta.get("static_lower",-np.inf)
        flags = x.ge(upper)|x.le(lower)
        eligible=x.notna() & g.quality.eq("OK")
        # Static score is the observation, and cutoff is in the metric's unit.
        cutoff=upper if np.isfinite(upper) else lower
        outputs.append(pd.DataFrame({"method":"M1_STATIC","baseline":cutoff,"score":x.where(eligible),
            "score_threshold":cutoff,"lower_band":lower if np.isfinite(lower) else np.nan,
            "upper_band":upper if np.isfinite(upper) else np.nan,
            "predicted_label":flags.where(eligible).astype("Int64"),
            "status":np.where(eligible,"OK",g.quality)}))
    return pd.concat([pd.concat([g.reset_index(drop=True),o],axis=1) for o in outputs],ignore_index=True)


def load_events(path, prepared, a, b):
    if path is None:
        return None
    e=pd.read_csv(path)
    if not set(EVENT_COLS).issubset(e.columns) or e.empty:
        raise ValueError("Events file must contain labeled windows; omit --events for unlabeled runs")
    e["start_utc"],e["end_utc"] = utc_series(e.start_utc),utc_series(e.end_utc)
    if not e.anomaly_label.isin([0,1]).all() or (e.end_utc<e.start_utc).any() or e.event_id.duplicated().any():
        raise ValueError("Invalid event ID, label or time range")
    if not set(e.series_id).issubset(prepared.series_id):
        raise ValueError("Events contain unknown series_id")
    if e.evidence.fillna("").str.strip().eq("").any():
        raise ValueError("Every labeled event needs evidence")
    for sid,g in e.groupby("series_id"):
        positives=g[g.anomaly_label.eq(1)].sort_values("start_utc")
        if (positives.start_utc <= positives.end_utc.shift()).any():
            raise ValueError(f"Overlapping positive events for {sid}; consolidate first")
        if (positives.start_utc<a).any():
            raise ValueError("Positive event starts before train_end; curate normal train data")
        if ((positives.start_utc<b)&(positives.end_utc>=b)).any():
            raise ValueError("Positive event crosses validation/test split; adjust boundaries before testing")
        lo,hi=prepared.timestamp_utc.agg(["min","max"])
        if (g.start_utc<lo).any() or (g.end_utc>hi).any():
            raise ValueError("Event lies outside data range")
    return e


def truth_for(g, events):
    if events is None:
        return pd.Series(pd.NA,index=g.index,dtype="Int64")
    y=pd.Series(0,index=g.index,dtype="Int64")
    for row in events[events.series_id.eq(g.series_id.iloc[0]) & events.anomaly_label.eq(1)].itertuples():
        y.loc[g.timestamp_utc.between(row.start_utc,row.end_utc)] = 1
    return y


def ratio(a,b):
    return a/b if b else None


def predicted_events(times, mask, step):
    runs=[]
    for t,flag in zip(times,mask):
        if flag:
            if runs and t-runs[-1][-1]==pd.Timedelta(seconds=step):
                runs[-1].append(t)
            else:
                runs.append([t])
    return runs


def evaluate(pred, events, cfg):
    out=[]
    step=cfg["step_seconds"]
    for sid,g in pred[pred.split.eq("test")].groupby("series_id"):
        wide=g.pivot(index="timestamp_utc",columns="method",values="predicted_label")
        common=wide.notna().all(axis=1)
        positive_events = None if events is None else events[(events.series_id==sid)&(events.anomaly_label==1)&(events.start_utc>=g.timestamp_utc.min())]
        for method,h in g.groupby("method"):
            h=h.sort_values("timestamp_utc")
            own=h.predicted_label.notna()
            elig=h.timestamp_utc.map(common).astype(bool)
            r={"series_id":sid,"metric":h.metric.iloc[0],"method":method,"test_points":len(h),
               "eligible_points":int(elig.sum()),"coverage":ratio(int(own.sum()),len(h)),
               "common_coverage":ratio(int(elig.sum()),len(h)),
               "detected_points":int(h.predicted_label.eq(1).sum()),
               "label_status":"UNLABELED" if events is None else "LABELED"}
            if events is not None:
                y=h.ground_truth[elig].astype(int); p=h.predicted_label[elig].astype(int)
                tp=int(((y==1)&(p==1)).sum()); fp=int(((y==0)&(p==1)).sum())
                fn=int(((y==1)&(p==0)).sum()); tn=int(((y==0)&(p==0)).sum())
                r.update(tp=tp,fp=fp,fn=fn,tn=tn,precision=ratio(tp,tp+fp),recall=ratio(tp,tp+fn),
                         f1=ratio(2*tp,2*tp+fp+fn),fpr=ratio(fp,fp+tn))
                true,excluded=[],[]
                for ev in positive_events.itertuples():
                    in_event=h.timestamp_utc.between(ev.start_utc,ev.end_utc)
                    coverage=ratio(int((in_event&elig).sum()),int(in_event.sum()))
                    (true if coverage is not None and coverage>=cfg["min_valid_fraction"] else excluded).append(ev)
                runs=predicted_events(h.timestamp_utc, (elig&h.predicted_label.eq(1).fillna(False)).tolist(), step)
                matched=set(); delays=[]; false=0; excluded_runs=0
                for run in runs:
                    overlap=[(i,ev) for i,ev in enumerate(true) if i not in matched and any(ev.start_utc<=t<=ev.end_utc for t in run)]
                    if overlap:
                        i,ev=overlap[0]; matched.add(i)
                        delays.append((next(t for t in run if ev.start_utc<=t<=ev.end_utc)-ev.start_utc).total_seconds())
                    elif any(any(ev.start_utc<=t<=ev.end_utc for t in run) for ev in excluded):
                        excluded_runs+=1
                    else:
                        false+=1
                days=int(elig.sum())*step/86400
                r.update(true_events=len(true)+len(excluded),eligible_events=len(true),tp_event=len(matched),
                    fn_event=len(true)-len(matched),fp_event=false,excluded_pred_events=excluded_runs,
                    event_recall=ratio(len(matched),len(true)),delay_p50_s=float(np.median(delays)) if delays else None,
                    delay_p95_s=float(np.percentile(delays,95)) if delays else None,
                    eligible_series_days=days,false_alerts_per_day=ratio(false,days))
            out.append(r)
    return pd.DataFrame(out)


def charts(pred, out, source, step):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import matplotlib.dates as mdates
    plt.rcParams.update({"font.size":10,"axes.spines.top":False,"axes.spines.right":False,
                         "axes.edgecolor":"#cbd5e1","axes.grid":True,"grid.alpha":.18})
    for i,(sid,g) in enumerate(pred[pred.split.eq("test")].groupby("series_id",sort=True)):
        p=g[g.method=="M2_ZSCORE"].sort_values("timestamp_utc")
        if p.empty: continue
        fig,ax=plt.subplots(3,1,figsize=(13,8),sharex=True,gridspec_kw={"height_ratios":[2,1,1]})
        fig.patch.set_facecolor("#ffffff")
        ax[0].plot(p.timestamp_utc,p.value.where(p.quality.eq("OK")),c="#183e70",lw=1,label="Observed (valid)")
        ax[0].plot(p.timestamp_utc,p.baseline,c="#008e84",lw=1.3,label="Rolling mean")
        lo=p.lower_band.clip(lower=0) if p.unit.iloc[0]=="%" else p.lower_band
        hi=p.upper_band.clip(upper=100) if p.unit.iloc[0]=="%" else p.upper_band
        ax[0].fill_between(p.timestamp_utc,lo,hi,color="#14b8a6",alpha=.16,label="Z-score band (display)")
        robust=g[g.method=="M3_MAD"].sort_values("timestamp_utc")
        ax[0].plot(robust.timestamp_utc,robust.baseline,c="#7c3aed",lw=1,ls="--",alpha=.75,label="Rolling median")
        if p.unit.iloc[0]=="%": ax[0].set_ylim(0,105)
        for meth,color,k in [("M2_ZSCORE","#c2410c",1),("M3_MAD","#7c3aed",2)]:
            h=g[g.method==meth].sort_values("timestamp_utc")
            flagged=h.predicted_label.eq(1).fillna(False)
            ax[0].scatter(h.timestamp_utc[flagged],h.value[flagged],s=13,facecolors="none",edgecolors=color,label=meth)
            ax[k].plot(h.timestamp_utc,h.score,c=color,lw=1)
            ax[k].axhline(h.score_threshold.iloc[0],color="#64748b",ls="--",lw=1,label="Threshold")
            ax[k].set_ylabel(meth.replace("M2_","").replace("M3_","")+" score")
            ax[k].legend(loc="upper right")
        static=g[g.method=="M1_STATIC"]
        if not static.empty:
            ax[0].axhline(static.score_threshold.iloc[0],color="#64748b",ls=":",label="Static cutoff")
        # Shade contiguous data-invalid windows and labeled anomalies.
        for flag,color,alpha in [(~p.quality.eq("OK"),"#94a3b8",.25),(p.ground_truth.eq(1).fillna(False),"#fb923c",.13)]:
            for run in predicted_events(p.timestamp_utc,flag.tolist(),step):
                for a in ax: a.axvspan(run[0],run[-1]+pd.Timedelta(seconds=step),color=color,alpha=alpha,lw=0)
        ax[0].set_ylabel(p.unit.iloc[0]); ax[0].legend(loc="upper left",ncol=3,fontsize=8)
        ax[-1].xaxis.set_major_formatter(mdates.DateFormatter("%m-%d %H:%M",tz=timezone.utc))
        ax[-1].set_xlabel("UTC   |   orange shading = labeled anomaly; gray = missing/invalid sample")
        short = str(sid)[:110]
        fig.suptitle(f"IMS T58 | {p.metric.iloc[0]} • {source}",fontsize=16,fontweight="bold",x=.07,ha="left")
        fig.text(.07,.92,short+"  |  held-out test",fontsize=10,color="#475569")
        fig.tight_layout(rect=(0,.015,1,.90))
        fig.savefig(out/f"{i+1:02d}_{p.metric.iloc[0]}.png",dpi=145,bbox_inches="tight")
        plt.close(fig)


def analyze(metrics, out, cfg, events_path=None, train_end=None, validation_end=None, make_charts=True):
    out=Path(out); out.mkdir(parents=True,exist_ok=True)
    prepared,grid=prepare_metrics(metrics,cfg)
    a,b=split_times(grid,cfg,train_end,validation_end)
    events=load_events(events_path,prepared,a,b)
    source=prepared.dataset_id.iloc[0]
    run_id=datetime.now(timezone.utc).strftime("T58-%Y%m%dT%H%M%S%fZ")
    preds=[]; baseline_meta=[]
    for sid,g in prepared.groupby("series_id",sort=True):
        g=g.sort_values("timestamp_utc").reset_index(drop=True)
        g["split"]=np.select([g.timestamp_utc<a,g.timestamp_utc<b],["train","validation"],default="test")
        g["ground_truth"]=truth_for(g,events)
        n_train=int((g.split.eq("train")&g.quality.eq("OK")).sum())
        initial_ok=n_train>=math.ceil(cfg["window"]*cfg["min_valid_fraction"]) and int(g.split.eq("train").sum())>=cfg["window"]
        baseline_meta.append({"series_id":sid,"train_valid_points":n_train,"initial_history_eligible":bool(initial_ok)})
        p=detector(g,cfg,initial_ok)
        preds.append(p)
    pred=pd.concat(preds,ignore_index=True)
    pred["run_id"]=run_id
    pred["observed"]=pred["value"]
    pred.to_csv(out/"predictions.csv",index=False)
    summary=evaluate(pred,events,cfg)
    summary.to_csv(out/"summary.csv",index=False)
    pred[pred.predicted_label.eq(1).fillna(False)&pred.split.eq("test")].to_csv(out/"anomalies.csv",index=False)
    candidates=[]
    for (sid,method),h in pred[pred.split.eq("test")].groupby(["series_id","method"]):
        h=h.sort_values("timestamp_utc")
        flags=h.predicted_label.eq(1).fillna(False)
        for idx,run in enumerate(predicted_events(h.timestamp_utc,flags.tolist(),cfg["step_seconds"]),1):
            observed=h[h.timestamp_utc.isin(run)]
            candidate_id=hashlib.sha256(f"{run_id}|{sid}|{method}|{run[0]}".encode()).hexdigest()[:20]
            candidates.append({"anomaly_id":candidate_id,"series_id":sid,"method":method,"metric":h.metric.iloc[0],
               "start_utc":run[0],"end_utc":run[-1],"sample_count":len(run),"max_score":float(observed.score.max()),
               "run_id":run_id,"classification":"EXPERIMENTAL_ANOMALY_NOT_INCIDENT"})
    pd.DataFrame(candidates,columns=["anomaly_id","series_id","method","metric","start_utc","end_utc","sample_count","max_score","run_id","classification"]).to_csv(out/"anomaly_events.csv",index=False)
    config_snapshot=out/"config_used.json"
    write_json(config_snapshot,cfg)
    write_json(out/"run_manifest.json",{"run_id":run_id,"dataset_id":source,"metrics_sha256":digest(metrics),
      "events_sha256":digest(events_path) if events_path else None,"config_sha256":digest(config_snapshot),
      "step_seconds":cfg["step_seconds"],"start_utc":str(grid[0]),"end_utc":str(grid[-1]),
      "runtime":{"python":sys.version.split()[0],"numpy":np.__version__,"pandas":pd.__version__},
      "train_end_exclusive":str(a),"validation_end_exclusive":str(b),"baseline":baseline_meta,
      "parameter_policy":"Fixed T39 proposed defaults; no tuning on test; causal rolling update with past valid samples.",
      "labels":"User-supplied complete event log" if events_path else "None; metrics not evaluated for accuracy",
      "source_type":source,"warning":"Synthetic demo only; not Lab evidence" if source=="SYNTHETIC_DEMO" else "Verify data origin and independent labels before acceptance"})
    if make_charts: charts(pred,out,source,cfg["step_seconds"])
    print(summary[[c for c in ["metric","method","coverage","detected_points","precision","recall","f1"] if c in summary]].to_string(index=False))
    return pred,summary


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config",default=str(CONFIG))
    sub=parser.add_subparsers(dest="command",required=True)
    d=sub.add_parser("demo",help="Generate and analyze SYNTHETIC data")
    d.add_argument("--out",default="results/demo"); d.add_argument("--data-out",default="data/demo")
    c=sub.add_parser("collect",help="Read actual Prometheus metrics; no simulated fallback")
    c.add_argument("--url",default=os.environ.get("PROMETHEUS_URL","http://localhost:9090"))
    c.add_argument("--start",required=True); c.add_argument("--end",required=True)
    c.add_argument("--out",default="data/lab"); c.add_argument("--metrics",nargs="+")
    a=sub.add_parser("analyze",help="Replay offline CSV")
    a.add_argument("--input",required=True); a.add_argument("--events")
    a.add_argument("--out",default="results/lab"); a.add_argument("--train-end"); a.add_argument("--validation-end")
    a.add_argument("--no-charts",action="store_true")
    args=parser.parse_args(argv)
    cfg=load_config(args.config)
    if args.command=="demo":
        path=demo_data(args.data_out,cfg)
        analyze(path/"metrics.csv",args.out,cfg,path/"events.csv")
    elif args.command=="collect":
        collect(args.url,args.start,args.end,args.out,cfg,args.metrics)
    else:
        analyze(args.input,args.out,cfg,args.events,args.train_end,args.validation_end,not args.no_charts)


if __name__=="__main__":
    try: main()
    except Exception as exc:
        print(f"T58 error: {type(exc).__name__}: {exc}",file=sys.stderr)
        sys.exit(1)
