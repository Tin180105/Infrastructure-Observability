# BUSINESS REQUIREMENTS DOCUMENT (BRD v1.0)

**N4 – NETWORKS, IoT, AND DIGITAL INFRASTRUCTURE**
**N4.7 – BUILDING A SERVER, CLOUD, AND DATA CENTER MONITORING SYSTEM**

- **System Name:** Infrastructure Monitoring System (IMS)
- **Version:** v1.0 | **Status:** Frozen for peer review (T52) | **Project Duration:** 18 weeks
- *Approval of scope, KPIs, and specific thresholds: pending confirmation from lecturer/mentor.*

---

## Change History

| Version | Updated Date | Change Description | Updated By |
| --- | --- | --- | --- |
| v1.0 | 22/11/2026 | Current document version; added document management page and standardized formatting | Pham Tan Thong |

## Glossary and Abbreviations

| Term | Explanation | Usage in IMS |
| --- | --- | --- |
| BRD | Business Requirements Document | Defines project objectives, scope, and acceptance criteria. |
| IMS | Infrastructure Monitoring System | Name of the centralized monitoring product of this project. |
| BA | Business Analyst | Clarifies requirements, scope, and coordinates testing. |
| CPU / RAM | Central Processing Unit / Random Access Memory | Measures Host processing load and memory usage. |
| VM | Virtual Machine | Creates multiple Lab servers on physical infrastructure. |
| DC / DCIM | Data Center / Data Center Infrastructure Management | Groups infrastructure and analyzes impact; full DCIM is out of scope. |
| NOC | Network Operations Center | Reference for professional operations environments; does not replace a full NOC. |
| API | Application Programming Interface | Checks services and exchanges data between Modules. |
| KPI | Key Performance Indicator | Measures detection, alerting, and recovery effectiveness. |
| ML / AI | Machine Learning / Artificial Intelligence | Experiments with anomaly detection; AI-assisted analysis is an extension. |
| Metric / Exporter | Measurement indicator / metric provider component | Provides telemetry metrics to Prometheus for resource monitoring. |
| Target / Endpoint | Collection target / service access endpoint | Identifies where Prometheus scrapes or Blackbox probes. |
| Topology | Relationship model across components | Represents dependencies for correlation and impact analysis. |
| Incident | An incident consisting of one or more related alerts | Groups related alerts so operators can handle them per incident. |
| Watchdog | Independent monitoring component | Detects IMS failures from an independent environment. |
| Webhook | HTTP event-push mechanism | Forwards Alertmanager events to the Backend. |
| MAD | Median Absolute Deviation | Builds a baseline that is less sensitive to outliers. |
| P0–P2 | Priority levels from foundational to extended | Distinguishes mandatory features from extensions. |
| Prometheus | Time-series collection and storage tool | Scrapes metrics, runs queries, and evaluates alert rules. |
| Grafana | Data visualization tool | Displays the three Dashboard groups and historical trends. |
| Alertmanager | Prometheus alert-handling tool | Groups, routes, deduplicates, and sends notifications. |
| Node Exporter | Linux host resource exporter | Provides CPU, RAM, Disk, Network, and Uptime metrics. |
| cAdvisor | Container metrics collector | Monitors resource usage per Container. |
| Blackbox Exporter | External endpoint prober | Checks HTTP/API availability and response latency. |
| PromQL | Prometheus Query Language | Queries metrics, builds panels, and defines alert rules. |
| Docker Compose | Multi-container application orchestration tool | Reproduces the Monitoring Stack and Demo App. |
| SQLite | File-based relational database | Stores alerts, Incidents, and experiment results. |
| Self-Monitoring | Monitoring system self-monitoring | Tracks the health of each IMS component. |
| Alert Correlation | Alert correlation | Links alerts by time window and dependency relations. |
| RCA | Root Cause Analysis | Suggests suspected root causes backed by evidence. |
| Impact Analysis | Impact scope analysis | Identifies components at risk or confirmed impacted. |
| Deduplication | Duplicate notification suppression | Reduces repeated notifications for unchanged alerts. |
| Inhibition | Dependent alert inhibition | Suppresses symptom notifications when a matching root-cause alert is active. |
| Anomaly Detection | Anomaly detection | Identifies behavior deviating from historical baselines. |
| Baseline | Reference baseline | Compares current state against normal historical behavior. |
| Auto Discovery | Automatic target discovery | Finds eligible Endpoints within authorized network ranges. |
| CIDR | Classless Inter-Domain Routing | Represents authorized IP ranges for discovery. |
| HA | High Availability | Distinguishes service continuity mechanisms from a Watchdog that only detects failures. |
| NFR | Non-functional Requirement | Defines quality, security, and reproducibility attributes. |
| HTTP | Hypertext Transfer Protocol | Probes Website/API endpoints and delivers Webhooks. |
| Rack / Zone | Server rack / infrastructure zone | Groups resources and models blast-radius scope. |
| Uptime | System uptime | Tracks elapsed time since host boot. |
| Firing / Resolved | Alert triggered / cleared | Tracks alert lifecycle and recovery detection latency. |

