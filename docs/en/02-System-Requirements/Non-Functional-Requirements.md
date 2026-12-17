## 4. NON-FUNCTIONAL REQUIREMENTS

| ID | Category | BRD Requirement | Proposed Verification Method |
| --- | --- | --- | --- |
| NFR-01 | Performance | Collection and processing aligned with target goals | Measure scrape, query, webhook processing, and latency; target TBD. |
| NFR-02 | Scalability | Add new hosts without changing overall architecture | Add a second Host and new targets without architectural changes. |
| NFR-03 | Reliability | Detect missing data and Stack failures | Stop exporter/Stack; verify freshness detection and Watchdog. |
| NFR-04 | Security | Monitor only authorized targets | Verify allowlist, configuration permissions, and no secrets in repo. |
| NFR-05 | Usability | Clear Dashboards | Check filters, units, and No data state handling. |
| NFR-06 | Maintainability | Clear configuration and source code | Check README, versioned configs, and rule tests. |
| NFR-07 | Reproducibility | Reproducible deployment and testing | Clean clone, run Compose, and re-run scenarios. |
| NFR-08 | Consistency | Cross-reference by time and target | Synchronize UTC, target IDs, timestamps; reconcile with logs. |
| NFR-09 | Safety | Inject faults within Lab only | Lab-only, enforced timeouts and cleanup; never inject on production. |
| NFR-10 | Verifiability | Verify AI outputs experimentally | Cross-check AI output against evidence and experiments. |

### 5.1. Evaluation Metrics (KPIs)

UTC timestamps: `t_inject` (fault injected), `t_firing` (alert triggered), `t_notify` (measured delivery point), `t_restore` (actual service recovery), `t_resolved` (alert cleared). `Detection Time = t_firing − t_inject`; `Notification Time = t_notify − t_firing`; `E2E = t_notify − t_inject`; `Recovery Detection Time = t_resolved − t_restore`. Missing timestamp: `N/A`. Webhook receipt must not be treated as end-user read notification.

| KPI | Meaning |
| --- | --- |
| Detection Time | From fault injection to detection |
| Notification Time | From firing to notification receipt at measurement point |
| End-to-End Alert Time | From fault injection to notification receipt |
| Recovery Detection Time | From actual recovery to resolved state |
| Detection Rate | Ratio of detected incidents |
| Data Collection Success Rate | Ratio of successful scrapes |

| KPI | Meaning |
| --- | --- |
| Alert Reduction Rate | Ratio of notification reduction |
| Correlation Accuracy | Incident grouping accuracy |
| Root Cause Accuracy | Accuracy against known root causes |
| Impact Precision | Precision of predicted impacted services |
| Impact Recall | Recall of actually impacted services |

| KPI | Meaning |
| --- | --- |
| Precision | Ratio of true positives among predicted anomalies |
| Recall | Ratio of actual anomalies detected |
| F1-score | Harmonic mean of Precision and Recall |
| False Positive Rate | Ratio of normal points falsely flagged |
| Detection Delay | Detection delay |
| False Alerts per Day | Number of false alerts per day |

`Detection Rate = detected incidents / true incidents`; `Collection Success Rate = successful scrapes / total scrapes`; `Alert Reduction Rate = (notifications before − after) / notifications before`. `Precision = TP/(TP+FP)`; `Recall = TP/(TP+FN)`; `F1 = 2PR/(P+R)`; `FPR = FP/(FP+TN)`. Zero denominator is recorded as `N/A`; the evaluation unit (per run or per event) must be agreed before measurement.
