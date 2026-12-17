## 2. DESIGN OVERVIEW

Overall architecture: Monitoring-01 runs Prometheus, Grafana, Alertmanager, Blackbox, and IMS Backend; Host-01 runs demo-web/API; Host-02 runs demo-db. Both Hosts run Node Exporter and cAdvisor. Watchdog resides in an independent failure domain. Rack/Zone are simulated labels.

| Source | Target | Data / Interface |
| --- | --- | --- |
| Node Exporter / cAdvisor | Prometheus | HTTP scrape `/metrics` |
| Prometheus | Blackbox | HTTP `/probe`; Blackbox probes endpoint |
| Grafana | Prometheus | PromQL over HTTP API |
| Prometheus | Alertmanager | Alert firing/resolved |
| Alertmanager | IMS Backend | Webhook JSON |
| IMS Backend | SQLite | Alert, Incident, Topology, Experiment |
| Grafana | Backend Results | Proposed integrated data source/panel |
| Watchdog | Independent Channel | Probes Stack and notifies out-of-band |

User interfaces: Grafana, authorized YAML/CLI configurations, and experiment reports. Development/deployment environment: Ubuntu, Docker Compose, Python, SQLite, and web browser; exact versions pinned in the repository. Assumptions: permitted Lab network, synchronized time, sufficient historical data; no real Cloud assumed.

## 3.1. Infrastructure Monitoring

#### 3.1.4. Data Flow Diagram (DFD)

![3.1.4-dfd](./dfd/3.1.4-dfd.png)

#### 3.1.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Configure target and labels; verify scrape; query series; display data or No data. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.1.6. Interactive Event Flow Handling

Success flow: Exporter / probe → Prometheus TSDB → Grafana. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### Flowchart – Main Processing Flow (3.1. Infrastructure Monitoring)

- **FC-01 – Host Registration | P0 | BR-01, BR-08**: ![FC-01 Flowchart](./flowcharts/FC-01-flowchart.png)
- **FC-02 – Multi-Host Monitoring | P0 | BR-01**: ![FC-02 Flowchart](./flowcharts/FC-02-flowchart.png)
- **FC-03 – CPU Monitoring | P0 | BR-02**: ![FC-03 Flowchart](./flowcharts/FC-03-flowchart.png)
- **FC-04 – RAM Monitoring | P0 | BR-02**: ![FC-04 Flowchart](./flowcharts/FC-04-flowchart.png)
- **FC-05 – Disk Monitoring | P0 | BR-02**: ![FC-05 Flowchart](./flowcharts/FC-05-flowchart.png)
- **FC-06 – Network Monitoring | P0 | BR-02**: ![FC-06 Flowchart](./flowcharts/FC-06-flowchart.png)
- **FC-07 – Uptime Monitoring | P0 | BR-02**: ![FC-07 Flowchart](./flowcharts/FC-07-flowchart.png)
- **FC-08 – Host Availability | P0 | BR-01, BR-03**: ![FC-08 Flowchart](./flowcharts/FC-08-flowchart.png)
- **FC-09 – Container Monitoring | P0 | BR-01**: ![FC-09 Flowchart](./flowcharts/FC-09-flowchart.png)
- **FC-10 – Service Monitoring | P0 | BR-03**: ![FC-10 Flowchart](./flowcharts/FC-10-flowchart.png)
- **FC-11 – Data Freshness | P0 | BR-02, BR-09**: ![FC-11 Flowchart](./flowcharts/FC-11-flowchart.png)
- **FC-12 – Host Grouping | P0 | BR-15, BR-16**: ![FC-12 Flowchart](./flowcharts/FC-12-flowchart.png)

## 3.2. Dashboard

#### 3.2.4. Data Flow Diagram (DFD)

![3.2.4-dfd](./dfd/3.2.4-dfd.png)

#### 3.2.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Validate filters, query datasource, render metrics and source errors. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.2.6. Interactive Event Flow Handling

