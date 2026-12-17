# Product Backlog & Scope (SRS Sections 1.2, 3, 5.3)

### 1.2. Scope

P0: at least two Linux Hosts; monitoring of resources, Containers, and services; three Grafana Dashboards, alerting, history, independent Watchdog, Topology, correlation, RCA, impact analysis, noise reduction, anomaly detection, and evaluation. FC-39 is P0 per the BRD but requires adding a Task and confirmation. P1: Topology visualization, forecasting, auto-discovery/registration, automated Exporter deployment, Cloud integration, and ML if resources permit. P2: AI Assistant and Telegram (future direction). No full NOC/DCIM, no physical power/cooling monitoring, and no dedicated IMS Web portal required.

## Feature List (FC-01 – FC-52)

| Feature | Description | Priority | Linked BRs |
| --- | --- | --- | --- |
| FC-01 – Host Registration | Declare authorized Endpoint addresses and host labels; verify scrape capability. | P0 | BR-01, BR-08 |
| FC-02 – Multi-Host Monitoring | Collect simultaneously from at least two Hosts; distinguish data by instance and labels. | P0 | BR-01 |
| FC-03 – CPU Monitoring | Display CPU utilization over time for overload detection. | P0 | BR-02 |
| FC-04 – RAM Monitoring | Monitor used and available memory, identifying upward trends. | P0 | BR-02 |
| FC-05 – Disk Monitoring | Monitor filesystem capacity and usage percentage; exclude unsuitable mounts. | P0 | BR-02 |
| FC-06 – Network Monitoring | Monitor receive/transmit rates and traffic trends per interface. | P0 | BR-02 |
| FC-07 – Uptime Monitoring | Display time elapsed since Host boot to detect restarts. | P0 | BR-02 |
| FC-08 – Host Availability | Monitor scrape and probe status; distinguish lost Exporter from Host shutdown. | P0 | BR-01, BR-03 |
| FC-09 – Container Monitoring | Collect CPU, RAM, and Container status via appropriate Metrics sources. | P0 | BR-01 |
| FC-10 – Service Monitoring | Check HTTP/API Endpoints, probe status, and response latency. | P0 | BR-03 |
| FC-11 – Data Freshness | Detect stale or non-updating data samples; never substitute missing values with 0. | P0 | BR-02, BR-09 |
| FC-12 – Host Grouping | Tag environment, Zone, Rack, Host, and Service labels for filtering and dependency analysis. | P0 | BR-15, BR-16 |
| FC-13 – Host Dashboard | Display Host overview, host filters, CPU/RAM/Disk/Network/Uptime, and status. | P0 | BR-01, BR-02 |
| FC-14 – Service Dashboard | Display service status, response latency, and Container resources. | P0 | BR-03 |
| FC-15 – Self-Monitoring Dashboard | Display status of Prometheus, Grafana, Alertmanager, Targets, and collection errors. | P0 | BR-09 |
| FC-16 – Historical Metrics | Allow selecting time ranges to inspect trends and correlate incidents. | P0 | BR-02 |
| FC-17 – Incident Visualization | Display Incident, related alerts, suspected root cause, and impact scope. | P0 | BR-06, BR-12 |
| FC-18 – Topology Visualization | Visualize dependency nodes and edges across Host, VM, and Service. | P1 | BR-15 |
| FC-19 – Alert Rules | Configure expressions, thresholds, and confirmation durations; test prior to applying. | P0 | BR-04 |
| FC-20 – Alert Severity | Classify Warning/Critical severity per agreed rules. | P0 | BR-04 |
| FC-21 – Alert Notification | Deliver notifications to configured receivers and record delivery outcomes. | P0 | BR-04 |
| FC-22 – Alert History | Store firing/resolved events, labels, timestamps, and Incident links for traceability. | P0 | BR-05 |
| FC-23 – Recovery Detection | Record when alert conditions clear and verify against actual recovery. | P0 | BR-05 |
| FC-24 – Alert Grouping | Group notifications by labels and context while preserving component alerts. | P0 | BR-13 |
| FC-25 – Alert Deduplication | Suppress re-sending unchanged alerts per configured repeat policies. | P0 | BR-13 |
| FC-26 – Alert Inhibition | Suppress symptom notifications when a matching root-cause alert is active. | P0 | BR-13 |
| FC-27 – Alert Stability | Use appropriate confirmation windows and recovery criteria to reduce flapping. | P0 | BR-13 |
| FC-28 – Self-Monitoring | Monitor each Stack component, scrape status, and notification delivery path. | P0 | BR-09 |
| FC-29 – Independent Watchdog | Probe IMS from an independent environment and alert via a channel independent of IMS. | P0 | BR-10 |
| FC-30 – Dependency Management | Store Host–VM–Container–Service relationships for incident analysis. | P0 | BR-15, BR-16 |
| FC-31 – Alert Correlation | Correlate alerts by time, labels, and dependency relations; preserve evidence. | P0 | BR-11 |
| FC-32 – Incident Grouping | Create an Incident with a unique ID, alert list, and lifecycle state. | P0 | BR-11 |
| FC-33 – Root Cause Analysis | Propose suspected root causes from graph and evidence without absolute claims. | P0 | BR-12 |
| FC-34 – Impact Analysis | Determine direct/indirect impact; distinguish at-risk vs confirmed impact. | P0 | BR-12 |
| FC-35 – Historical Baseline | Build reference baselines from normal historical data over suitable windows. | P0 | BR-14 |
| FC-36 – Anomaly Detection | Detect points or intervals deviating from baseline; record anomaly events. | P0 | BR-14 |
| FC-37 – Predictive Monitoring | Forecast threshold-crossing trends (e.g., Disk usage); evaluate forecast error. | P1 | BR-14 |
| FC-38 – Algorithm Comparison | Compare methods on identical labeled datasets and measurement conditions. | P0 | BR-14 |
| FC-39 – Anomaly Alert Integration | Convert anomaly detections into experimental alerts with labels, timestamps, and evidence; suppress repeats. Requires adding an integration Task. | P0 | BR-14, BR-04 |
| FC-40 – Fault Simulation | Inject controlled faults with recovery mechanisms in the Lab. | P0 | BR-07, BR-08 |
| FC-41 – Experiment Tracking | Store run ID, scenario, config version, timestamps, and ground truth. | P0 | BR-07 |
| FC-42 – KPI Calculation | Calculate detection, notification, recovery latencies, and detection rate. | P0 | BR-07 |
| FC-43 – Alert Reduction Evaluation | Compare notification counts before/after and verify no critical incidents are missed. | P0 | BR-13, BR-07 |
| FC-44 – Correlation Evaluation | Evaluate Incident grouping, root cause, and impact against ground truth. | P0 | BR-11, BR-12, BR-07 |
| FC-45 – Experiment Report | Export experiment results stating limitations and reproduction conditions. | P0 | BR-07, BR-08 |
| FC-46 – Auto Discovery | Discover Endpoints within authorized network ranges; discovery does not imply Metrics collection. | P1 | BR-17 |
| FC-47 – Auto Registration | Verify Exporters, deduplicate, and update valid Targets in Prometheus. | P1 | BR-17 |
| FC-48 – Automated Exporter Deployment | Experiment with automated Exporter installation/configuration via authorized admin tools. | P1 | BR-18 |
| FC-49 – Cloud Monitoring Integration | Trial Cloud VM monitoring with cost and access controls. | P1 | BR-18 |
| FC-50 – ML-Based Anomaly Detection | Trial Isolation Forest or suitable ML methods and compare against baseline. | P1 | BR-19 |
| FC-51 – AI Incident Assistant | Summarize incident evidence and propose verifiable remediation steps without auto-executing. | P2 | BR-20 |
| FC-52 – Telegram Notification | Send firing and resolved notifications via Telegram if configured. | P2 | BR-20 |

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
