N4 – NETWORKS, IoT, AND DIGITAL INFRASTRUCTURE

SOFTWARE REQUIREMENTS SPECIFICATION

N4.7 – BUILDING A SERVER, CLOUD, AND DATA CENTER MONITORING SYSTEM

Infrastructure Monitoring System (IMS)

Project Code: N4.7 – IMS
Document ID: SRS_N47_IMS_v1.0
Version: v1.0 – Frozen for peer review (T52), not yet approved
Reference: BRD_IMS_v1.0

## DOCUMENT CHANGE LOG

A* – Created; M – Modified; D – Deleted.

| Date | Location | Type | Source | Old Version | Description | New Version | Author |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 02/12/2026 | Entire document | A* | BRD v1.0 | — | Initial specification | v1.0 | Pham Tan Thong |
| 03/12/2026 | Section 3 | A* | SRS v1.0 | — | Initial specification | v1.0 | Pham Tan Thong |

## SIGN-OFF PAGE

| Role | Full Name / Signature | Date |
| --- | --- | --- |
| Prepared By | Unconfirmed | ………… |
| Reviewed By | Unconfirmed | ………… |
| Approved By | Unconfirmed | ………… |

## TABLE OF CONTENTS

## 1. INTRODUCTION

### 1.1. Purpose

Specifies implementable and testable requirements, linking the BRD to Monitoring Stack configuration, Backend, Dashboards, and experiments. FC IDs are preserved; UI, data, and processing details below are proposed designs, not implementation results.

### 1.2. Scope

P0: at least two Linux Hosts; monitoring of resources, Containers, and services; three Grafana Dashboards, alerting, history, independent Watchdog, Topology, correlation, RCA, impact analysis, noise reduction, anomaly detection, and evaluation. FC-39 is P0 per the BRD but requires adding a Task and confirmation. P1: Topology visualization, forecasting, auto-discovery/registration, automated Exporter deployment, Cloud integration, and ML if resources permit. P2: AI Assistant and Telegram (future direction). No full NOC/DCIM, no physical power/cooling monitoring, and no dedicated IMS Web portal required.

### 1.3. Concepts and Terminology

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
| P0–P2 | P0: mandatory; P1: advanced if resources permit; P2: future direction. | Distinguishes mandatory features from extensions. |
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
| Firing / Resolved | Alert triggered / cleared | Tracks alert lifecycle and measures recovery latency. |

### 1.4. References

| Document Name | Date/Version | Source | Notes |
| --- | --- | --- | --- |
| BRD_IMS_v1.0.docx | v1.0 | IMS Team | Requirements source |

### 1.5. Document Overview

Section 1 introduces the document; Section 2 covers design overview and permissions; Section 3 specifies functional requirements across the six template categories; Section 4 covers NFRs; Section 5 covers testing, traceability, and open issues (added to verify the BRD).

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

### 2.1. Subsystem / Feature Decomposition Model

IMS → Infrastructure Monitoring → FC-01, FC-02, FC-03, FC-04, FC-05, FC-06, FC-07, FC-08, FC-09, FC-10, FC-11, FC-12

IMS → Dashboard → FC-13, FC-14, FC-15, FC-16, FC-17, FC-18

IMS → Alerting → FC-19, FC-20, FC-21, FC-22, FC-23, FC-24, FC-25, FC-26, FC-27

IMS → Advanced Research → FC-28, FC-29, FC-30, FC-31, FC-32, FC-33, FC-34, FC-35, FC-36, FC-37, FC-38, FC-39

IMS → Testing and Evaluation → FC-40, FC-41, FC-42, FC-43, FC-44, FC-45

IMS → Extensions → FC-46, FC-47, FC-48, FC-49, FC-50, FC-51, FC-52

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

## 3. FUNCTIONAL REQUIREMENTS

Each FC includes its own primary Flowchart and Activity Diagram, data specification, rules, and test criteria. All diagrams represent proposed logical designs, not deployment results.

### 3.1. Infrastructure Monitoring

#### 3.1.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Infrastructure Monitoring – Declare authorized Endpoint addresses and host labels; verify scrape availability. |
| Actors | Administrator, Prometheus |
| Trigger | Configuration update or scrape interval |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

#### 3.1.2. Screen Flow