## 1. Project Introduction

### 1.1. Background
Enterprise infrastructure consists of interdependent physical servers, virtual machines, Containers, networks, databases, and services. Manual monitoring struggles to detect incidents promptly, suppress redundant alerts, and assess impact scope. IMS provides centralized monitoring and operational analysis support.

In a multi-host environment, monitoring each machine individually does not provide a complete operational picture. For example, a database outage can cause the API to return errors and the website to fail to load content. Operators need visibility into resource states, services, and their relationships to prioritize remediation. IMS aims to reduce detection and analysis time, without committing to automated self-healing.

### 1.2. Product Direction
Build a controlled Lab Prototype leveraging an open-source Monitoring Stack while developing custom research Modules: Self-Monitoring, Watchdog, alert correlation, suspected root cause, impact scope, alert noise reduction, and anomaly detection. It does not replace professional NOC/DCIM systems.

The final deliverables include a reproducible Lab environment, three Grafana Dashboards, a Python Backend for storing and analyzing incidents, an independent Watchdog, and experimental reports. The research value lies in comparing methods, not the number of installed tools. P1/P2 items are implemented only after the core scope is complete.

**Acceptance example:** an operator opens Grafana, selects Host A and Host B, observes resources, and then injects a Database failure in the Demo App. IMS captures the alerts, the Backend correlates them into an Incident and identifies affected services. Once the fault is fixed, the team verifies recovery time and exports experiment results.

## 2. Business Problems

### 2.1. Multi-Host Monitoring
Centrally monitor CPU, RAM, Disk, Network, Uptime, connection status, Containers, and services. Each Linux host runs Node Exporter and grants scrape access from Prometheus. Missing data must be distinguished from zero values; losing Exporter connectivity alone is insufficient to conclude the host is powered off.

### 2.2. Server, Cloud, and Data Center
Server focuses on per-host resources; Cloud covers dynamic resources, Instances, and dependent services; Data Center covers Racks, servers, networking, power, and cooling. The Prototype models infrastructure relationships using Zone/Rack/Host/Service labels without implementing physical power or cooling. A Cloud VM may be trialed if budget and conditions permit.

### 2.3. Monitoring the Monitoring System
When IMS goes down, it may be unable to send alerts itself. An independent Watchdog must run on a separate machine or failure domain with a notification channel independent of the main Stack. Both individual component failures and full-Stack outages must be tested.

### 2.4. Alert Correlation
A Database failure can cascade into API and Website failures. The Backend uses timestamps, target labels, and the dependency graph to group alerts into one Incident, preserve original evidence, and flag the Database as a suspected root cause. Two unrelated incidents must not be grouped merely because they occur at the same time.

### 2.5. Impact Scope
Dependency relationships indicate components at risk of impact; probe results and Metrics indicate observed impact. A clear distinction must be maintained between at-risk components and confirmed impacted components.

### 2.6. Alert Noise / Redundant Alerts
Group, deduplicate, apply time-based confirmation, and inhibit dependent alerts without missing independent incidents. Alertmanager grouping, deduplication, and inhibition serve as a baseline against Topology-based methods. Suppressed notifications must remain traceable.

