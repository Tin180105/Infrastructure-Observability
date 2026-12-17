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

## 5. TESTING, TRACEABILITY, AND ACCEPTANCE

| ID | Scenario | Objective | Scope |
| --- | --- | --- | --- |
| S1 | CPU overload | Detect and alert | Mandatory |
| S2 | Disk nearly full | Storage capacity alert | Mandatory |
| S3 | Service outage | Detect Endpoint failure | Mandatory |
| S4 | Short CPU spike | Suppress redundant alerts | Mandatory |
| S5 | Memory leak | Detect RAM growth trend | Extended |
| S6 | Cascading failure | Correlation and impact analysis | Mandatory |
| S7 | Flapping service | Suppress repeated alerts | Extended |
| S8 | Monitoring Stack failure | Watchdog alerting | Mandatory |
| S9 | Host down | Dependent service impact analysis | Extended |
| S10 | Sub-threshold anomaly | Method comparison | Proposed |
| S11 | New host added | Verify Auto Discovery | Extended |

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

### 5.3. Acceptance Conditions and Open Issues

P0 Acceptance: at least two Hosts, three Dashboards, alerting/history, independent Watchdog, correlation and impact analysis, noise reduction, comparison of at least two anomaly detection methods, six mandatory scenarios with measured KPIs, and a reproducible repository.

| Issue | Status / Decision Required |
| --- | --- |
| Thresholds, `for`, scrape interval, retention, target KPIs | TBD – Mentor/team to finalize after baseline measurement. |
| FC-39 | P0 per BRD; add Task and confirm scope. |
| Backend API, SQLite schema, Grafana Incident source | Proposed logical design; finalize technical contract before coding. |
| Permission matrix, retry policy, field limits | Proposed; not yet approved. |
| Cloud, AI, Telegram, auto discovery | Not mandatory for P0 acceptance. |

No actual KPI measurements or deployment sign-offs are included in this document.