![3.1.2-luong-man-hinh](../04-UI-UX/Wireframe/3.1.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

#### 3.1.3. Detailed Screen / Configuration Component Descriptions

#### FC-01 – Host Registration | P0 | BR-01, BR-08

Declare authorized Endpoint addresses and host labels; verify scrape capability.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator registers Host |
| Pre-Condition | Admin privileges and authorized endpoint |
| Post-Condition | Valid target appears in Prometheus; failed target reports reason without overwriting valid config. |

b. Flowchart – Main Processing Flow

![FC-01-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-01-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-01-activity](../03-Business-Analysis/Activity-Diagram/FC-01-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| host_id | string | Unique ID |
| endpoint | URL | `/metrics` endpoint address |
| labels | map | Topology labels |

Processing Rule: Validate format, permissions, duplicate IDs; verify scrape before activation.

BRL-01-01: Do not register outside authorized scope

e. Acceptance Criteria: Valid target appears in Prometheus; failed target reports reason without overwriting valid config.

Acceptance Criteria: Valid target appears in Prometheus; failed target reports reason without overwriting valid config.

#### FC-02 – Multi-Host Monitoring | P0 | BR-01

Collect simultaneously from at least two Hosts; distinguish data by instance and labels.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Scrape interval elapsed |
| Pre-Condition | At least two targets registered |
| Post-Condition | Both Hosts report independent data; stopping one Host does not drop the other Host's data. |

b. Flowchart – Main Processing Flow

![FC-02-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-02-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-02-activity](../03-Business-Analysis/Activity-Diagram/FC-02-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| host_id | string | Host ID |
| instance | string | Scrape target |
| up | bool | Scrape result |

Processing Rule: Scrape on schedule; separate time series by host.

BRL-02-01: Do not mix series across different hosts

e. Acceptance Criteria: Both Hosts report independent data; stopping one Host does not drop the other Host's data.

Acceptance Criteria: Both Hosts report independent data; stopping one Host does not drop the other Host's data.

#### FC-03 – CPU Monitoring | P0 | BR-02

Display CPU utilization over time for overload detection.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New CPU sample or dashboard query |
| Pre-Condition | Node Exporter provides CPU data |
| Post-Condition | Increasing Lab CPU load raises the chart; missing samples display `No data`. |

b. Flowchart – Main Processing Flow

![FC-03-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-03-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-03-activity](../03-Business-Analysis/Activity-Diagram/FC-03-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_cpu_seconds_total | counter | CPU seconds by mode |
| window | duration | Rate window |
| cpu_usage | gauge | CPU percentage |

Processing Rule: Compute 100 × (1 − idle ratio) over window; display as %.

BRL-03-01: Do not replace missing data with 0

e. Acceptance Criteria: Increasing Lab CPU load raises the chart; missing samples display `No data`.

Acceptance Criteria: Increasing Lab CPU load raises the chart; missing samples display `No data`.

#### FC-04 – RAM Monitoring | P0 | BR-02

Monitor used and available memory, identifying upward trends.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New RAM sample available |
| Pre-Condition | Both metrics present for the same host |
| Post-Condition | Matches `free` command; missing samples are not coerced to 0. |

b. Flowchart – Main Processing Flow

![FC-04-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-04-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-04-activity](../03-Business-Analysis/Activity-Diagram/FC-04-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_memory_MemTotal_bytes | gauge | Total RAM |
| node_memory_MemAvailable_bytes | gauge | Available RAM |
| ram_usage | gauge | RAM percentage |

Processing Rule: Compute used RAM = total − available; display in bytes and %.

BRL-04-01: Do not use `free` memory instead of `available`

e. Acceptance Criteria: Matches `free` command; missing samples are not coerced to 0.

Acceptance Criteria: Matches `free` command; missing samples are not coerced to 0.

#### FC-05 – Disk Monitoring | P0 | BR-02

Monitor filesystem capacity and usage percentage; exclude unsuitable mounts.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New filesystem sample available |
| Pre-Condition | Mountpoint in monitored list |
| Post-Condition | Creating a test file on Lab mount increases usage; zero-size denominators are excluded. |

b. Flowchart – Main Processing Flow

![FC-05-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-05-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-05-activity](../03-Business-Analysis/Activity-Diagram/FC-05-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_filesystem_size_bytes | gauge | Mount capacity |
| node_filesystem_avail_bytes | gauge | Available capacity |
| mountpoint | string | Mountpoint path |

Processing Rule: Compute % used per mountpoint; exclude pseudo-filesystems per config.

BRL-05-01: Do not sum percentages across different mountpoints

e. Acceptance Criteria: Creating a test file on Lab mount increases usage; zero-size denominators are excluded.

Acceptance Criteria: Creating a test file on Lab mount increases usage; zero-size denominators are excluded.

#### FC-06 – Network Monitoring | P0 | BR-02

Monitor receive/transmit rates and traffic trends per interface.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New network sample available |
| Pre-Condition | Interface is monitored |
| Post-Condition | Generate test traffic; do not confuse cumulative counters with transfer rate. |

b. Flowchart – Main Processing Flow

![FC-06-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-06-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-06-activity](../03-Business-Analysis/Activity-Diagram/FC-06-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_network_receive_bytes_total | counter | Received bytes |
| node_network_transmit_bytes_total | counter | Transmitted bytes |
| device | string | Network interface |

Processing Rule: Compute `rate` per interface; keep units consistent (B/s or bit/s).

BRL-06-01: Units (B/s or bit/s) must remain consistent

e. Acceptance Criteria: Generate test traffic; do not confuse cumulative counters with transfer rate.

Acceptance Criteria: Generate test traffic; do not confuse cumulative counters with transfer rate.

#### FC-07 – Uptime Monitoring | P0 | BR-02

Display time elapsed since Host boot to detect restarts.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Uptime query executed |
| Pre-Condition | Boot time metric available |
| Post-Condition | Rebooting Host resets uptime lower; missing data reports unknown. |

b. Flowchart – Main Processing Flow

![FC-07-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-07-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-07-activity](../03-Business-Analysis/Activity-Diagram/FC-07-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_boot_time_seconds | gauge | Boot timestamp |
| timestamp | datetime | Sample timestamp |
| uptime | gauge | Uptime in seconds |

Processing Rule: Subtract boot timestamp from current time.

BRL-07-01: Do not infer the cause of a restart

e. Acceptance Criteria: Rebooting Host resets uptime lower; missing data reports unknown.

Acceptance Criteria: Rebooting Host resets uptime lower; missing data reports unknown.

#### FC-08 – Host Availability | P0 | BR-01, BR-03

Monitor scrape and probe status; distinguish lost Exporter from Host shutdown.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Check interval elapsed |
| Pre-Condition | Target and probe configured |
| Post-Condition | Stopping exporter reports collection failure without concluding Host is down. |

b. Flowchart – Main Processing Flow

![FC-08-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-08-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-08-activity](../03-Business-Analysis/Activity-Diagram/FC-08-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| up | gauge | Scrape status |
| probe_success | gauge | Probe result |
| host_id | string | Host |

Processing Rule: Distinguish scrape failures from Host probes; do not infer power loss.

BRL-08-01: Do not conclude power outage from `up=0`

e. Acceptance Criteria: Stopping exporter reports collection failure without concluding Host is down.

Acceptance Criteria: Stopping exporter reports collection failure without concluding Host is down.

#### FC-09 – Container Monitoring | P0 | BR-01

Collect CPU, RAM, and Container status via appropriate Metrics sources.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New cAdvisor sample available |
| Pre-Condition | cAdvisor active and inventory present |
| Post-Condition | Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported. |

b. Flowchart – Main Processing Flow

![FC-09-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-09-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-09-activity](../03-Business-Analysis/Activity-Diagram/FC-09-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| container_cpu_usage_seconds_total | counter | Container CPU |
| container_memory_working_set_bytes | gauge | Container RAM |
| container_id | string | Container ID |

Processing Rule: Compute CPU rate and RAM working set; cross-check inventory and freshness.

BRL-09-01: Missing metrics do not necessarily mean the container stopped

e. Acceptance Criteria: Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported.

Acceptance Criteria: Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported.

#### FC-10 – Service Monitoring | P0 | BR-03

Check HTTP/API Endpoints, probe status, and response latency.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Probe interval elapsed |
| Pre-Condition | Blackbox module and valid endpoint configured |
| Post-Condition | Failing endpoint yields probe failure; response duration includes units. |

b. Flowchart – Main Processing Flow

![FC-10-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-10-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-10-activity](../03-Business-Analysis/Activity-Diagram/FC-10-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| probe_success | gauge | Probe success |
| probe_duration_seconds | gauge | Probe duration |
| target | URL | Endpoint URL |

Processing Rule: Probe HTTP/API per config; check status code and timeout.

BRL-10-01: Do not treat HTTP 200 `/health` as proof the entire application is healthy

e. Acceptance Criteria: Failing endpoint yields probe failure; response duration includes units.

Acceptance Criteria: Failing endpoint yields probe failure; response duration includes units.

#### FC-11 – Data Freshness | P0 | BR-02, BR-09

Detect stale or non-updating data samples; never substitute missing values with 0.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Evaluation interval elapsed |
| Pre-Condition | Expected series list configured |
| Post-Condition | Stopping scrape past limit yields `stale`/`no data` status. |

b. Flowchart – Main Processing Flow

![FC-11-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-11-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-11-activity](../03-Business-Analysis/Activity-Diagram/FC-11-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| last_sample_at | datetime | Last sample timestamp |
| freshness_limit | duration | Sample age threshold |
| state | enum | `Fresh`/`Stale`/`No data` |

Processing Rule: Compare sample age against configured freshness limit; mark `stale`/`no data`.

BRL-11-01: Do not turn missing samples into 0

e. Acceptance Criteria: Stopping scrape past limit yields `stale`/`no data` status.

Acceptance Criteria: Stopping scrape past limit yields `stale`/`no data` status.

#### FC-12 – Host Grouping | P0 | BR-15, BR-16

Tag environment, Zone, Rack, Host, and Service labels for filtering and dependency analysis.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator updates topology |
| Pre-Condition | Verified inventory exists |
| Post-Condition | Filtering by rack/host returns the exact matching targets. |

b. Flowchart – Main Processing Flow

![FC-12-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-12-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-12-activity](../03-Business-Analysis/Activity-Diagram/FC-12-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| env | string | Environment |
| zone | string | Zone |
| rack | string | Rack |
| host | string | Host |
| service | string | Service |
| tier | string | Tier |

Processing Rule: Normalize labels and link IDs; do not use simulated racks as physical evidence.

BRL-12-01: Simulated racks do not prove physical location

e. Acceptance Criteria: Filtering by rack/host returns the exact matching targets.

Acceptance Criteria: Filtering by rack/host returns the exact matching targets.

#### 3.1.4. Data Flow Diagram (DFD)

![3.1.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.1.4-dfd.png)

#### 3.1.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Configure target and labels; verify scrape; query series; display data or No data. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.1.6. Interactive Event Flow Handling

Success flow: Exporter / probe → Prometheus TSDB → Grafana. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.2. Dashboard

#### 3.2.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Dashboard – Display Host overview, host filters, CPU/RAM/Disk/Network/Uptime, and status. |
| Actors | Operator, Viewer, Grafana |
| Trigger | Dashboard open or refresh |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

#### 3.2.2. Screen Flow

![3.2.2-luong-man-hinh](../04-UI-UX/Wireframe/3.2.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

#### 3.2.3. Detailed Screen / Configuration Component Descriptions

#### FC-13 – Host Dashboard | P0 | BR-01, BR-02

Display Host overview, host filters, CPU/RAM/Disk/Network/Uptime, and status.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens Host Dashboard |
| Pre-Condition | Grafana has Prometheus datasource |
| Post-Condition | Selecting `Host-02` does not display `Host-01` series. |

b. Flowchart – Main Processing Flow

![FC-13-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-13-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-13-activity](../03-Business-Analysis/Activity-Diagram/FC-13-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| host_id | string | Host filter |
| time_range | range | Time range |
| resource_panels | panel | CPU RAM Disk Network Uptime |

Processing Rule: Query by filters; display status and units.

BRL-13-01: Do not mix hosts when filtering

e. Acceptance Criteria: Selecting `Host-02` does not display `Host-01` series.

Acceptance Criteria: Selecting `Host-02` does not display `Host-01` series.

#### FC-14 – Service Dashboard | P0 | BR-03

Display service status, response latency, and Container resources.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens Service Dashboard |
| Pre-Condition | Probe and cAdvisor data available |
| Post-Condition | Stopping API shows probe failure even while Host remains up. |

b. Flowchart – Main Processing Flow

![FC-14-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-14-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-14-activity](../03-Business-Analysis/Activity-Diagram/FC-14-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| service | string | Service filter |
| probe_success | gauge | Status |
| latency | gauge | Response seconds |
| container_usage | panel | Resource usage |

Processing Rule: Display probe status, latency, and container resources per service.

BRL-14-01: Do not attribute container metrics to the wrong service

e. Acceptance Criteria: Stopping API shows probe failure even while Host remains up.

Acceptance Criteria: Stopping API shows probe failure even while Host remains up.

#### FC-15 – Self-Monitoring Dashboard | P0 | BR-09

Display status of Prometheus, Grafana, Alertmanager, Targets, and collection errors.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens Stack Dashboard |
| Pre-Condition | Self-monitoring data available |
| Post-Condition | Stopping Alertmanager triggers appropriate panel/Watchdog error status. |

b. Flowchart – Main Processing Flow

![FC-15-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-15-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-15-activity](../03-Business-Analysis/Activity-Diagram/FC-15-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| component | string | Stack component |
| up | gauge | Scrape |
| health | gauge | Probe |

Processing Rule: Display Stack health and scrape errors; rely on Watchdog if Grafana is down.

BRL-15-01: Do not display healthy status when the data source is lost

e. Acceptance Criteria: Stopping Alertmanager triggers appropriate panel/Watchdog error status.

Acceptance Criteria: Stopping Alertmanager triggers appropriate panel/Watchdog error status.

#### FC-16 – Historical Metrics | P0 | BR-02

Allow selecting time ranges to inspect trends and correlate incidents.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User selects time range |
| Pre-Condition | Datasource retains historical data |
| Post-Condition | Range covering fault shows anomaly; outside retention reports missing data. |

b. Flowchart – Main Processing Flow

![FC-16-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-16-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-16-activity](../03-Business-Analysis/Activity-Diagram/FC-16-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| from | datetime | Start time |
| to | datetime | End time |
| step | duration | Query step |

Processing Rule: Validate `from < to`; execute range queries within retention.

BRL-16-01: Do not interpolate missing data as real measurements

e. Acceptance Criteria: Range covering fault shows anomaly; outside retention reports missing data.

Acceptance Criteria: Range covering fault shows anomaly; outside retention reports missing data.

#### FC-17 – Incident Visualization | P0 | BR-06, BR-12

Display Incident, related alerts, suspected root cause, and impact scope.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Operator opens Incident |
| Pre-Condition | Backend has persisted results |
| Post-Condition | S6 displays Incident and raw alerts without claiming absolute RCA. |

b. Flowchart – Main Processing Flow

![FC-17-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-17-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-17-activity](../03-Business-Analysis/Activity-Diagram/FC-17-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| alert_ids | list | Raw alert IDs |
| root_candidate | string | Suspected root cause |
| impact | list | Impact scope |

Processing Rule: Read Backend outputs; distinguish suspected from confirmed impact.

BRL-17-01: Do not assert unverified root causes

e. Acceptance Criteria: S6 displays Incident and raw alerts without claiming absolute RCA.

Acceptance Criteria: S6 displays Incident and raw alerts without claiming absolute RCA.

#### FC-18 – Topology Visualization | P1 | BR-15

Visualize dependency nodes and edges across Host, VM, and Service.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens topology view |
| Pre-Condition | Validated graph exists |
| Post-Condition | Graph matches declared data without inferring edges. |

b. Flowchart – Main Processing Flow

![FC-18-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-18-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-18-activity](../03-Business-Analysis/Activity-Diagram/FC-18-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| nodes | list | Nodes |
| edges | list | Directed edges |
| selected_node | string | Selected node |

Processing Rule: Render graph from declared topology; highlight dependency edges.

BRL-18-01: Do not fabricate undeclared dependency edges

e. Acceptance Criteria: Graph matches declared data without inferring edges.

Acceptance Criteria: Graph matches declared data without inferring edges.

#### 3.2.4. Data Flow Diagram (DFD)

![3.2.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.2.4-dfd.png)

#### 3.2.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Validate filters, query datasource, render metrics and source errors. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.2.6. Interactive Event Flow Handling

Success flow: Grafana → Prometheus / Incident source → Panel. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.3. Alerting

#### 3.3.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Alerting – Configure expressions, thresholds, and confirmation durations; test before applying. |
| Actors | Administrator, Alertmanager, Operator |
| Trigger | Rule evaluation / webhook |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

#### 3.3.2. Screen Flow

![3.3.2-luong-man-hinh](../04-UI-UX/Wireframe/3.3.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

#### 3.3.3. Detailed Screen / Configuration Component Descriptions

#### FC-19 – Alert Rules | P0 | BR-04

Configure expressions, thresholds, and confirmation durations; test prior to applying.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator configures rule |
| Pre-Condition | Metric exists and config permissions granted |
| Post-Condition | Valid rule fires per conditions; invalid rule is rejected. |

b. Flowchart – Main Processing Flow

![FC-19-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-19-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-19-activity](../03-Business-Analysis/Activity-Diagram/FC-19-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| expression | string | PromQL expression |
| threshold | number | Threshold |
| for | duration | Confirmation duration |
| rule_id | string | Rule ID |

Processing Rule: Validate rule syntax before reload; keep previous config on error.

BRL-19-01: Thresholds must be agreed prior to experiments

e. Acceptance Criteria: Valid rule fires per conditions; invalid rule is rejected.

Acceptance Criteria: Valid rule fires per conditions; invalid rule is rejected.

#### FC-20 – Alert Severity | P0 | BR-04

Classify Warning/Critical severity per agreed rules.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Rule triggers alert |
| Pre-Condition | Severity policy defined |
| Post-Condition | Alert carries configured severity. |

b. Flowchart – Main Processing Flow

![FC-20-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-20-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-20-activity](../03-Business-Analysis/Activity-Diagram/FC-20-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| rule_id | string | Rule ID |
| severity | enum | `Warning`/`Critical` |
| labels | map | Labels |

Processing Rule: Assign Warning/Critical per agreed rules.

BRL-20-01: Do not escalate severity automatically without a rule

e. Acceptance Criteria: Alert carries configured severity.

Acceptance Criteria: Alert carries configured severity.

#### FC-21 – Alert Notification | P0 | BR-04

Deliver notifications to configured receivers and record delivery outcomes.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Alertmanager receives eligible alert |
| Pre-Condition | Route and receiver configured |
| Post-Condition | Webhook receives payload; delivery failures are not counted as successes. |

b. Flowchart – Main Processing Flow

![FC-21-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-21-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-21-activity](../03-Business-Analysis/Activity-Diagram/FC-21-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| receiver | string | Receiver |
| payload | object | Alert payload |
| t_notify | datetime | Webhook receipt timestamp |

Processing Rule: Route via Alertmanager; record webhook receipt timestamp and delivery errors.

BRL-21-01: Do not treat webhook delivery as user acknowledgment/read

e. Acceptance Criteria: Webhook receives payload; delivery failures are not counted as successes.

Acceptance Criteria: Webhook receives payload; delivery failures are not counted as successes.

#### FC-22 – Alert History | P0 | BR-05

Store firing/resolved events, labels, timestamps, and Incident links for traceability.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Backend receives webhook |
| Pre-Condition | Valid payload |
| Post-Condition | Re-delivering the same event creates no duplicates; firing/resolved history remains traceable. |

b. Flowchart – Main Processing Flow

![FC-22-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-22-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-22-activity](../03-Business-Analysis/Activity-Diagram/FC-22-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| fingerprint | string | Alert fingerprint |
| status | enum | `Firing`/`Resolved` |
| startsAt | datetime | Start time |
| endsAt | datetime | End time |

Processing Rule: Persist original events idempotently and link to Incidents.

BRL-22-01: Preserve `firing`/`resolved` history

e. Acceptance Criteria: Re-delivering the same event creates no duplicates; firing/resolved history remains traceable.

Acceptance Criteria: Re-delivering the same event creates no duplicates; firing/resolved history remains traceable.

#### FC-23 – Recovery Detection | P0 | BR-05

Record when alert conditions clear and verify against actual recovery.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Rule condition clears |
| Pre-Condition | Alert is currently firing |
| Post-Condition | Recovering service records `resolved` and computes delay if timestamps exist. |

b. Flowchart – Main Processing Flow

![FC-23-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-23-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-23-activity](../03-Business-Analysis/Activity-Diagram/FC-23-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| status | enum | Status |
| t_restore | datetime | Actual recovery timestamp |
| t_resolved | datetime | Resolved timestamp |

Processing Rule: Record `resolved` timestamp; cross-check against actual recovery from tests.

BRL-23-01: Distinguish `resolved` state from verified service recovery

e. Acceptance Criteria: Recovering service records `resolved` and computes delay if timestamps exist.

Acceptance Criteria: Recovering service records `resolved` and computes delay if timestamps exist.

#### FC-24 – Alert Grouping | P0 | BR-13

Group notifications by labels and context while preserving component alerts.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Alertmanager receives alert |
| Pre-Condition | Grouping configured |
| Post-Condition | Matching alerts are bundled into one notification per config. |

b. Flowchart – Main Processing Flow

![FC-24-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-24-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-24-activity](../03-Business-Analysis/Activity-Diagram/FC-24-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| group_by | list | Grouping labels |
| group_wait | duration | Initial wait duration |
| group_interval | duration | Group repeat interval |

Processing Rule: Group notifications by configured labels while preserving individual alerts.

BRL-24-01: Preserve each individual alert in the payload

e. Acceptance Criteria: Matching alerts are bundled into one notification per config.

Acceptance Criteria: Matching alerts are bundled into one notification per config.

#### FC-25 – Alert Deduplication | P0 | BR-13

Suppress re-sending unchanged alerts per configured repeat policies.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Unchanged alert re-evaluated |
| Pre-Condition | Repeat policy configured |
| Post-Condition | Unchanged alerts are not resent outside policy intervals. |

b. Flowchart – Main Processing Flow

![FC-25-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-25-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-25-activity](../03-Business-Analysis/Activity-Diagram/FC-25-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| fingerprint | string | Fingerprint ID |
| repeat_interval | duration | Repeat interval |
| receiver | string | Receiver |

Processing Rule: Use Alertmanager deduplication; never delete original evidence.

BRL-25-01: Do not delete original alerts

e. Acceptance Criteria: Unchanged alerts are not resent outside policy intervals.

Acceptance Criteria: Unchanged alerts are not resent outside policy intervals.

#### FC-26 – Alert Inhibition | P0 | BR-13

Suppress symptom notifications when a matching root-cause alert is active.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Root-cause and symptom alerts active |
| Pre-Condition | Valid inhibition rule |
| Post-Condition | Failing Host suppresses dependent notifications; other Hosts remain unaffected. |

b. Flowchart – Main Processing Flow

![FC-26-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-26-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-26-activity](../03-Business-Analysis/Activity-Diagram/FC-26-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| source_matchers | list | Source matchers |
| target_matchers | list | Target matchers |
| equal | list | Equal labels |

Processing Rule: Inhibit only when root-cause and symptom alerts match equal labels.

BRL-26-01: Do not suppress alerts from independent hosts

e. Acceptance Criteria: Failing Host suppresses dependent notifications; other Hosts remain unaffected.

Acceptance Criteria: Failing Host suppresses dependent notifications; other Hosts remain unaffected.

#### FC-27 – Alert Stability | P0 | BR-13

Use appropriate confirmation windows and recovery criteria to reduce flapping.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Rule evaluated |
| Pre-Condition | Evaluation interval configured |
| Post-Condition | S4 does not fire if spike is shorter than `for`; sustained faults still fire. |

b. Flowchart – Main Processing Flow

![FC-27-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-27-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-27-activity](../03-Business-Analysis/Activity-Diagram/FC-27-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| for | duration | Hold duration |
| expression | string | Condition expression |
| recovery_policy | string | Recovery policy |

Processing Rule: Enforce confirmation duration; test against short spikes.

BRL-27-01: Do not arbitrarily extend `for` duration just to lower alert counts

e. Acceptance Criteria: S4 does not fire if spike is shorter than `for`; sustained faults still fire.

Acceptance Criteria: S4 does not fire if spike is shorter than `for`; sustained faults still fire.

#### 3.3.4. Data Flow Diagram (DFD)

![3.3.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.3.4-dfd.png)

#### 3.3.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Evaluate rules, route/group/inhibit, store events and states; log delivery errors. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.3.6. Interactive Event Flow Handling

Success flow: Prometheus → Alertmanager → Webhook → Backend → SQLite. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.4. Advanced Research

#### 3.4.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Advanced Research – Monitor each Stack component, scrape status, and notification delivery path. |
| Actors | Backend, Watchdog, Operator, Administrator |
| Trigger | Webhook, analysis schedule, or independent probe |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

#### 3.4.2. Screen Flow

![3.4.2-luong-man-hinh](../04-UI-UX/Wireframe/3.4.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

#### 3.4.3. Detailed Screen / Configuration Component Descriptions

#### FC-28 – Self-Monitoring | P0 | BR-09

Monitor each Stack component, scrape status, and notification delivery path.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Self-monitoring schedule elapsed |
| Pre-Condition | Stack endpoints and delivery path check configured |
| Post-Condition | Stopping each component detects the exact unavailable part. |

b. Flowchart – Main Processing Flow

![FC-28-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-28-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-28-activity](../03-Business-Analysis/Activity-Diagram/FC-28-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| component | string | Component |
| up | gauge | Scrape |
| health_probe | gauge | Probe |
| notification_test | object | Delivery path test |

Processing Rule: Check every Stack component and notification delivery path.

BRL-28-01: Self-monitoring does not replace the independent Watchdog

e. Acceptance Criteria: Stopping each component detects the exact unavailable part.

Acceptance Criteria: Stopping each component detects the exact unavailable part.

#### FC-29 – Independent Watchdog | P0 | BR-10

Probe IMS from an independent environment and alert via a channel independent of IMS.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Watchdog schedule elapsed |
| Pre-Condition | Watchdog runs outside IMS failure domain |
| Post-Condition | Stopping main Stack still produces out-of-band alerts. |

b. Flowchart – Main Processing Flow

![FC-29-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-29-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-29-activity](../03-Business-Analysis/Activity-Diagram/FC-29-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| health_url | URL | IMS Endpoint |
| timeout | duration | Timeout limit |
| receiver | string | Independent channel |
| failure_count | integer | Failure count |

Processing Rule: Probe from a separate failure domain; notify out-of-band and log timestamps.

BRL-29-01: Do not depend on the primary Prometheus/Alertmanager

e. Acceptance Criteria: Stopping main Stack still produces out-of-band alerts.

Acceptance Criteria: Stopping main Stack still produces out-of-band alerts.

#### FC-30 – Dependency Management | P0 | BR-15, BR-16

Store Host–VM–Container–Service relationships for incident analysis.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator inputs topology |
| Pre-Condition | Valid inventory exists |
| Post-Condition | API depends on DB; dependency path across two Hosts is queryable. |

b. Flowchart – Main Processing Flow

![FC-30-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-30-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-30-activity](../03-Business-Analysis/Activity-Diagram/FC-30-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_id | string | Node ID |
| type | enum | `Host`/`VM`/`Container`/`Service` |
| depends_on | list | Dependencies |
| hosted_on | string | Hosted location |

Processing Rule: Verify referenced nodes exist; store directed edges; prevent traversal cycles.

BRL-30-01: Graph traversal must maintain a `visited` set

e. Acceptance Criteria: API depends on DB; dependency path across two Hosts is queryable.

Acceptance Criteria: API depends on DB; dependency path across two Hosts is queryable.

#### FC-31 – Alert Correlation | P0 | BR-11

Correlate alerts by time, labels, and dependency relations; preserve evidence.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Backend receives valid alert |
| Pre-Condition | History and topology available |
| Post-Condition | S6 groups related alerts; two independent Hosts are not merged by time alone. |

b. Flowchart – Main Processing Flow

![FC-31-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-31-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-31-activity](../03-Business-Analysis/Activity-Diagram/FC-31-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| alert_id | string | Alert ID |
| labels | map | Labels |
| timestamp | datetime | Alert timestamp |
| correlation_window | duration | Correlation window |
| graph | object | Graph |

Processing Rule: Match alerts within the correlation window and dependency path; preserve evidence.

BRL-31-01: Do not group alerts solely because they occur at the same timestamp

e. Acceptance Criteria: S6 groups related alerts; two independent Hosts are not merged by time alone.

Acceptance Criteria: S6 groups related alerts; two independent Hosts are not merged by time alone.

#### FC-32 – Incident Grouping | P0 | BR-11

Create an Incident with a unique ID, alert list, and lifecycle state.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Correlation output available |
| Pre-Condition | Alert persisted |
| Post-Condition | Repeated alert creates no duplicate Incident; state history preserved. |

b. Flowchart – Main Processing Flow

![FC-32-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-32-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-32-activity](../03-Business-Analysis/Activity-Diagram/FC-32-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| alert_ids | list | Member alert IDs |
| state | enum | `Open`/`Resolved` |
| updated_at | datetime | Updated timestamp |

Processing Rule: Create/update Incident; close only when recovery criteria are confirmed.

BRL-32-01: Do not close an Incident just because a single alert resolved

e. Acceptance Criteria: Repeated alert creates no duplicate Incident; state history preserved.

Acceptance Criteria: Repeated alert creates no duplicate Incident; state history preserved.

#### FC-33 – Root Cause Analysis | P0 | BR-12

Propose suspected root causes from graph and evidence without absolute claims.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Incident updated |
| Pre-Condition | Alerts and dependency graph available |
| Post-Condition | DB failure with evidence ranks DB as candidate without claiming physical causes. |

b. Flowchart – Main Processing Flow

![FC-33-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-33-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-33-activity](../03-Business-Analysis/Activity-Diagram/FC-33-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| graph | object | Graph |
| probe_evidence | list | Evidence |
| root_candidate | string | Candidate |

Processing Rule: Rank root-cause candidates by dependencies and evidence; record `unknown` if evidence is missing.

BRL-33-01: Do not claim physical failures without evidence

e. Acceptance Criteria: DB failure with evidence ranks DB as candidate without claiming physical causes.

Acceptance Criteria: DB failure with evidence ranks DB as candidate without claiming physical causes.

#### FC-34 – Impact Analysis | P0 | BR-12

Determine direct/indirect impact; distinguish at-risk vs confirmed impact.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | RCA candidate identified |
| Pre-Condition | Valid graph edges exist |
| Post-Condition | Distinguishes at-risk services from services confirmed failing. |

b. Flowchart – Main Processing Flow

![FC-34-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-34-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-34-activity](../03-Business-Analysis/Activity-Diagram/FC-34-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| root_candidate | string | Candidate |
| reverse_edges | list | Reverse edges |
| observed_status | map | Observed status |
| impact | list | Impact results |

Processing Rule: Traverse direct/indirect dependents; cross-check against probe observations.

BRL-34-01: Do not assume every dependent node has already failed

e. Acceptance Criteria: Distinguishes at-risk services from services confirmed failing.

Acceptance Criteria: Distinguishes at-risk services from services confirmed failing.

#### FC-35 – Historical Baseline | P0 | BR-14

Build reference baselines from normal historical data over suitable windows.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Baseline build schedule elapsed |
| Pre-Condition | Sufficient historical samples available |
| Post-Condition | Reproducible baseline; insufficient samples report lack of data. |

b. Flowchart – Main Processing Flow

![FC-35-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-35-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-35-activity](../03-Business-Analysis/Activity-Diagram/FC-35-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| series | list | Historical series |
| training_window | range | Training window |
| baseline | object | Baseline parameters |
| version | string | Version |

Processing Rule: Select normal historical data; split train/test chronologically; save parameters.

BRL-35-01: Do not use the test set for training

e. Acceptance Criteria: Reproducible baseline; insufficient samples report lack of data.

Acceptance Criteria: Reproducible baseline; insufficient samples report lack of data.

#### FC-36 – Anomaly Detection | P0 | BR-14

Detect points or intervals deviating from baseline; record anomaly events.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New sample arrives |
| Pre-Condition | Valid baseline exists |
| Post-Condition | Labeled anomalous samples detected; anomalies not equated with incidents. |

b. Flowchart – Main Processing Flow

![FC-36-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-36-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-36-activity](../03-Business-Analysis/Activity-Diagram/FC-36-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| metric_value | number | New metric value |
| baseline | object | Baseline |
| score | number | Deviation score |
| score_threshold | number | Score threshold |

Processing Rule: Compute deviation score using the selected method; record score and timestamp.

BRL-36-01: An anomaly does not automatically equate to an incident

e. Acceptance Criteria: Labeled anomalous samples detected; anomalies not equated with incidents.

Acceptance Criteria: Labeled anomalous samples detected; anomalies not equated with incidents.

#### FC-37 – Predictive Monitoring | P1 | BR-14

Forecast threshold-crossing trends (e.g., Disk usage); evaluate forecast error.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Forecast run triggered |
| Pre-Condition | Suitable series available |
| Post-Condition | Outputs forecast and error on held-out data. |

b. Flowchart – Main Processing Flow

![FC-37-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-37-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-37-activity](../03-Business-Analysis/Activity-Diagram/FC-37-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| historical_series | list | Historical series |
| horizon | duration | Forecast horizon |
| forecast | number | Forecast value |
| error | number | Forecast error |

Processing Rule: Trial `predict_linear` or suitable forecasting methods; evaluate error.

BRL-37-01: `predict_linear` is forecasting, not anomaly detection

e. Acceptance Criteria: Outputs forecast and error on held-out data.

Acceptance Criteria: Outputs forecast and error on held-out data.

#### FC-38 – Algorithm Comparison | P0 | BR-14

Compare methods on identical labeled datasets and measurement conditions.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Team runs comparison experiment |
| Pre-Condition | At least two methods and labeled dataset available |
| Post-Condition | Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds. |

b. Flowchart – Main Processing Flow

![FC-38-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-38-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-38-activity](../03-Business-Analysis/Activity-Diagram/FC-38-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| method | string | Method |
| dataset | string | Dataset |
| split | range | Data split |
| ground_truth | list | Ground truth |

Processing Rule: Compare at least two methods on the same dataset and evaluation rules.

BRL-38-01: Do not tune thresholds on the test split

e. Acceptance Criteria: Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds.

Acceptance Criteria: Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds.

#### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04

Convert anomaly detections into experimental alerts with labels, timestamps, and evidence; suppress repeats. Requires adding an integration Task.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | FC-36 detects anomaly |
| Pre-Condition | Experimental alert integration path configured |
| Post-Condition | An anomaly generates a traceable alert; integration Task to be finalized. |

b. Flowchart – Main Processing Flow

![FC-39-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-39-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-39-activity](../03-Business-Analysis/Activity-Diagram/FC-39-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| anomaly_id | string | Anomaly ID |
| score | number | Score |
| metric | string | Metric |
| evidence | object | Evidence |

Processing Rule: Convert detections into experimental alerts; attach ID and suppress repeats.

BRL-39-01: Distinguish experimental anomaly alerts from static threshold rules

e. Acceptance Criteria: An anomaly generates a traceable alert; integration Task to be finalized.

Acceptance Criteria: An anomaly generates a traceable alert; integration Task to be finalized.

#### 3.4.4. Data Flow Diagram (DFD)

![3.4.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.4.4-dfd.png)

#### 3.4.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Validate events, correlate, traverse dependencies, compute baselines; preserve evidence and log errors. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.4.6. Interactive Event Flow Handling

Success flow: Alert + graph + metric → Python → SQLite → results; Watchdog → independent channel. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.5. Testing and Evaluation

#### 3.5.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Testing and Evaluation – Inject controlled faults with recovery mechanisms in the Lab. |
| Actors | Testing Team, Administrator |
| Trigger | Authorized scenario execution |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

#### 3.5.2. Screen Flow

![3.5.2-luong-man-hinh](../04-UI-UX/Wireframe/3.5.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

#### 3.5.3. Detailed Screen / Configuration Component Descriptions

#### FC-40 – Fault Simulation | P0 | BR-07, BR-08

Inject controlled faults with recovery mechanisms in the Lab.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Tester starts simulation |
| Pre-Condition | Authorized Lab and cleanup ready |
| Post-Condition | S1–S4, S6, S8 have scripts/scenarios and verified recovery. |

b. Flowchart – Main Processing Flow

![FC-40-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-40-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-40-activity](../03-Business-Analysis/Activity-Diagram/FC-40-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| scenario_id | string | Scenario ID |
| target | string | Target |
| timeout | duration | Timeout |
| cleanup | string | Cleanup script |

Processing Rule: Run only authorized fault injections in Lab with timeouts and cleanup.

BRL-40-01: Never inject faults on production

e. Acceptance Criteria: S1–S4, S6, S8 have scripts/scenarios and verified recovery.

Acceptance Criteria: S1–S4, S6, S8 have scripts/scenarios and verified recovery.

#### FC-41 – Experiment Tracking | P0 | BR-07

Store run ID, scenario, config version, timestamps, and ground truth.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Experiment run starts |
| Pre-Condition | Finalized scenario exists |
| Post-Condition | Each run has a unique ID; missing timestamps are flagged. |

b. Flowchart – Main Processing Flow

![FC-41-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-41-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-41-activity](../03-Business-Analysis/Activity-Diagram/FC-41-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| run_id | string | Run ID |
| scenario_id | string | Scenario |
| config_version | string | Config version |
| timestamps | map | Timestamps |
| ground_truth | object | Ground truth |

Processing Rule: Persist ground truth, config versions, and UTC measurement timestamps.

BRL-41-01: Never alter timestamps to inflate KPIs

e. Acceptance Criteria: Each run has a unique ID; missing timestamps are flagged.

Acceptance Criteria: Each run has a unique ID; missing timestamps are flagged.

#### FC-42 – KPI Calculation | P0 | BR-07

Calculate detection, notification, recovery latencies, and detection rate.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Experiment run ends |
| Pre-Condition | Synchronized timestamps available |
| Post-Condition | Matches manual calculation; distinguishes webhook receipt from user read. |

b. Flowchart – Main Processing Flow

![FC-42-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-42-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-42-activity](../03-Business-Analysis/Activity-Diagram/FC-42-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| t_inject | datetime | Fault injection time |
| t_firing | datetime | Firing time |
| t_notify | datetime | Notification receipt time |
| t_restore | datetime | Recovery time |
| t_resolved | datetime | Resolved time |

Processing Rule: Compute deltas between valid timestamps; never replace missing values with 0.

BRL-42-01: Do not replace missing values with 0

e. Acceptance Criteria: Matches manual calculation; distinguishes webhook receipt from user read.

Acceptance Criteria: Matches manual calculation; distinguishes webhook receipt from user read.

#### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07

Compare notification counts before/after and verify no critical incidents are missed.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Two comparison runs available |
| Pre-Condition | Same scenario and window |
| Post-Condition | Before/after counts and reduction ratio computed; zero denominator recorded as N/A. |

b. Flowchart – Main Processing Flow

![FC-43-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-43-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-43-activity](../03-Business-Analysis/Activity-Diagram/FC-43-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| baseline_count | integer | Baseline notification count |
| proposed_count | integer | Post-processing count |
| missed_incidents | integer | Missed incidents |

Processing Rule: Compare across identical scenarios and windows; check for missed incidents.

BRL-43-01: Notification reduction must not mask critical incidents

e. Acceptance Criteria: Before/after counts and reduction ratio computed; zero denominator recorded as N/A.

Acceptance Criteria: Before/after counts and reduction ratio computed; zero denominator recorded as N/A.

#### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07

Evaluate Incident grouping, root cause, and impact against ground truth.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Correlation run completes |
| Pre-Condition | Independent ground truth exists |
| Post-Condition | Outputs true/false breakdown and impact precision/recall. |

b. Flowchart – Main Processing Flow

![FC-44-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-44-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-44-activity](../03-Business-Analysis/Activity-Diagram/FC-44-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| predicted_incidents | list | Predicted incidents |
| ground_truth | list | Ground truth |
| predicted_impact | list | Predicted impact |

Processing Rule: Compare predicted groups, root cause, and impact set against ground truth.

BRL-44-01: Never use predictions as ground truth

e. Acceptance Criteria: Outputs true/false breakdown and impact precision/recall.

Acceptance Criteria: Outputs true/false breakdown and impact precision/recall.

#### FC-45 – Experiment Report | P0 | BR-07, BR-08

Export experiment results stating limitations and reproduction conditions.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Tester requests export |
| Pre-Condition | Experiment data exists |
| Post-Condition | Another person can reproduce measurements from the evidence. |

b. Flowchart – Main Processing Flow

![FC-45-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-45-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-45-activity](../03-Business-Analysis/Activity-Diagram/FC-45-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| run_ids | list | Run IDs |
| kpi | object | KPI metrics |
| versions | map | Component versions |
| report | document | Report |

Processing Rule: Export CSV/reports including configs, limitations, and failed runs.

BRL-45-01: Do not omit failed runs without explanation

e. Acceptance Criteria: Another person can reproduce measurements from the evidence.

Acceptance Criteria: Another person can reproduce measurements from the evidence.

#### 3.5.4. Data Flow Diagram (DFD)

![3.5.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.5.4-dfd.png)

#### 3.5.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Record ground truth, inject fault, observe, recover, compute KPIs, and export report. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.5.6. Interactive Event Flow Handling

Success flow: Fault script → Lab → IMS → Experiment store → KPI. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.6. Extensions

#### 3.6.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Extensions – Discover Endpoints within authorized network ranges; discovery does not imply Metrics are collected. |
| Actors | Administrator, Operator |
| Trigger | Approved extension activation |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

#### 3.6.2. Screen Flow

![3.6.2-luong-man-hinh](../04-UI-UX/Wireframe/3.6.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

#### 3.6.3. Detailed Screen / Configuration Component Descriptions

#### FC-46 – Auto Discovery | P1 | BR-17

Discover Endpoints within authorized network ranges; discovery does not imply Metrics collection.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator runs discovery |
| Pre-Condition | Allowlist and permissions configured |
| Post-Condition | Never scans outside allowlist; discovery does not imply successful scrape. |

b. Flowchart – Main Processing Flow

![FC-46-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-46-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-46-activity](../03-Business-Analysis/Activity-Diagram/FC-46-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| cidr | string | Authorized CIDR range |
| endpoint | URL | Endpoint URL |
| scan_rate | number | Scan rate limit |

Processing Rule: Discover only within the allowlist; enforce scan rate limits.

BRL-46-01: Do not scan outside permitted network ranges

e. Acceptance Criteria: Never scans outside allowlist; discovery does not imply successful scrape.

Acceptance Criteria: Never scans outside allowlist; discovery does not imply successful scrape.

#### FC-47 – Auto Registration | P1 | BR-17

Verify Exporters, deduplicate, and update valid Targets in Prometheus.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Candidate verified |
| Pre-Condition | FC-46 results and authorization exist |
| Post-Condition | Valid target added; failures do not break existing config. |

b. Flowchart – Main Processing Flow

![FC-47-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-47-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-47-activity](../03-Business-Analysis/Activity-Diagram/FC-47-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| candidate | object | Candidate |
| host_id | string | Host ID |
| labels | map | Labels |

Processing Rule: Verify exporter, deduplicate, and validate authorization before updating.

BRL-47-01: Discovery does not imply successful registration

e. Acceptance Criteria: Valid target added; failures do not break existing config.

Acceptance Criteria: Valid target added; failures do not break existing config.

#### FC-48 – Automated Exporter Deployment | P1 | BR-18

Experiment with automated Exporter installation/configuration via authorized admin tools.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator triggers deployment |
| Pre-Condition | Host admin privileges granted |
| Post-Condition | Installs exporter on test Host and verifies scrape. |

b. Flowchart – Main Processing Flow

![FC-48-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-48-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-48-activity](../03-Business-Analysis/Activity-Diagram/FC-48-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| inventory | list | Host inventory |
| credential_ref | secret_ref | Secret reference |
| exporter_version | string | Exporter version |

Processing Rule: Use authorized admin tools; never store secrets in the repo.

BRL-48-01: Never store credentials in the repository

e. Acceptance Criteria: Installs exporter on test Host and verifies scrape.

Acceptance Criteria: Installs exporter on test Host and verifies scrape.

#### FC-49 – Cloud Monitoring Integration | P1 | BR-18

Trial Cloud VM monitoring with cost and access controls.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Team decides to trial Cloud |
| Pre-Condition | Approved account and budget available |
| Post-Condition | Collects Cloud VM metrics if deployed; does not claim real DC. |

b. Flowchart – Main Processing Flow

![FC-49-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-49-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-49-activity](../03-Business-Analysis/Activity-Diagram/FC-49-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| cloud_vm | string | Cloud VM |
| budget | number | Budget limit |
| access | config | Access config |
| metrics | list | Metrics |

Processing Rule: Enforce budget limits, secure endpoints, and tear down resources after testing.

BRL-49-01: Do not expose exporters publicly without protection

e. Acceptance Criteria: Collects Cloud VM metrics if deployed; does not claim real DC.

Acceptance Criteria: Collects Cloud VM metrics if deployed; does not claim real DC.

#### FC-50 – ML-Based Anomaly Detection | P1 | BR-19

Trial Isolation Forest or suitable ML methods and compare against baseline.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Team runs ML trial |
| Pre-Condition | Dataset and baseline methods available |
| Post-Condition | Reports using the same KPIs as FC-38. |

b. Flowchart – Main Processing Flow

![FC-50-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-50-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-50-activity](../03-Business-Analysis/Activity-Diagram/FC-50-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| features | list | Features |
| model_version | string | Model version |
| train_test | range | Train/test split |
| score | number | Score |

Processing Rule: Trial Isolation Forest; separate train/test splits and compare with baseline.

BRL-50-01: Never use test data to fit scalers or models

e. Acceptance Criteria: Reports using the same KPIs as FC-38.

Acceptance Criteria: Reports using the same KPIs as FC-38.

#### FC-51 – AI Incident Assistant | P2 | BR-20

Summarize incident evidence and propose verifiable remediation steps without auto-executing.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Operator requests assistance |
| Pre-Condition | Incident and read access exist |
| Post-Condition | Recommendations verified by operator. |

b. Flowchart – Main Processing Flow

![FC-51-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-51-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-51-activity](../03-Business-Analysis/Activity-Diagram/FC-51-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| evidence | list | Evidence |
| summary | text | Summary |
| recommendation | text | Recommendation |

Processing Rule: Summarize evidence, state missing data; do not auto-execute fixes.

BRL-51-01: Do not automatically execute remediation actions

e. Acceptance Criteria: Recommendations verified by operator.

Acceptance Criteria: Recommendations verified by operator.

#### FC-52 – Telegram Notification | P2 | BR-20

Send firing and resolved notifications via Telegram if configured.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Alert eligible for Telegram notification |
| Pre-Condition | Bot and authorized channel configured |
| Post-Condition | Test message reaches target channel without leaking token. |

b. Flowchart – Main Processing Flow

![FC-52-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-52-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows

![FC-52-activity](../03-Business-Analysis/Activity-Diagram/FC-52-activity.png)

d. Data Specification and Mapping

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| bot_token | secret | Bot secret token |
| chat_id | string | Target chat ID |
| alert | object | Alert payload |
| send_status | enum | Delivery status |

Processing Rule: Send firing/resolved messages via configured Telegram channel; log errors.

BRL-52-01: Never expose bot tokens in logs

e. Acceptance Criteria: Test message reaches target channel without leaking token.

Acceptance Criteria: Test message reaches target channel without leaking token.

#### 3.6.4. Data Flow Diagram (DFD)

![3.6.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.6.4-dfd.png)

#### 3.6.5. Data Flow Description

| Step | Actor / Source | System Processing |
| --- | --- | --- |
| 1 | Actor or automated schedule | Receive input and validate permissions/configuration. |
| 2 | Relevant data sources | Activate only if approved; verify permissions, handle errors, and store results. |
| 3 | Target system | Persist results, status, and timestamps; display if UI is present. |

#### 3.6.6. Interactive Event Flow Handling

Success flow: Authorized source → extension module → output. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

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

### 5.2. Traceability Matrix BR – FC

| BR | Requirement | Priority | Related FCs |
| --- | --- | --- | --- |
| BR-01 | Centralized monitoring of multiple hosts and services | P0 | FC-01, FC-02, FC-08, FC-09, FC-13 |
| BR-02 | Provide resource metrics and trends | P0 | FC-03, FC-04, FC-05, FC-06, FC-07, FC-11, FC-13, FC-16 |
| BR-03 | Detect service outages | P0 | FC-08, FC-10, FC-14 |
| BR-04 | Classify and send alerts | P0 | FC-19, FC-20, FC-21, FC-39 |
| BR-05 | Store alert and recovery history | P0 | FC-22, FC-23 |
| BR-06 | Support incident analysis and handling | P0 | FC-17 |
| BR-07 | Simulate faults and evaluate KPIs | P0 | FC-40, FC-41, FC-42, FC-43, FC-44, FC-45 |
| BR-08 | Reproducible environment | P0 | FC-01, FC-40, FC-45 |
| BR-09 | Monitor the Monitoring Stack | P0 | FC-11, FC-15, FC-28 |
| BR-10 | Detect IMS failures from an independent component | P0 | FC-29 |
| BR-11 | Correlate alerts | P0 | FC-31, FC-32, FC-44 |
| BR-12 | Identify suspected root cause and impact | P0 | FC-17, FC-33, FC-34, FC-44 |
| BR-13 | Reduce redundant alerts | P0 | FC-24, FC-25, FC-26, FC-27, FC-43 |
| BR-14 | Compare anomaly detection methods | P0 | FC-35, FC-36, FC-37, FC-38, FC-39 |
| BR-15 | Model Host, Container, and Service relationships | P0 | FC-12, FC-18, FC-30 |
| BR-16 | Research Server, Cloud, and DC modeling | P0 | FC-12, FC-30 |
| BR-17 | Auto-discover and register hosts | P1 | FC-46, FC-47 |
| BR-18 | Cloud integration and bulk Exporter deployment | P1 | FC-48, FC-49 |
| BR-19 | Apply Machine Learning | P1 | FC-50 |
| BR-20 | AI Assistant and Telegram | P2 | FC-51, FC-52 |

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