### 2.7. Anomaly Detection
CPU typically at 20–30% jumping to 75% may be anomalous even if it stays below a 90% threshold (illustrative example). Historical methods must learn from normal data, evaluate on separate test data, and measure both false positives and false negatives; context checks are needed since anomalies can stem from legitimate load.

## 3. Project Objectives

Build an IMS capable of monitoring, detecting, and analyzing incidents, validated experimentally. The acceptance goal is to demonstrate the end-to-end flow from collection to alerting, analysis, and recovery across at least two Hosts; KPI targets are not pre-fixed prior to measurement.

| ID | Objective |
| --- | --- |
| OBJ-01 | Monitor multiple hosts, Containers, and services |
| OBJ-02 | Collect and display time-series data |
| OBJ-03 | Detect and deliver alerts |
| OBJ-04 | Monitor the Monitoring Stack |
| OBJ-05 | Correlate alerts |
| OBJ-06 | Identify suspected root cause and impact scope |
| OBJ-07 | Reduce redundant alerts |
| OBJ-08 | Compare anomaly detection methods |
| OBJ-09 | Research Cloud and Data Center modeling |
| OBJ-10 | Simulate faults and evaluate KPIs |

## 4. Project Scope

### 4.1. Mandatory Scope
At least two Lab servers; CPU, RAM, Disk, Network, Uptime, Container, Website/API monitoring; three Grafana Dashboards (Host, Service/Container, Stack Health); alerting and history; Self-Monitoring, Watchdog, correlation, impact analysis, alert noise reduction, anomaly detection, and experiments. The Web – API – Database Demo App serves as the monitored workload.

### 4.2. Extended Scope
Auto Discovery (scanning only authorized network ranges, without auto-installing Agents or accessing unauthorized hosts), Auto Registration, Ansible, Cloud Free Trial (with cost control), Topology visualization, Machine Learning, AI Assistant, and Telegram (not mandatory criteria). Anomaly alert integration is proposed for promotion to P0; a Task must be added and aligned with the Mentor.

### 4.3. Out of Scope
A full NOC/DCIM platform, production infrastructure, physical power/cooling systems, untested commitments for thousands of servers, full automated remediation of all incidents, building a commercial Cloud, or rewriting the Monitoring Stack from scratch.

## 5. Stakeholders

| ID | Stakeholder | Role | Unit / Team | Key Responsibilities |
| --- | --- | --- | --- | --- |
| SH-01 | Mentor | Guidance, feedback on scope and methodology | VNPT / Industry | Approve scope, KPIs, alert thresholds |
| SH-02 | Lecturer | Oversight and evaluation | UTH / Faculty of IT | Accept deliverables and 18-week project report |
| SH-03 | Administrator | System configuration | Lab Operations | Declare Targets, alert rules, authorized network ranges |
| SH-04 | Operator | Monitor, receive, and analyze alerts | Operations / Lab NOC | Monitor Dashboards, handle Incidents, RCA, Impact Analysis |
| SH-05 | Viewer | View infrastructure status | Observer | View infrastructure status Dashboards (read-only) |
| SH-06 | Development Team | Research, implementation, testing | Team N4.7 (BRD Author: Pham Tan Thong) | Deploy Monitoring Stack, Backend, R&D, and experiments |

## 6. Business Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-01 | Centralized monitoring of multiple hosts and services | P0 |
| BR-02 | Provide resource metrics and trends | P0 |
| BR-03 | Detect service outages | P0 |
| BR-04 | Classify and send alerts | P0 |
| BR-05 | Store alert and recovery history | P0 |
| BR-06 | Support incident analysis and handling | P0 |
| BR-07 | Simulate faults and evaluate KPIs | P0 |
| BR-08 | Reproducible environment | P0 |
| BR-09 | Monitor the Monitoring Stack | P0 |
| BR-10 | Detect IMS failures from an independent component | P0 |
| BR-11 | Correlate alerts | P0 |
| BR-12 | Identify suspected root cause and impact | P0 |
| BR-13 | Reduce redundant alerts | P0 |
| BR-14 | Compare anomaly detection methods | P0 |
| BR-15 | Model Host, Container, and Service relationships | P0 |
| BR-16 | Research Server, Cloud, and DC modeling | P0 |
| BR-17 | Auto-discover and register hosts | P1 |
| BR-18 | Cloud integration and bulk Exporter deployment | P1 |
| BR-19 | Apply Machine Learning | P1 |
| BR-20 | AI Assistant and Telegram | P2 |

