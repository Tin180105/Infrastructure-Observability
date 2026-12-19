### 2.2. Permission Matrix

Y: permitted; N: not permitted. This is a proposed Lab matrix using Grafana permissions and OS configuration privileges; building a custom user-account system is not required.

| Action | Administrator | Operator | Viewer |
| --- | --- | --- | --- |
| View Dashboards and history | Y | Y | Y |
| Configure Targets, rules, topology | Y | N | N |
| View Incidents and evidence | Y | Y | Y |
| Run authorized experiments | Y | Y | N |
| Modify Watchdog configuration | Y | N | N |
| Export experiment results | Y | Y | N |

The flows, data fields, and BRL rules in Section 3 are proposed technical specifications to implement BRD v1.0; they are not test results or Mentor approvals. Timing parameters, thresholds, and limits are finalized prior to experiments. Configuration fields are managed by the Administrator; metrics, events, and results are system-generated and read-only for Operator/Viewer.

## Processing Rules & BRL per Feature (Section 3)

### FC-01 – Host Registration | P0 | BR-01, BR-08
Processing Rule: Validate format, permissions, duplicate IDs; verify scrape before activation.

BRL-01-01: Do not register outside authorized scope

### FC-02 – Multi-Host Monitoring | P0 | BR-01
Processing Rule: Scrape on schedule; separate time series by host.

BRL-02-01: Do not mix series across different hosts

### FC-03 – CPU Monitoring | P0 | BR-02
Processing Rule: Compute 100 × (1 − idle ratio) over window; display as %.

BRL-03-01: Do not replace missing data with 0

### FC-04 – RAM Monitoring | P0 | BR-02
Processing Rule: Compute used RAM = total − available; display in bytes and %.

BRL-04-01: Do not use `free` memory instead of `available`

### FC-05 – Disk Monitoring | P0 | BR-02
Processing Rule: Compute % used per mountpoint; exclude pseudo-filesystems per config.

BRL-05-01: Do not sum percentages across different mountpoints

### FC-06 – Network Monitoring | P0 | BR-02
Processing Rule: Compute `rate` per interface; keep units consistent (B/s or bit/s).

BRL-06-01: Units (B/s or bit/s) must remain consistent

### FC-07 – Uptime Monitoring | P0 | BR-02
Processing Rule: Subtract boot timestamp from current time.

BRL-07-01: Do not infer the cause of a restart

### FC-08 – Host Availability | P0 | BR-01, BR-03
Processing Rule: Distinguish scrape failures from Host probes; do not infer power loss.

BRL-08-01: Do not conclude power outage from `up=0`

### FC-09 – Container Monitoring | P0 | BR-01
Processing Rule: Compute CPU rate and RAM working set; cross-check inventory and freshness.

BRL-09-01: Missing metrics do not necessarily mean the container stopped

### FC-10 – Service Monitoring | P0 | BR-03
Processing Rule: Probe HTTP/API per config; check status code and timeout.

BRL-10-01: Do not treat HTTP 200 `/health` as proof the entire application is healthy

### FC-11 – Data Freshness | P0 | BR-02, BR-09
Processing Rule: Compare sample age against configured freshness limit; mark `stale`/`no data`.

BRL-11-01: Do not turn missing samples into 0

### FC-12 – Host Grouping | P0 | BR-15, BR-16
Processing Rule: Normalize labels and link IDs; do not use simulated racks as physical evidence.

BRL-12-01: Simulated racks do not prove physical location

### FC-13 – Host Dashboard | P0 | BR-01, BR-02
Processing Rule: Query by filters; display status and units.

BRL-13-01: Do not mix hosts when filtering

### FC-14 – Service Dashboard | P0 | BR-03
Processing Rule: Display probe status, latency, and container resources per service.

BRL-14-01: Do not attribute container metrics to the wrong service

### FC-15 – Self-Monitoring Dashboard | P0 | BR-09
Processing Rule: Display Stack health and scrape errors; rely on Watchdog if Grafana is down.

BRL-15-01: Do not display healthy status when the data source is lost

### FC-16 – Historical Metrics | P0 | BR-02
Processing Rule: Validate `from < to`; execute range queries within retention.

BRL-16-01: Do not interpolate missing data as real measurements

### FC-17 – Incident Visualization | P0 | BR-06, BR-12
Processing Rule: Read Backend outputs; distinguish suspected from confirmed impact.

BRL-17-01: Do not assert unverified root causes

### FC-18 – Topology Visualization | P1 | BR-15
Processing Rule: Render graph from declared topology; highlight dependency edges.

BRL-18-01: Do not fabricate undeclared dependency edges

### FC-19 – Alert Rules | P0 | BR-04
Processing Rule: Validate rule syntax before reload; keep previous config on error.

BRL-19-01: Thresholds must be agreed prior to experiments

### FC-20 – Alert Severity | P0 | BR-04
Processing Rule: Assign Warning/Critical per agreed rules.

BRL-20-01: Do not escalate severity automatically without a rule

### FC-21 – Alert Notification | P0 | BR-04
Processing Rule: Route via Alertmanager; record webhook receipt timestamp and delivery errors.

BRL-21-01: Do not treat webhook delivery as user acknowledgment/read

### FC-22 – Alert History | P0 | BR-05
Processing Rule: Persist original events idempotently and link to Incidents.

BRL-22-01: Preserve `firing`/`resolved` history

### FC-23 – Recovery Detection | P0 | BR-05
Processing Rule: Record `resolved` timestamp; cross-check against actual recovery from tests.

BRL-23-01: Distinguish `resolved` state from verified service recovery

