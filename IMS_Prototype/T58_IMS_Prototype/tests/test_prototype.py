import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np
import pandas as pd
import prototype as p

class CoreTests(unittest.TestCase):
    def setUp(self):
        self.cfg=p.load_config()
        self.cfg["window"]=5
        self.cfg["min_valid_fraction"]=0.8
        self.cfg["metrics"]["cpu_usage"]["epsilon"]=1
    def series(self, values, quality=None):
        return pd.DataFrame({"series_id":"s","metric":"cpu_usage","value":values,
            "quality":quality or ["OK"]*len(values),"timestamp_utc":pd.date_range(
                "2026-12-24",periods=len(values),freq="30s",tz="UTC")})
    def method(self,g,m):
        return p.detector(g,self.cfg).query("method == @m").reset_index(drop=True)
    def test_both_detect_under_static(self):
        g=self.series([25,26,24,25,25,75])
        for m in ["M2_ZSCORE","M3_MAD"]:
            h=self.method(g,m)
            self.assertEqual(h.predicted_label.iloc[-1],1)
            self.assertAlmostEqual(h.baseline.iloc[-1],25)
        self.assertEqual(self.method(g,"M1_STATIC").predicted_label.iloc[-1],0)
    def test_future_cannot_change_past(self):
        g=self.series([25,26,24,25,25,75,26,25])
        for m in ["M2_ZSCORE","M3_MAD"]:
            before=self.method(g,m)
            g2=g.copy();g2.loc[7,"value"]=100
            after=self.method(g2,m)
            pd.testing.assert_series_equal(before.score.iloc[:7],after.score.iloc[:7])
    def test_zero_scale_finite(self):
        h=self.method(self.series([25]*5+[30]),"M3_MAD")
        self.assertEqual(h.score.iloc[-1],5)
    def test_warmup_has_no_label(self):
        h=self.method(self.series([25]*6),"M2_ZSCORE")
        self.assertTrue(h.predicted_label.iloc[:5].isna().all())
        self.assertTrue(h.status.iloc[:5].eq("INSUFFICIENT_DATA").all())
    def test_missing_stale_unknown_not_normal(self):
        for q in ["NO_DATA","STALE","UNKNOWN","QUERY_ERROR","INVALID"]:
            g=self.series([25]*5+[99],["OK"]*5+[q])
            for m in p.METHODS:
                h=self.method(g,m)
                self.assertTrue(pd.isna(h.predicted_label.iloc[-1]))
                self.assertEqual(h.status.iloc[-1],q)
    def test_historical_missing_fraction(self):
        g=self.series([25,25,25,25,25,80],["OK","NO_DATA","OK","STALE","OK","OK"])
        self.assertEqual(self.method(g,"M2_ZSCORE").status.iloc[-1],"INSUFFICIENT_DATA")
        self.assertEqual(self.method(g,"M3_MAD").status.iloc[-1],"INSUFFICIENT_DATA")
    def test_gap_splits_event(self):
        t=pd.date_range("2026-12-24",periods=5,freq="30s",tz="UTC")
        self.assertEqual([len(x) for x in p.predicted_events(t,[True,True,False,True,False],30)],[2,1])
    def test_missing_timestamp_restored(self):
        g=self.series([25]*8).drop(index=3)
        g=g.assign(dataset_id="CSV",host="demo",unit="%")
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"metrics.csv";g.to_csv(path,index=False)
            out,grid=p.prepare_metrics(path,self.cfg)
            self.assertEqual(len(out),8)
            self.assertEqual(out.quality.iloc[3],"NO_DATA")
    def test_duplicate_rejected(self):
        g=self.series([25]*8).assign(dataset_id="CSV",host="demo",unit="%")
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"metrics.csv";pd.concat([g,g.iloc[:1]]).to_csv(path,index=False)
            with self.assertRaisesRegex(ValueError,"Duplicate"):
                p.prepare_metrics(path,self.cfg)
    def test_no_labels_no_precision(self):
        g=self.series([25]*7+[75]+[25]*20).assign(dataset_id="CSV",host="demo",unit="%")
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"metrics.csv";g.to_csv(path,index=False)
            with patch("builtins.print"):
                pred,summary=p.analyze(path,Path(d)/"result",self.cfg,make_charts=False)
            self.assertNotIn("precision",summary.columns)
            self.assertTrue(summary.label_status.eq("UNLABELED").all())

class PrometheusTests(unittest.TestCase):
    def test_request_and_matrix(self):
        payload={"status":"success","data":{"resultType":"matrix","result":[{"metric":{"instance":"lab:9100"},"values":[[1,"25"]]}]}}
        with patch("prototype.urlopen",return_value=io.BytesIO(json.dumps(payload).encode())) as mock:
            t=pd.Timestamp("2026-12-24",tz="UTC")
            self.assertEqual(p.query_range("http://localhost:9090","up",t,t,30),payload["data"]["result"])
            url=mock.call_args.args[0].full_url
            self.assertIn("/api/v1/query_range?",url);self.assertIn("query=up",url)
    def test_stale_and_missing_prometheus(self):
        cfg=p.load_config(); t=pd.Timestamp("2026-12-24",tz="UTC"); epoch=t.timestamp()
        labels={"job":"node","instance":"lab:9100"}
        values=[{"metric":labels,"values":[[epoch,"25"],[epoch+30,"99"],[epoch+90,"40"]]}]
        freshness=[{"metric":labels,"values":[[epoch,str(epoch)],[epoch+30,str(epoch-90)],[epoch+60,str(epoch+60)]]}]
        with tempfile.TemporaryDirectory() as d,patch("prototype.query_range",side_effect=[values,freshness]):
            p.collect("http://localhost:9090",t,t+pd.Timedelta(seconds=90),d,cfg,["cpu_usage"])
            g=pd.read_csv(Path(d)/"metrics.csv")
            self.assertEqual(g.quality.tolist(),["OK","STALE","NO_DATA","UNKNOWN"])
    def test_empty_prometheus_does_not_generate_demo(self):
        cfg=p.load_config(); t=pd.Timestamp("2026-12-24",tz="UTC")
        with tempfile.TemporaryDirectory() as d,patch("prototype.query_range",return_value=[]):
            with self.assertRaisesRegex(ValueError,"No series returned"):
                p.collect("http://localhost:9090",t,t+pd.Timedelta(seconds=90),d,cfg,["cpu_usage"])
            self.assertFalse((Path(d)/"metrics.csv").exists())

if __name__=="__main__":
    unittest.main()