## 7. Functional Catalog

| ID | Group | Feature | Description | Priority |
| --- | --- | --- | --- | --- |
| FC-01 | 7.1 Infrastructure Monitoring | Host Registration | Declare authorized Endpoint addresses and host labels; verify scrape capability. | P0 |
| FC-02 | 7.1 Infrastructure Monitoring | Multi-Host Monitoring | Collect simultaneously from at least two Hosts; distinguish data by instance and labels. | P0 |
| FC-03 | 7.1 Infrastructure Monitoring | CPU Monitoring | Display CPU utilization over time for overload detection. | P0 |
| FC-04 | 7.1 Infrastructure Monitoring | RAM Monitoring | Monitor used and available memory, identifying upward trends. | P0 |
| FC-05 | 7.1 Infrastructure Monitoring | Disk Monitoring | Monitor filesystem capacity and usage percentage; exclude unsuitable mounts. | P0 |
| FC-06 | 7.1 Infrastructure Monitoring | Network Monitoring | Monitor receive/transmit rates and traffic trends per interface. | P0 |
| FC-07 | 7.1 Infrastructure Monitoring | Uptime Monitoring | Display time elapsed since Host boot to detect restarts. | P0 |
| FC-08 | 7.1 Infrastructure Monitoring | Host Availability | Monitor scrape and probe status; distinguish lost Exporter from Host shutdown. | P0 |
| FC-09 | 7.1 Infrastructure Monitoring | Container Monitoring | Collect CPU, RAM, and Container status via appropriate Metrics sources. | P0 |
| FC-10 | 7.1 Infrastructure Monitoring | Service Monitoring | Check HTTP/API Endpoints, probe status, and response latency. | P0 |
| FC-11 | 7.1 Infrastructure Monitoring | Data Freshness | Detect stale or non-updating data samples; never substitute missing values with 0. | P0 |
| FC-12 | 7.1 Infrastructure Monitoring | Host Grouping | Tag environment, Zone, Rack, Host, and Service labels for filtering and dependency analysis. | P0 |
| FC-13 | 7.2 Dashboard | Host Dashboard | Display Host overview, host filters, CPU/RAM/Disk/Network/Uptime, and status. | P0 |
| FC-14 | 7.2 Dashboard | Service Dashboard | Display service status, response latency, and Container resources. | P0 |
| FC-15 | 7.2 Dashboard | Self-Monitoring Dashboard | Display status of Prometheus, Grafana, Alertmanager, Targets, and collection errors. | P0 |
| FC-16 | 7.2 Dashboard | Historical Metrics | Allow selecting time ranges to inspect trends and correlate incidents. | P0 |
| FC-17 | 7.2 Dashboard | Incident Visualization | Display Incident, related alerts, suspected root cause, and impact scope. | P0 |
| FC-18 | 7.2 Dashboard | Topology Visualization | Visualize dependency nodes and edges across Host, VM, and Service. | P1 |
| FC-19 | 7.3 Alerting | Alert Rules | Configure expressions, thresholds, and confirmation durations; test prior to applying. | P0 |
| FC-20 | 7.3 Alerting | Alert Severity | Classify Warning/Critical severity per agreed rules. | P0 |
| FC-21 | 7.3 Alerting | Alert Notification | Deliver notifications to configured receivers and record delivery outcomes. | P0 |
| FC-22 | 7.3 Alerting | Alert History | Store firing/resolved events, labels, timestamps, and Incident links for traceability. | P0 |
| FC-23 | 7.3 Alerting | Recovery Detection | Record when alert conditions clear and verify against actual recovery. | P0 |
| FC-24 | 7.3 Alerting | Alert Grouping | Group notifications by labels and context while preserving component alerts. | P0 |
| FC-25 | 7.3 Alerting | Alert Deduplication | Suppress re-sending unchanged alerts per configured repeat policies. | P0 |
| FC-26 | 7.3 Alerting | Alert Inhibition | Suppress symptom notifications when a matching root-cause alert is active. | P0 |
| FC-27 | 7.3 Alerting | Alert Stability | Use appropriate confirmation windows and recovery criteria to reduce flapping. | P0 |
| FC-28 | 7.4 Advanced Research | Self-Monitoring | Monitor each Stack component, scrape status, and notification delivery path. | P0 |
| FC-29 | 7.4 Advanced Research | Independent Watchdog | Probe IMS from an independent environment and alert via a channel independent of IMS. | P0 |
| FC-30 | 7.4 Advanced Research | Dependency Management | Store Host–VM–Container–Service relationships for incident analysis. | P0 |
| FC-31 | 7.4 Advanced Research | Alert Correlation | Correlate alerts by time, labels, and dependency relations; preserve evidence. | P0 |
| FC-32 | 7.4 Advanced Research | Incident Grouping | Create an Incident with a unique ID, alert list, and lifecycle state. | P0 |
| FC-33 | 7.4 Advanced Research | Root Cause Analysis | Propose suspected root causes from graph and evidence without absolute claims. | P0 |
| FC-34 | 7.4 Advanced Research | Impact Analysis | Determine direct/indirect impact; distinguish at-risk vs confirmed impact. | P0 |
| FC-35 | 7.4 Advanced Research | Historical Baseline | Build reference baselines from normal historical data over suitable windows. | P0 |
| FC-36 | 7.4 Advanced Research | Anomaly Detection | Detect points or intervals deviating from baseline; record anomaly events. | P0 |
| FC-37 | 7.4 Advanced Research | Predictive Monitoring | Forecast threshold-crossing trends (e.g., Disk usage); evaluate forecast error. | P1 |
| FC-38 | 7.4 Advanced Research | Algorithm Comparison | Compare methods on identical labeled datasets and measurement conditions. | P0 |
| FC-39 | 7.4 Advanced Research | Anomaly Alert Integration | Convert anomaly detections into experimental alerts with labels, timestamps, and evidence; suppress repeats. Requires adding an integration Task. | P0 |
| FC-40 | 7.5 Testing and Evaluation | Fault Simulation | Inject controlled faults with recovery mechanisms in the Lab. | P0 |
| FC-41 | 7.5 Testing and Evaluation | Experiment Tracking | Store run ID, scenario, config version, timestamps, and ground truth. | P0 |
| FC-42 | 7.5 Testing and Evaluation | KPI Calculation | Calculate detection, notification, recovery latencies, and detection rate. | P0 |
| FC-43 | 7.5 Testing and Evaluation | Alert Reduction Evaluation | Compare notification counts before/after and verify no critical incidents are missed. | P0 |
| FC-44 | 7.5 Testing and Evaluation | Correlation Evaluation | Evaluate Incident grouping, root cause, and impact against ground truth. | P0 |
| FC-45 | 7.5 Testing and Evaluation | Experiment Report | Export experiment results stating limitations and reproduction conditions. | P0 |
| FC-46 | 7.6 Extensions | Auto Discovery | Discover Endpoints within authorized network ranges; discovery does not imply Metrics collection. | P1 |
| FC-47 | 7.6 Extensions | Auto Registration | Verify Exporters, deduplicate, and update valid Targets in Prometheus. | P1 |
| FC-48 | 7.6 Extensions | Automated Exporter Deployment | Experiment with automated Exporter installation/configuration via authorized admin tools. | P1 |
| FC-49 | 7.6 Extensions | Cloud Monitoring Integration | Trial Cloud VM monitoring with cost and access controls. | P1 |
| FC-50 | 7.6 Extensions | ML-Based Anomaly Detection | Trial Isolation Forest or suitable ML methods and compare against baseline. | P1 |
| FC-51 | 7.6 Extensions | AI Incident Assistant | Summarize incident evidence and propose verifiable remediation steps without auto-executing. | P2 |
| FC-52 | 7.6 Extensions | Telegram Notification | Send firing and resolved notifications via Telegram if configured. | P2 |

