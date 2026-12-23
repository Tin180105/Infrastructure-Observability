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

## Screen Flows (Sections 3.1.2 – 3.6.2)

### 3.1.2. Screen Flow
![3.1.2-luong-man-hinh](./Wireframe/3.1.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

### 3.2.2. Screen Flow
![3.2.2-luong-man-hinh](./Wireframe/3.2.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

### 3.3.2. Screen Flow
![3.3.2-luong-man-hinh](./Wireframe/3.3.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

### 3.4.2. Screen Flow
![3.4.2-luong-man-hinh](./Wireframe/3.4.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

### 3.5.2. Screen Flow
![3.5.2-luong-man-hinh](./Wireframe/3.5.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

### 3.6.2. Screen Flow
![3.6.2-luong-man-hinh](./Wireframe/3.6.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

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

![3.2.2-luong-man-hinh](./Wireframe/3.2.2-luong-man-hinh.png)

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