### FC-24 – Alert Grouping | P0 | BR-13
Processing Rule: Group notifications by configured labels while preserving individual alerts.

BRL-24-01: Preserve each individual alert in the payload

### FC-25 – Alert Deduplication | P0 | BR-13
Processing Rule: Use Alertmanager deduplication; never delete original evidence.

BRL-25-01: Do not delete original alerts

### FC-26 – Alert Inhibition | P0 | BR-13
Processing Rule: Inhibit only when root-cause and symptom alerts match equal labels.

BRL-26-01: Do not suppress alerts from independent hosts

### FC-27 – Alert Stability | P0 | BR-13
Processing Rule: Enforce confirmation duration; test against short spikes.

BRL-27-01: Do not arbitrarily extend `for` duration just to lower alert counts

### FC-28 – Self-Monitoring | P0 | BR-09
Processing Rule: Check every Stack component and notification delivery path.

BRL-28-01: Self-monitoring does not replace the independent Watchdog

### FC-29 – Independent Watchdog | P0 | BR-10
Processing Rule: Probe from a separate failure domain; notify out-of-band and log timestamps.

BRL-29-01: Do not depend on the primary Prometheus/Alertmanager

### FC-30 – Dependency Management | P0 | BR-15, BR-16
Processing Rule: Verify referenced nodes exist; store directed edges; prevent traversal cycles.

BRL-30-01: Graph traversal must maintain a `visited` set

### FC-31 – Alert Correlation | P0 | BR-11
Processing Rule: Match alerts within the correlation window and dependency path; preserve evidence.

BRL-31-01: Do not group alerts solely because they occur at the same timestamp

### FC-32 – Incident Grouping | P0 | BR-11
Processing Rule: Create/update Incident; close only when recovery criteria are confirmed.

BRL-32-01: Do not close an Incident just because a single alert resolved

### FC-33 – Root Cause Analysis | P0 | BR-12
Processing Rule: Rank root-cause candidates by dependencies and evidence; record `unknown` if evidence is missing.

BRL-33-01: Do not claim physical failures without evidence

### FC-34 – Impact Analysis | P0 | BR-12
Processing Rule: Traverse direct/indirect dependents; cross-check against probe observations.

BRL-34-01: Do not assume every dependent node has already failed

### FC-35 – Historical Baseline | P0 | BR-14
Processing Rule: Select normal historical data; split train/test chronologically; save parameters.

BRL-35-01: Do not use the test set for training

### FC-36 – Anomaly Detection | P0 | BR-14
Processing Rule: Compute deviation score using the selected method; record score and timestamp.

BRL-36-01: An anomaly does not automatically equate to an incident

### FC-37 – Predictive Monitoring | P1 | BR-14
Processing Rule: Trial `predict_linear` or suitable forecasting methods; evaluate error.

BRL-37-01: `predict_linear` is forecasting, not anomaly detection

### FC-38 – Algorithm Comparison | P0 | BR-14
Processing Rule: Compare at least two methods on the same dataset and evaluation rules.

BRL-38-01: Do not tune thresholds on the test split

### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04
Processing Rule: Convert detections into experimental alerts; attach ID and suppress repeats.

BRL-39-01: Distinguish experimental anomaly alerts from static threshold rules

### FC-40 – Fault Simulation | P0 | BR-07, BR-08
Processing Rule: Run only authorized fault injections in Lab with timeouts and cleanup.

BRL-40-01: Never inject faults on production

### FC-41 – Experiment Tracking | P0 | BR-07
Processing Rule: Persist ground truth, config versions, and UTC measurement timestamps.

BRL-41-01: Never alter timestamps to inflate KPIs

### FC-42 – KPI Calculation | P0 | BR-07
Processing Rule: Compute deltas between valid timestamps; never replace missing values with 0.

BRL-42-01: Do not replace missing values with 0

### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07
Processing Rule: Compare across identical scenarios and windows; check for missed incidents.

BRL-43-01: Notification reduction must not mask critical incidents

### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07
Processing Rule: Compare predicted groups, root cause, and impact set against ground truth.

BRL-44-01: Never use predictions as ground truth

### FC-45 – Experiment Report | P0 | BR-07, BR-08
Processing Rule: Export CSV/reports including configs, limitations, and failed runs.

BRL-45-01: Do not omit failed runs without explanation

### FC-46 – Auto Discovery | P1 | BR-17
Processing Rule: Discover only within the allowlist; enforce scan rate limits.

BRL-46-01: Do not scan outside permitted network ranges

### FC-47 – Auto Registration | P1 | BR-17
Processing Rule: Verify exporter, deduplicate, and validate authorization before updating.

BRL-47-01: Discovery does not imply successful registration

### FC-48 – Automated Exporter Deployment | P1 | BR-18
Processing Rule: Use authorized admin tools; never store secrets in the repo.

BRL-48-01: Never store credentials in the repository

### FC-49 – Cloud Monitoring Integration | P1 | BR-18
Processing Rule: Enforce budget limits, secure endpoints, and tear down resources after testing.

BRL-49-01: Do not expose exporters publicly without protection

### FC-50 – ML-Based Anomaly Detection | P1 | BR-19
Processing Rule: Trial Isolation Forest; separate train/test splits and compare with baseline.

BRL-50-01: Never use test data to fit scalers or models

### FC-51 – AI Incident Assistant | P2 | BR-20
Processing Rule: Summarize evidence, state missing data; do not auto-execute fixes.

BRL-51-01: Do not automatically execute remediation actions

### FC-52 – Telegram Notification | P2 | BR-20
Processing Rule: Send firing/resolved messages via configured Telegram channel; log errors.

BRL-52-01: Never expose bot tokens in logs