## 8. Architecture and Technology Direction

### 8.1. Monitoring Stack

| Component | Role |
| --- | --- |
| Ubuntu | Server host environment |
| Docker Compose | Lab deployment orchestration |
| Node Exporter | Host OS metrics |
| cAdvisor | Container metrics |
| Blackbox Exporter | Endpoint probing |
| Prometheus | Scrape, store, query, and evaluate rules |
| Grafana | Visualization dashboards |
| Alertmanager | Grouping, routing, and notifications |
| Python | Research modules |
| SQLite | Alerts, incidents, and experiments storage |
| Watchdog | Independent monitoring |

### 8.2. Backend and Dashboard
The Backend receives Webhooks (firing/resolved), normalizes labels, stores alerts in SQLite, and analyzes dependencies, correlation, suspected root cause, impact, historical data, and KPIs. Grafana is the primary UI; a custom Frontend is not required.

### 8.3. Operational Flow
`Exporter → Prometheus → Grafana`; `Prometheus → Alertmanager → Webhook Backend → SQLite → analysis results`. The independent Watchdog monitors the Monitoring Stack and sends notifications over an independent channel.

## 9. Research and Development Scope

- **9.1. Self-Monitoring:** Monitor each component, lost Targets, Prometheus/Alertmanager failures, and notification paths. An independent Watchdog does not equate to High Availability.
- **9.2. Alert Correlation:** Combine time windows and the dependency graph to group Incidents and propose suspected root causes with evidence; test cascading failures and two simultaneous independent faults.
- **9.3. Impact Analysis:** Traverse the dependency graph (avoiding cycles), distinguishing between at-risk and confirmed impacted components.
- **9.4. Alert Noise Reduction:** Use Alertmanager grouping, deduplication, and inhibition as a baseline against Topology-based reduction methods.
- **9.5. Anomaly Detection:**