Success flow: Grafana → Prometheus / Incident source → Panel. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### Flowchart – Main Processing Flow (3.2. Dashboard)

- **FC-13 – Host Dashboard | P0 | BR-01, BR-02**: ![FC-13 Flowchart](./flowcharts/FC-13-flowchart.png)
- **FC-14 – Service Dashboard | P0 | BR-03**: ![FC-14 Flowchart](./flowcharts/FC-14-flowchart.png)
- **FC-15 – Self-Monitoring Dashboard | P0 | BR-09**: ![FC-15 Flowchart](./flowcharts/FC-15-flowchart.png)
- **FC-16 – Historical Metrics | P0 | BR-02**: ![FC-16 Flowchart](./flowcharts/FC-16-flowchart.png)
- **FC-17 – Incident Visualization | P0 | BR-06, BR-12**: ![FC-17 Flowchart](./flowcharts/FC-17-flowchart.png)
- **FC-18 – Topology Visualization | P1 | BR-15**: ![FC-18 Flowchart](./flowcharts/FC-18-flowchart.png)

## 3.3. Alerting

#### 3.3.4. Data Flow Diagram (DFD)

![3.3.4-dfd](./dfd/3.3.4-dfd.png)

#### 3.3.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Evaluate rules, route/group/inhibit, store events and states; log delivery errors. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.3.6. Interactive Event Flow Handling

Success flow: Prometheus → Alertmanager → Webhook → Backend → SQLite. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### Flowchart – Main Processing Flow (3.3. Alerting)

- **FC-19 – Alert Rules | P0 | BR-04**: ![FC-19 Flowchart](./flowcharts/FC-19-flowchart.png)
- **FC-20 – Alert Severity | P0 | BR-04**: ![FC-20 Flowchart](./flowcharts/FC-20-flowchart.png)
- **FC-21 – Alert Notification | P0 | BR-04**: ![FC-21 Flowchart](./flowcharts/FC-21-flowchart.png)
- **FC-22 – Alert History | P0 | BR-05**: ![FC-22 Flowchart](./flowcharts/FC-22-flowchart.png)
- **FC-23 – Recovery Detection | P0 | BR-05**: ![FC-23 Flowchart](./flowcharts/FC-23-flowchart.png)
- **FC-24 – Alert Grouping | P0 | BR-13**: ![FC-24 Flowchart](./flowcharts/FC-24-flowchart.png)
- **FC-25 – Alert Deduplication | P0 | BR-13**: ![FC-25 Flowchart](./flowcharts/FC-25-flowchart.png)
- **FC-26 – Alert Inhibition | P0 | BR-13**: ![FC-26 Flowchart](./flowcharts/FC-26-flowchart.png)
- **FC-27 – Alert Stability | P0 | BR-13**: ![FC-27 Flowchart](./flowcharts/FC-27-flowchart.png)

## 3.4. Advanced Research

#### 3.4.4. Data Flow Diagram (DFD)

![3.4.4-dfd](./dfd/3.4.4-dfd.png)

#### 3.4.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Validate events, correlate, traverse dependencies, compute baselines; preserve evidence and log errors. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.4.6. Interactive Event Flow Handling

Success flow: Alert + graph + metric → Python → SQLite → results; Watchdog → independent channel. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### Flowchart – Main Processing Flow (3.4. Advanced Research)