| Method | Purpose |
| --- | --- |
| Static Threshold | Baseline threshold |
| predict_linear | Linear forecasting |
| Moving Average | Windowed moving average |
| Rolling Z-score | Deviation from recent distribution |
| MAD | Outlier-resistant deviation |
| Seasonal Baseline | Periodic/seasonal behavior |
| Holt-Winters | Trend and seasonality forecasting |
| Isolation Forest | Machine Learning outlier detection |

- **9.6. Auto Discovery (extension):** Declare authorized network range (`CIDR`) → discover endpoints → verify Exporter → validate conditions → update Target → display on Dashboard.

## 10. Non-Functional Requirements

| ID | Category | Description |
| --- | --- | --- |
| NFR-01 | Performance | Collection and processing aligned with target goals |
| NFR-02 | Scalability | Add new hosts without changing overall architecture |
| NFR-03 | Reliability | Detect missing data and Stack failures |
| NFR-04 | Security | Monitor only authorized targets |
| NFR-05 | Usability | Clear Dashboards |
| NFR-06 | Maintainability | Clear configuration and source code |
| NFR-07 | Reproducibility | Reproducible deployment and testing |
| NFR-08 | Consistency | Cross-reference by time and target |
| NFR-09 | Safety | Inject faults within Lab only |
| NFR-10 | Verifiability | Verify AI outputs experimentally |

## 11. Test Scenarios

| ID | Scenario | Expected Result | Priority |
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

## 12. Evaluation Metrics (KPIs)

| Group | KPI | Meaning |
| --- | --- | --- |
| Monitoring | Detection Time | From fault injection to detection |
| Monitoring | Notification Time | From firing to notification receipt at measurement point |
| Monitoring | End-to-End Alert Time | From fault injection to notification receipt |
| Monitoring | Recovery Detection Time | From actual recovery to resolved state |
| Monitoring | Detection Rate | Ratio of detected incidents |
| Monitoring | Data Collection Success Rate | Ratio of successful scrapes |
| Alerting & Correlation | Alert Reduction Rate | Ratio of notification reduction |
| Alerting & Correlation | Correlation Accuracy | Incident grouping accuracy |
| Alerting & Correlation | Root Cause Accuracy | Accuracy against known root causes |
| Alerting & Correlation | Impact Precision | Precision of predicted impacted services |
| Alerting & Correlation | Impact Recall | Recall of actually impacted services |
| Anomaly Detection | Precision | Ratio of true positives among predicted anomalies |
| Anomaly Detection | Recall | Ratio of actual anomalies detected |
| Anomaly Detection | F1-score | Harmonic mean of Precision and Recall |
| Anomaly Detection | False Positive Rate | Ratio of normal points falsely flagged |
| Anomaly Detection | Detection Delay | Detection delay |
| Anomaly Detection | False Alerts per Day | Number of false alerts per day |

## 13. Risks and Mitigations

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-01 | Oversized scope | Prioritize completing P0 before P1/P2 |
| R-02 | Mere tool installation | Develop custom research Modules |
| R-03 | Overlapping responsibilities | Clearly assign component ownership |
| R-04 | Insufficient data | Collect early and use suitable public datasets |
| R-05 | Weak algorithm performance | Benchmark on identical datasets |
| R-06 | Redundant or missed alerts | Test both independent and cascading faults |
| R-07 | IMS outage | Independent Watchdog |
| R-08 | Resource constraints | Optimize VM/Container footprint |
| R-09 | Cloud cost | Enforce resource limits and budget controls |
| R-10 | Inaccurate AI output | Require human/experimental verification |
| R-11 | Excessive documentation | Keep concise and update iteratively |

## 14. Acceptance Criteria

| ID | Criterion | Type |
| --- | --- | --- |
| AC-01 | Monitor at least two hosts and core Metrics. | Mandatory |
| AC-02 | Monitor Containers, Website, API, and services. | Mandatory |
| AC-03 | Provide three Dashboard groups. | Mandatory |
| AC-04 | Detect, deliver, store alerts, and track recovery. | Mandatory |
| AC-05 | Independent Watchdog detects Stack failures. | Mandatory |
| AC-06 | Correlate via dependencies; identify suspected root cause and impact. | Mandatory |
| AC-07 | Evaluate redundant alert reduction. | Mandatory |
| AC-08 | Compare at least two anomaly detection methods. | Mandatory |
| AC-09 | Complete the six mandatory scenarios and experimental KPI report. | Mandatory |
| AC-10 | Deliver source code, configs, reproduction guide, report, and Demo. | Mandatory |
| AC-11 | Anomaly outputs must be converted into traceable experimental alerts; Incident results must be viewable in Grafana or a compatible data source. | Proposed Addition |
| AC-12 | For correlation, both cascading faults and two simultaneous independent faults must be tested. | Proposed Addition |

## 15. Deliverables

IMS Prototype, Monitoring Stack, Grafana Dashboards, Analysis Backend, Self-Monitoring/Watchdog, Anomaly Detection Module, test scenarios and experimental datasets, KPI report, source code, deployment and user guides, presentation slides, and live Demo.

## Appendix – References

| No. | Reference | URL | Relevance |
| --- | --- | --- | --- |
| [1] | Prometheus Authors. Overview – Prometheus Documentation | https://prometheus.io/docs/introduction/overview/ | Foundation for metrics, time series, and data scraping. |
| [2] | Prometheus Authors. Alerting overview – Prometheus Documentation | https://prometheus.io/docs/alerting/latest/overview/ | Reference for alerting rules, Alertmanager, and notifications. |
| [3] | OpenTelemetry Authors. Signals – OpenTelemetry Documentation | https://opentelemetry.io/docs/concepts/signals/ | Terminology for metrics, logs, and traces. |
| [4] | ISO/IEC. (2023). ISO/IEC 25010:2023 – Systems and software engineering — SQuaRE — Product quality model | https://www.iso.org/standard/78176.html | Reference framework for software quality characteristics. |

## Approval Information

| Item | Unit | Proposed Date | Proposed By | Approved Date | Approved By |
| --- | --- | --- | --- | --- | --- |
| Scope, KPIs, and thresholds for BRD v1.0 | N4.7 / IMS | 22/11/2026 | Pham Tan Thong | (Pending) | (Lecturer / Mentor) |