- **FC-28 – Self-Monitoring | P0 | BR-09**: ![FC-28 Flowchart](./flowcharts/FC-28-flowchart.png)
- **FC-29 – Independent Watchdog | P0 | BR-10**: ![FC-29 Flowchart](./flowcharts/FC-29-flowchart.png)
- **FC-30 – Dependency Management | P0 | BR-15, BR-16**: ![FC-30 Flowchart](./flowcharts/FC-30-flowchart.png)
- **FC-31 – Alert Correlation | P0 | BR-11**: ![FC-31 Flowchart](./flowcharts/FC-31-flowchart.png)
- **FC-32 – Incident Grouping | P0 | BR-11**: ![FC-32 Flowchart](./flowcharts/FC-32-flowchart.png)
- **FC-33 – Root Cause Analysis | P0 | BR-12**: ![FC-33 Flowchart](./flowcharts/FC-33-flowchart.png)
- **FC-34 – Impact Analysis | P0 | BR-12**: ![FC-34 Flowchart](./flowcharts/FC-34-flowchart.png)
- **FC-35 – Historical Baseline | P0 | BR-14**: ![FC-35 Flowchart](./flowcharts/FC-35-flowchart.png)
- **FC-36 – Anomaly Detection | P0 | BR-14**: ![FC-36 Flowchart](./flowcharts/FC-36-flowchart.png)
- **FC-37 – Predictive Monitoring | P1 | BR-14**: ![FC-37 Flowchart](./flowcharts/FC-37-flowchart.png)
- **FC-38 – Algorithm Comparison | P0 | BR-14**: ![FC-38 Flowchart](./flowcharts/FC-38-flowchart.png)
- **FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04**: ![FC-39 Flowchart](./flowcharts/FC-39-flowchart.png)

## 3.5. Testing and Evaluation

#### 3.5.4. Data Flow Diagram (DFD)

![3.5.4-dfd](./dfd/3.5.4-dfd.png)

#### 3.5.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Record ground truth, inject fault, observe, recover, compute KPIs, and export report. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.5.6. Interactive Event Flow Handling

Success flow: Fault script → Lab → IMS → Experiment store → KPI. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### Flowchart – Main Processing Flow (3.5. Testing and Evaluation)

- **FC-40 – Fault Simulation | P0 | BR-07, BR-08**: ![FC-40 Flowchart](./flowcharts/FC-40-flowchart.png)
- **FC-41 – Experiment Tracking | P0 | BR-07**: ![FC-41 Flowchart](./flowcharts/FC-41-flowchart.png)
- **FC-42 – KPI Calculation | P0 | BR-07**: ![FC-42 Flowchart](./flowcharts/FC-42-flowchart.png)
- **FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07**: ![FC-43 Flowchart](./flowcharts/FC-43-flowchart.png)
- **FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07**: ![FC-44 Flowchart](./flowcharts/FC-44-flowchart.png)
- **FC-45 – Experiment Report | P0 | BR-07, BR-08**: ![FC-45 Flowchart](./flowcharts/FC-45-flowchart.png)

## 3.6. Extensions

#### 3.6.4. Data Flow Diagram (DFD)

![3.6.4-dfd](./dfd/3.6.4-dfd.png)

#### 3.6.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Activate only if approved; verify permissions, handle errors, and store results. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.6.6. Interactive Event Flow Handling

Success flow: Authorized source → extension module → output. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### Flowchart – Main Processing Flow (3.6. Extensions)

- **FC-46 – Auto Discovery | P1 | BR-17**: ![FC-46 Flowchart](./flowcharts/FC-46-flowchart.png)
- **FC-47 – Auto Registration | P1 | BR-17**: ![FC-47 Flowchart](./flowcharts/FC-47-flowchart.png)
- **FC-48 – Automated Exporter Deployment | P1 | BR-18**: ![FC-48 Flowchart](./flowcharts/FC-48-flowchart.png)
- **FC-49 – Cloud Monitoring Integration | P1 | BR-18**: ![FC-49 Flowchart](./flowcharts/FC-49-flowchart.png)
- **FC-50 – ML-Based Anomaly Detection | P1 | BR-19**: ![FC-50 Flowchart](./flowcharts/FC-50-flowchart.png)
- **FC-51 – AI Incident Assistant | P2 | BR-20**: ![FC-51 Flowchart](./flowcharts/FC-51-flowchart.png)
- **FC-52 – Telegram Notification | P2 | BR-20**: ![FC-52 Flowchart](./flowcharts/FC-52-flowchart.png)
