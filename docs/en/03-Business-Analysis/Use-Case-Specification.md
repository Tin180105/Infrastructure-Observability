## 3.1. Infrastructure Monitoring

### 3.1.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Infrastructure Monitoring – Declare authorized Endpoint addresses and host labels; verify scrape availability. |
| Actors | Administrator, Prometheus |
| Trigger | Configuration update or scrape interval |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

3.1.2. Screen Flow


![3.1.2-luong-man-hinh](../04-UI-UX/Wireframe/3.1.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

3.1.3. Detailed Screen / Configuration Component Descriptions

### FC-01 – Host Registration | P0 | BR-01, BR-08

Declare authorized Endpoint addresses and host labels; verify scrape capability.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator registers Host |
| Pre-Condition | Admin privileges and authorized endpoint |
| Post-Condition | Valid target appears in Prometheus; failed target reports reason without overwriting valid config. |

b. Flowchart – Main Processing Flow


![FC-01-flowchart](./Business-Process/flowcharts/FC-01-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-01-activity](./Activity-Diagram/FC-01-activity.png)




e. Acceptance Criteria: Valid target appears in Prometheus; failed target reports reason without overwriting valid config.

Acceptance Criteria: Valid target appears in Prometheus; failed target reports reason without overwriting valid config.

### FC-02 – Multi-Host Monitoring | P0 | BR-01

Collect simultaneously from at least two Hosts; distinguish data by instance and labels.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Scrape interval elapsed |
| Pre-Condition | At least two targets registered |
| Post-Condition | Both Hosts report independent data; stopping one Host does not drop the other Host's data. |

b. Flowchart – Main Processing Flow


![FC-02-flowchart](./Business-Process/flowcharts/FC-02-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-02-activity](./Activity-Diagram/FC-02-activity.png)




e. Acceptance Criteria: Both Hosts report independent data; stopping one Host does not drop the other Host's data.

Acceptance Criteria: Both Hosts report independent data; stopping one Host does not drop the other Host's data.

### FC-03 – CPU Monitoring | P0 | BR-02

Display CPU utilization over time for overload detection.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New CPU sample or dashboard query |
| Pre-Condition | Node Exporter provides CPU data |
| Post-Condition | Increasing Lab CPU load raises the chart; missing samples display `No data`. |

b. Flowchart – Main Processing Flow


![FC-03-flowchart](./Business-Process/flowcharts/FC-03-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-03-activity](./Activity-Diagram/FC-03-activity.png)




e. Acceptance Criteria: Increasing Lab CPU load raises the chart; missing samples display `No data`.

Acceptance Criteria: Increasing Lab CPU load raises the chart; missing samples display `No data`.

### FC-04 – RAM Monitoring | P0 | BR-02

Monitor used and available memory, identifying upward trends.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New RAM sample available |
| Pre-Condition | Both metrics present for the same host |
| Post-Condition | Matches `free` command; missing samples are not coerced to 0. |

b. Flowchart – Main Processing Flow


![FC-04-flowchart](./Business-Process/flowcharts/FC-04-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-04-activity](./Activity-Diagram/FC-04-activity.png)




e. Acceptance Criteria: Matches `free` command; missing samples are not coerced to 0.

Acceptance Criteria: Matches `free` command; missing samples are not coerced to 0.

### FC-05 – Disk Monitoring | P0 | BR-02

Monitor filesystem capacity and usage percentage; exclude unsuitable mounts.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New filesystem sample available |
| Pre-Condition | Mountpoint in monitored list |
| Post-Condition | Creating a test file on Lab mount increases usage; zero-size denominators are excluded. |

b. Flowchart – Main Processing Flow


![FC-05-flowchart](./Business-Process/flowcharts/FC-05-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-05-activity](./Activity-Diagram/FC-05-activity.png)




e. Acceptance Criteria: Creating a test file on Lab mount increases usage; zero-size denominators are excluded.

Acceptance Criteria: Creating a test file on Lab mount increases usage; zero-size denominators are excluded.

### FC-06 – Network Monitoring | P0 | BR-02

Monitor receive/transmit rates and traffic trends per interface.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New network sample available |
| Pre-Condition | Interface is monitored |
| Post-Condition | Generate test traffic; do not confuse cumulative counters with transfer rate. |

b. Flowchart – Main Processing Flow


![FC-06-flowchart](./Business-Process/flowcharts/FC-06-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-06-activity](./Activity-Diagram/FC-06-activity.png)




e. Acceptance Criteria: Generate test traffic; do not confuse cumulative counters with transfer rate.

Acceptance Criteria: Generate test traffic; do not confuse cumulative counters with transfer rate.

### FC-07 – Uptime Monitoring | P0 | BR-02

Display time elapsed since Host boot to detect restarts.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Uptime query executed |
| Pre-Condition | Boot time metric available |
| Post-Condition | Rebooting Host resets uptime lower; missing data reports unknown. |

b. Flowchart – Main Processing Flow


![FC-07-flowchart](./Business-Process/flowcharts/FC-07-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-07-activity](./Activity-Diagram/FC-07-activity.png)




e. Acceptance Criteria: Rebooting Host resets uptime lower; missing data reports unknown.

Acceptance Criteria: Rebooting Host resets uptime lower; missing data reports unknown.

### FC-08 – Host Availability | P0 | BR-01, BR-03

Monitor scrape and probe status; distinguish lost Exporter from Host shutdown.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Check interval elapsed |
| Pre-Condition | Target and probe configured |
| Post-Condition | Stopping exporter reports collection failure without concluding Host is down. |

b. Flowchart – Main Processing Flow


![FC-08-flowchart](./Business-Process/flowcharts/FC-08-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-08-activity](./Activity-Diagram/FC-08-activity.png)




e. Acceptance Criteria: Stopping exporter reports collection failure without concluding Host is down.

Acceptance Criteria: Stopping exporter reports collection failure without concluding Host is down.

### FC-09 – Container Monitoring | P0 | BR-01

Collect CPU, RAM, and Container status via appropriate Metrics sources.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New cAdvisor sample available |
| Pre-Condition | cAdvisor active and inventory present |
| Post-Condition | Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported. |

b. Flowchart – Main Processing Flow


![FC-09-flowchart](./Business-Process/flowcharts/FC-09-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-09-activity](./Activity-Diagram/FC-09-activity.png)




e. Acceptance Criteria: Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported.

Acceptance Criteria: Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported.

### FC-10 – Service Monitoring | P0 | BR-03

Check HTTP/API Endpoints, probe status, and response latency.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Probe interval elapsed |
| Pre-Condition | Blackbox module and valid endpoint configured |
| Post-Condition | Failing endpoint yields probe failure; response duration includes units. |

b. Flowchart – Main Processing Flow


![FC-10-flowchart](./Business-Process/flowcharts/FC-10-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-10-activity](./Activity-Diagram/FC-10-activity.png)




e. Acceptance Criteria: Failing endpoint yields probe failure; response duration includes units.

Acceptance Criteria: Failing endpoint yields probe failure; response duration includes units.

### FC-11 – Data Freshness | P0 | BR-02, BR-09

Detect stale or non-updating data samples; never substitute missing values with 0.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Evaluation interval elapsed |
| Pre-Condition | Expected series list configured |
| Post-Condition | Stopping scrape past limit yields `stale`/`no data` status. |

b. Flowchart – Main Processing Flow


![FC-11-flowchart](./Business-Process/flowcharts/FC-11-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-11-activity](./Activity-Diagram/FC-11-activity.png)




e. Acceptance Criteria: Stopping scrape past limit yields `stale`/`no data` status.

Acceptance Criteria: Stopping scrape past limit yields `stale`/`no data` status.

### FC-12 – Host Grouping | P0 | BR-15, BR-16

Tag environment, Zone, Rack, Host, and Service labels for filtering and dependency analysis.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator updates topology |
| Pre-Condition | Verified inventory exists |
| Post-Condition | Filtering by rack/host returns the exact matching targets. |

b. Flowchart – Main Processing Flow


![FC-12-flowchart](./Business-Process/flowcharts/FC-12-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-12-activity](./Activity-Diagram/FC-12-activity.png)




e. Acceptance Criteria: Filtering by rack/host returns the exact matching targets.

Acceptance Criteria: Filtering by rack/host returns the exact matching targets.






## 3.2. Dashboard

### 3.2.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Dashboard – Display Host overview, host filters, CPU/RAM/Disk/Network/Uptime, and status. |
| Actors | Operator, Viewer, Grafana |
| Trigger | Dashboard open or refresh |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

3.2.2. Screen Flow


![3.2.2-luong-man-hinh](../04-UI-UX/Wireframe/3.2.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

3.2.3. Detailed Screen / Configuration Component Descriptions

### FC-13 – Host Dashboard | P0 | BR-01, BR-02

Display Host overview, host filters, CPU/RAM/Disk/Network/Uptime, and status.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens Host Dashboard |
| Pre-Condition | Grafana has Prometheus datasource |
| Post-Condition | Selecting `Host-02` does not display `Host-01` series. |

b. Flowchart – Main Processing Flow


![FC-13-flowchart](./Business-Process/flowcharts/FC-13-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-13-activity](./Activity-Diagram/FC-13-activity.png)




e. Acceptance Criteria: Selecting `Host-02` does not display `Host-01` series.

Acceptance Criteria: Selecting `Host-02` does not display `Host-01` series.

### FC-14 – Service Dashboard | P0 | BR-03

Display service status, response latency, and Container resources.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens Service Dashboard |
| Pre-Condition | Probe and cAdvisor data available |
| Post-Condition | Stopping API shows probe failure even while Host remains up. |

b. Flowchart – Main Processing Flow


![FC-14-flowchart](./Business-Process/flowcharts/FC-14-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-14-activity](./Activity-Diagram/FC-14-activity.png)




e. Acceptance Criteria: Stopping API shows probe failure even while Host remains up.

Acceptance Criteria: Stopping API shows probe failure even while Host remains up.

### FC-15 – Self-Monitoring Dashboard | P0 | BR-09

Display status of Prometheus, Grafana, Alertmanager, Targets, and collection errors.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens Stack Dashboard |
| Pre-Condition | Self-monitoring data available |
| Post-Condition | Stopping Alertmanager triggers appropriate panel/Watchdog error status. |

b. Flowchart – Main Processing Flow


![FC-15-flowchart](./Business-Process/flowcharts/FC-15-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-15-activity](./Activity-Diagram/FC-15-activity.png)




e. Acceptance Criteria: Stopping Alertmanager triggers appropriate panel/Watchdog error status.

Acceptance Criteria: Stopping Alertmanager triggers appropriate panel/Watchdog error status.

### FC-16 – Historical Metrics | P0 | BR-02

Allow selecting time ranges to inspect trends and correlate incidents.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User selects time range |
| Pre-Condition | Datasource retains historical data |
| Post-Condition | Range covering fault shows anomaly; outside retention reports missing data. |

b. Flowchart – Main Processing Flow


![FC-16-flowchart](./Business-Process/flowcharts/FC-16-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-16-activity](./Activity-Diagram/FC-16-activity.png)




e. Acceptance Criteria: Range covering fault shows anomaly; outside retention reports missing data.

Acceptance Criteria: Range covering fault shows anomaly; outside retention reports missing data.

### FC-17 – Incident Visualization | P0 | BR-06, BR-12

Display Incident, related alerts, suspected root cause, and impact scope.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Operator opens Incident |
| Pre-Condition | Backend has persisted results |
| Post-Condition | S6 displays Incident and raw alerts without claiming absolute RCA. |

b. Flowchart – Main Processing Flow


![FC-17-flowchart](./Business-Process/flowcharts/FC-17-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-17-activity](./Activity-Diagram/FC-17-activity.png)




e. Acceptance Criteria: S6 displays Incident and raw alerts without claiming absolute RCA.

Acceptance Criteria: S6 displays Incident and raw alerts without claiming absolute RCA.

### FC-18 – Topology Visualization | P1 | BR-15

Visualize dependency nodes and edges across Host, VM, and Service.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | User opens topology view |
| Pre-Condition | Validated graph exists |
| Post-Condition | Graph matches declared data without inferring edges. |

b. Flowchart – Main Processing Flow


![FC-18-flowchart](./Business-Process/flowcharts/FC-18-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-18-activity](./Activity-Diagram/FC-18-activity.png)




e. Acceptance Criteria: Graph matches declared data without inferring edges.

Acceptance Criteria: Graph matches declared data without inferring edges.






## 3.3. Alerting

### 3.3.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Alerting – Configure expressions, thresholds, and confirmation durations; test before applying. |
| Actors | Administrator, Alertmanager, Operator |
| Trigger | Rule evaluation / webhook |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

3.3.2. Screen Flow


![3.3.2-luong-man-hinh](../04-UI-UX/Wireframe/3.3.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

3.3.3. Detailed Screen / Configuration Component Descriptions

### FC-19 – Alert Rules | P0 | BR-04

Configure expressions, thresholds, and confirmation durations; test prior to applying.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator configures rule |
| Pre-Condition | Metric exists and config permissions granted |
| Post-Condition | Valid rule fires per conditions; invalid rule is rejected. |

b. Flowchart – Main Processing Flow


![FC-19-flowchart](./Business-Process/flowcharts/FC-19-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-19-activity](./Activity-Diagram/FC-19-activity.png)




e. Acceptance Criteria: Valid rule fires per conditions; invalid rule is rejected.

Acceptance Criteria: Valid rule fires per conditions; invalid rule is rejected.

### FC-20 – Alert Severity | P0 | BR-04

Classify Warning/Critical severity per agreed rules.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Rule triggers alert |
| Pre-Condition | Severity policy defined |
| Post-Condition | Alert carries configured severity. |

b. Flowchart – Main Processing Flow


![FC-20-flowchart](./Business-Process/flowcharts/FC-20-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-20-activity](./Activity-Diagram/FC-20-activity.png)




e. Acceptance Criteria: Alert carries configured severity.

Acceptance Criteria: Alert carries configured severity.

### FC-21 – Alert Notification | P0 | BR-04

Deliver notifications to configured receivers and record delivery outcomes.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Alertmanager receives eligible alert |
| Pre-Condition | Route and receiver configured |
| Post-Condition | Webhook receives payload; delivery failures are not counted as successes. |

b. Flowchart – Main Processing Flow


![FC-21-flowchart](./Business-Process/flowcharts/FC-21-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-21-activity](./Activity-Diagram/FC-21-activity.png)




e. Acceptance Criteria: Webhook receives payload; delivery failures are not counted as successes.

Acceptance Criteria: Webhook receives payload; delivery failures are not counted as successes.

### FC-22 – Alert History | P0 | BR-05

Store firing/resolved events, labels, timestamps, and Incident links for traceability.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Backend receives webhook |
| Pre-Condition | Valid payload |
| Post-Condition | Re-delivering the same event creates no duplicates; firing/resolved history remains traceable. |

b. Flowchart – Main Processing Flow


![FC-22-flowchart](./Business-Process/flowcharts/FC-22-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-22-activity](./Activity-Diagram/FC-22-activity.png)




e. Acceptance Criteria: Re-delivering the same event creates no duplicates; firing/resolved history remains traceable.

Acceptance Criteria: Re-delivering the same event creates no duplicates; firing/resolved history remains traceable.

### FC-23 – Recovery Detection | P0 | BR-05

Record when alert conditions clear and verify against actual recovery.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Rule condition clears |
| Pre-Condition | Alert is currently firing |
| Post-Condition | Recovering service records `resolved` and computes delay if timestamps exist. |

b. Flowchart – Main Processing Flow


![FC-23-flowchart](./Business-Process/flowcharts/FC-23-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-23-activity](./Activity-Diagram/FC-23-activity.png)




e. Acceptance Criteria: Recovering service records `resolved` and computes delay if timestamps exist.

Acceptance Criteria: Recovering service records `resolved` and computes delay if timestamps exist.

### FC-24 – Alert Grouping | P0 | BR-13

Group notifications by labels and context while preserving component alerts.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Alertmanager receives alert |
| Pre-Condition | Grouping configured |
| Post-Condition | Matching alerts are bundled into one notification per config. |

b. Flowchart – Main Processing Flow


![FC-24-flowchart](./Business-Process/flowcharts/FC-24-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-24-activity](./Activity-Diagram/FC-24-activity.png)




e. Acceptance Criteria: Matching alerts are bundled into one notification per config.

Acceptance Criteria: Matching alerts are bundled into one notification per config.

### FC-25 – Alert Deduplication | P0 | BR-13

Suppress re-sending unchanged alerts per configured repeat policies.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Unchanged alert re-evaluated |
| Pre-Condition | Repeat policy configured |
| Post-Condition | Unchanged alerts are not resent outside policy intervals. |

b. Flowchart – Main Processing Flow


![FC-25-flowchart](./Business-Process/flowcharts/FC-25-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-25-activity](./Activity-Diagram/FC-25-activity.png)




e. Acceptance Criteria: Unchanged alerts are not resent outside policy intervals.

Acceptance Criteria: Unchanged alerts are not resent outside policy intervals.

### FC-26 – Alert Inhibition | P0 | BR-13

Suppress symptom notifications when a matching root-cause alert is active.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Root-cause and symptom alerts active |
| Pre-Condition | Valid inhibition rule |
| Post-Condition | Failing Host suppresses dependent notifications; other Hosts remain unaffected. |

b. Flowchart – Main Processing Flow


![FC-26-flowchart](./Business-Process/flowcharts/FC-26-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-26-activity](./Activity-Diagram/FC-26-activity.png)




e. Acceptance Criteria: Failing Host suppresses dependent notifications; other Hosts remain unaffected.

Acceptance Criteria: Failing Host suppresses dependent notifications; other Hosts remain unaffected.

### FC-27 – Alert Stability | P0 | BR-13

Use appropriate confirmation windows and recovery criteria to reduce flapping.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Rule evaluated |
| Pre-Condition | Evaluation interval configured |
| Post-Condition | S4 does not fire if spike is shorter than `for`; sustained faults still fire. |

b. Flowchart – Main Processing Flow


![FC-27-flowchart](./Business-Process/flowcharts/FC-27-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-27-activity](./Activity-Diagram/FC-27-activity.png)




e. Acceptance Criteria: S4 does not fire if spike is shorter than `for`; sustained faults still fire.

Acceptance Criteria: S4 does not fire if spike is shorter than `for`; sustained faults still fire.






## 3.4. Advanced Research

### 3.4.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Advanced Research – Monitor each Stack component, scrape status, and notification delivery path. |
| Actors | Backend, Watchdog, Operator, Administrator |
| Trigger | Webhook, analysis schedule, or independent probe |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

3.4.2. Screen Flow


![3.4.2-luong-man-hinh](../04-UI-UX/Wireframe/3.4.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

3.4.3. Detailed Screen / Configuration Component Descriptions

### FC-28 – Self-Monitoring | P0 | BR-09

Monitor each Stack component, scrape status, and notification delivery path.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Self-monitoring schedule elapsed |
| Pre-Condition | Stack endpoints and delivery path check configured |
| Post-Condition | Stopping each component detects the exact unavailable part. |

b. Flowchart – Main Processing Flow


![FC-28-flowchart](./Business-Process/flowcharts/FC-28-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-28-activity](./Activity-Diagram/FC-28-activity.png)




e. Acceptance Criteria: Stopping each component detects the exact unavailable part.

Acceptance Criteria: Stopping each component detects the exact unavailable part.

### FC-29 – Independent Watchdog | P0 | BR-10

Probe IMS from an independent environment and alert via a channel independent of IMS.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Watchdog schedule elapsed |
| Pre-Condition | Watchdog runs outside IMS failure domain |
| Post-Condition | Stopping main Stack still produces out-of-band alerts. |

b. Flowchart – Main Processing Flow


![FC-29-flowchart](./Business-Process/flowcharts/FC-29-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-29-activity](./Activity-Diagram/FC-29-activity.png)




e. Acceptance Criteria: Stopping main Stack still produces out-of-band alerts.

Acceptance Criteria: Stopping main Stack still produces out-of-band alerts.

### FC-30 – Dependency Management | P0 | BR-15, BR-16

Store Host–VM–Container–Service relationships for incident analysis.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator inputs topology |
| Pre-Condition | Valid inventory exists |
| Post-Condition | API depends on DB; dependency path across two Hosts is queryable. |

b. Flowchart – Main Processing Flow


![FC-30-flowchart](./Business-Process/flowcharts/FC-30-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-30-activity](./Activity-Diagram/FC-30-activity.png)




e. Acceptance Criteria: API depends on DB; dependency path across two Hosts is queryable.

Acceptance Criteria: API depends on DB; dependency path across two Hosts is queryable.

### FC-31 – Alert Correlation | P0 | BR-11

Correlate alerts by time, labels, and dependency relations; preserve evidence.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Backend receives valid alert |
| Pre-Condition | History and topology available |
| Post-Condition | S6 groups related alerts; two independent Hosts are not merged by time alone. |

b. Flowchart – Main Processing Flow


![FC-31-flowchart](./Business-Process/flowcharts/FC-31-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-31-activity](./Activity-Diagram/FC-31-activity.png)




e. Acceptance Criteria: S6 groups related alerts; two independent Hosts are not merged by time alone.

Acceptance Criteria: S6 groups related alerts; two independent Hosts are not merged by time alone.

### FC-32 – Incident Grouping | P0 | BR-11

Create an Incident with a unique ID, alert list, and lifecycle state.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Correlation output available |
| Pre-Condition | Alert persisted |
| Post-Condition | Repeated alert creates no duplicate Incident; state history preserved. |

b. Flowchart – Main Processing Flow


![FC-32-flowchart](./Business-Process/flowcharts/FC-32-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-32-activity](./Activity-Diagram/FC-32-activity.png)




e. Acceptance Criteria: Repeated alert creates no duplicate Incident; state history preserved.

Acceptance Criteria: Repeated alert creates no duplicate Incident; state history preserved.

### FC-33 – Root Cause Analysis | P0 | BR-12

Propose suspected root causes from graph and evidence without absolute claims.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Incident updated |
| Pre-Condition | Alerts and dependency graph available |
| Post-Condition | DB failure with evidence ranks DB as candidate without claiming physical causes. |

b. Flowchart – Main Processing Flow


![FC-33-flowchart](./Business-Process/flowcharts/FC-33-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-33-activity](./Activity-Diagram/FC-33-activity.png)




e. Acceptance Criteria: DB failure with evidence ranks DB as candidate without claiming physical causes.

Acceptance Criteria: DB failure with evidence ranks DB as candidate without claiming physical causes.

### FC-34 – Impact Analysis | P0 | BR-12

Determine direct/indirect impact; distinguish at-risk vs confirmed impact.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | RCA candidate identified |
| Pre-Condition | Valid graph edges exist |
| Post-Condition | Distinguishes at-risk services from services confirmed failing. |

b. Flowchart – Main Processing Flow


![FC-34-flowchart](./Business-Process/flowcharts/FC-34-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-34-activity](./Activity-Diagram/FC-34-activity.png)




e. Acceptance Criteria: Distinguishes at-risk services from services confirmed failing.

Acceptance Criteria: Distinguishes at-risk services from services confirmed failing.

### FC-35 – Historical Baseline | P0 | BR-14

Build reference baselines from normal historical data over suitable windows.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Baseline build schedule elapsed |
| Pre-Condition | Sufficient historical samples available |
| Post-Condition | Reproducible baseline; insufficient samples report lack of data. |

b. Flowchart – Main Processing Flow


![FC-35-flowchart](./Business-Process/flowcharts/FC-35-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-35-activity](./Activity-Diagram/FC-35-activity.png)




e. Acceptance Criteria: Reproducible baseline; insufficient samples report lack of data.

Acceptance Criteria: Reproducible baseline; insufficient samples report lack of data.

### FC-36 – Anomaly Detection | P0 | BR-14

Detect points or intervals deviating from baseline; record anomaly events.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | New sample arrives |
| Pre-Condition | Valid baseline exists |
| Post-Condition | Labeled anomalous samples detected; anomalies not equated with incidents. |

b. Flowchart – Main Processing Flow


![FC-36-flowchart](./Business-Process/flowcharts/FC-36-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-36-activity](./Activity-Diagram/FC-36-activity.png)




e. Acceptance Criteria: Labeled anomalous samples detected; anomalies not equated with incidents.

Acceptance Criteria: Labeled anomalous samples detected; anomalies not equated with incidents.

### FC-37 – Predictive Monitoring | P1 | BR-14

Forecast threshold-crossing trends (e.g., Disk usage); evaluate forecast error.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Forecast run triggered |
| Pre-Condition | Suitable series available |
| Post-Condition | Outputs forecast and error on held-out data. |

b. Flowchart – Main Processing Flow


![FC-37-flowchart](./Business-Process/flowcharts/FC-37-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-37-activity](./Activity-Diagram/FC-37-activity.png)




e. Acceptance Criteria: Outputs forecast and error on held-out data.

Acceptance Criteria: Outputs forecast and error on held-out data.

### FC-38 – Algorithm Comparison | P0 | BR-14

Compare methods on identical labeled datasets and measurement conditions.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Team runs comparison experiment |
| Pre-Condition | At least two methods and labeled dataset available |
| Post-Condition | Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds. |

b. Flowchart – Main Processing Flow


![FC-38-flowchart](./Business-Process/flowcharts/FC-38-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-38-activity](./Activity-Diagram/FC-38-activity.png)




e. Acceptance Criteria: Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds.

Acceptance Criteria: Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds.

### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04

Convert anomaly detections into experimental alerts with labels, timestamps, and evidence; suppress repeats. Requires adding an integration Task.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | FC-36 detects anomaly |
| Pre-Condition | Experimental alert integration path configured |
| Post-Condition | An anomaly generates a traceable alert; integration Task to be finalized. |

b. Flowchart – Main Processing Flow


![FC-39-flowchart](./Business-Process/flowcharts/FC-39-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-39-activity](./Activity-Diagram/FC-39-activity.png)




e. Acceptance Criteria: An anomaly generates a traceable alert; integration Task to be finalized.

Acceptance Criteria: An anomaly generates a traceable alert; integration Task to be finalized.






## 3.5. Testing and Evaluation

### 3.5.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Testing and Evaluation – Inject controlled faults with recovery mechanisms in the Lab. |
| Actors | Testing Team, Administrator |
| Trigger | Authorized scenario execution |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

3.5.2. Screen Flow


![3.5.2-luong-man-hinh](../04-UI-UX/Wireframe/3.5.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

3.5.3. Detailed Screen / Configuration Component Descriptions

### FC-40 – Fault Simulation | P0 | BR-07, BR-08

Inject controlled faults with recovery mechanisms in the Lab.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Tester starts simulation |
| Pre-Condition | Authorized Lab and cleanup ready |
| Post-Condition | S1–S4, S6, S8 have scripts/scenarios and verified recovery. |

b. Flowchart – Main Processing Flow


![FC-40-flowchart](./Business-Process/flowcharts/FC-40-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-40-activity](./Activity-Diagram/FC-40-activity.png)




e. Acceptance Criteria: S1–S4, S6, S8 have scripts/scenarios and verified recovery.

Acceptance Criteria: S1–S4, S6, S8 have scripts/scenarios and verified recovery.

### FC-41 – Experiment Tracking | P0 | BR-07

Store run ID, scenario, config version, timestamps, and ground truth.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Experiment run starts |
| Pre-Condition | Finalized scenario exists |
| Post-Condition | Each run has a unique ID; missing timestamps are flagged. |

b. Flowchart – Main Processing Flow


![FC-41-flowchart](./Business-Process/flowcharts/FC-41-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-41-activity](./Activity-Diagram/FC-41-activity.png)




e. Acceptance Criteria: Each run has a unique ID; missing timestamps are flagged.

Acceptance Criteria: Each run has a unique ID; missing timestamps are flagged.

### FC-42 – KPI Calculation | P0 | BR-07

Calculate detection, notification, recovery latencies, and detection rate.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Experiment run ends |
| Pre-Condition | Synchronized timestamps available |
| Post-Condition | Matches manual calculation; distinguishes webhook receipt from user read. |

b. Flowchart – Main Processing Flow


![FC-42-flowchart](./Business-Process/flowcharts/FC-42-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-42-activity](./Activity-Diagram/FC-42-activity.png)




e. Acceptance Criteria: Matches manual calculation; distinguishes webhook receipt from user read.

Acceptance Criteria: Matches manual calculation; distinguishes webhook receipt from user read.

### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07

Compare notification counts before/after and verify no critical incidents are missed.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Two comparison runs available |
| Pre-Condition | Same scenario and window |
| Post-Condition | Before/after counts and reduction ratio computed; zero denominator recorded as N/A. |

b. Flowchart – Main Processing Flow


![FC-43-flowchart](./Business-Process/flowcharts/FC-43-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-43-activity](./Activity-Diagram/FC-43-activity.png)




e. Acceptance Criteria: Before/after counts and reduction ratio computed; zero denominator recorded as N/A.

Acceptance Criteria: Before/after counts and reduction ratio computed; zero denominator recorded as N/A.

### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07

Evaluate Incident grouping, root cause, and impact against ground truth.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Correlation run completes |
| Pre-Condition | Independent ground truth exists |
| Post-Condition | Outputs true/false breakdown and impact precision/recall. |

b. Flowchart – Main Processing Flow


![FC-44-flowchart](./Business-Process/flowcharts/FC-44-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-44-activity](./Activity-Diagram/FC-44-activity.png)




e. Acceptance Criteria: Outputs true/false breakdown and impact precision/recall.

Acceptance Criteria: Outputs true/false breakdown and impact precision/recall.

### FC-45 – Experiment Report | P0 | BR-07, BR-08

Export experiment results stating limitations and reproduction conditions.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Tester requests export |
| Pre-Condition | Experiment data exists |
| Post-Condition | Another person can reproduce measurements from the evidence. |

b. Flowchart – Main Processing Flow


![FC-45-flowchart](./Business-Process/flowcharts/FC-45-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-45-activity](./Activity-Diagram/FC-45-activity.png)




e. Acceptance Criteria: Another person can reproduce measurements from the evidence.

Acceptance Criteria: Another person can reproduce measurements from the evidence.






## 3.6. Extensions

### 3.6.1. General Functional Information

| Attribute | Specification |
| --- | --- |
| Purpose | Extensions – Discover Endpoints within authorized network ranges; discovery does not imply Metrics are collected. |
| Actors | Administrator, Operator |
| Trigger | Approved extension activation |
| Pre-Condition | Lab environment and relevant data sources are ready; appropriate permissions granted. |
| Post-Condition | Each FC output is recorded/displayed; error states are clearly distinguished from success. |

3.6.2. Screen Flow


![3.6.2-luong-man-hinh](../04-UI-UX/Wireframe/3.6.2-luong-man-hinh.png)

This is a proposed interaction flow; automated background processes do not have dedicated UI screens.

3.6.3. Detailed Screen / Configuration Component Descriptions

### FC-46 – Auto Discovery | P1 | BR-17

Discover Endpoints within authorized network ranges; discovery does not imply Metrics collection.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator runs discovery |
| Pre-Condition | Allowlist and permissions configured |
| Post-Condition | Never scans outside allowlist; discovery does not imply successful scrape. |

b. Flowchart – Main Processing Flow


![FC-46-flowchart](./Business-Process/flowcharts/FC-46-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-46-activity](./Activity-Diagram/FC-46-activity.png)




e. Acceptance Criteria: Never scans outside allowlist; discovery does not imply successful scrape.

Acceptance Criteria: Never scans outside allowlist; discovery does not imply successful scrape.

### FC-47 – Auto Registration | P1 | BR-17

Verify Exporters, deduplicate, and update valid Targets in Prometheus.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Candidate verified |
| Pre-Condition | FC-46 results and authorization exist |
| Post-Condition | Valid target added; failures do not break existing config. |

b. Flowchart – Main Processing Flow


![FC-47-flowchart](./Business-Process/flowcharts/FC-47-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-47-activity](./Activity-Diagram/FC-47-activity.png)




e. Acceptance Criteria: Valid target added; failures do not break existing config.

Acceptance Criteria: Valid target added; failures do not break existing config.

### FC-48 – Automated Exporter Deployment | P1 | BR-18

Experiment with automated Exporter installation/configuration via authorized admin tools.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Administrator triggers deployment |
| Pre-Condition | Host admin privileges granted |
| Post-Condition | Installs exporter on test Host and verifies scrape. |

b. Flowchart – Main Processing Flow


![FC-48-flowchart](./Business-Process/flowcharts/FC-48-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-48-activity](./Activity-Diagram/FC-48-activity.png)




e. Acceptance Criteria: Installs exporter on test Host and verifies scrape.

Acceptance Criteria: Installs exporter on test Host and verifies scrape.

### FC-49 – Cloud Monitoring Integration | P1 | BR-18

Trial Cloud VM monitoring with cost and access controls.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Team decides to trial Cloud |
| Pre-Condition | Approved account and budget available |
| Post-Condition | Collects Cloud VM metrics if deployed; does not claim real DC. |

b. Flowchart – Main Processing Flow


![FC-49-flowchart](./Business-Process/flowcharts/FC-49-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-49-activity](./Activity-Diagram/FC-49-activity.png)




e. Acceptance Criteria: Collects Cloud VM metrics if deployed; does not claim real DC.

Acceptance Criteria: Collects Cloud VM metrics if deployed; does not claim real DC.

### FC-50 – ML-Based Anomaly Detection | P1 | BR-19

Trial Isolation Forest or suitable ML methods and compare against baseline.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Team runs ML trial |
| Pre-Condition | Dataset and baseline methods available |
| Post-Condition | Reports using the same KPIs as FC-38. |

b. Flowchart – Main Processing Flow


![FC-50-flowchart](./Business-Process/flowcharts/FC-50-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-50-activity](./Activity-Diagram/FC-50-activity.png)




e. Acceptance Criteria: Reports using the same KPIs as FC-38.

Acceptance Criteria: Reports using the same KPIs as FC-38.

### FC-51 – AI Incident Assistant | P2 | BR-20

Summarize incident evidence and propose verifiable remediation steps without auto-executing.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Operator requests assistance |
| Pre-Condition | Incident and read access exist |
| Post-Condition | Recommendations verified by operator. |

b. Flowchart – Main Processing Flow


![FC-51-flowchart](./Business-Process/flowcharts/FC-51-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-51-activity](./Activity-Diagram/FC-51-activity.png)




e. Acceptance Criteria: Recommendations verified by operator.

Acceptance Criteria: Recommendations verified by operator.

### FC-52 – Telegram Notification | P2 | BR-20

Send firing and resolved notifications via Telegram if configured.

a. General Information and Conditions

| Attribute | Specification |
| --- | --- |
| Trigger | Alert eligible for Telegram notification |
| Pre-Condition | Bot and authorized channel configured |
| Post-Condition | Test message reaches target channel without leaking token. |

b. Flowchart – Main Processing Flow


![FC-52-flowchart](./Business-Process/flowcharts/FC-52-flowchart.png)

c. Activity Diagram – Alternative and Exception Flows


![FC-52-activity](./Activity-Diagram/FC-52-activity.png)




e. Acceptance Criteria: Test message reaches target channel without leaking token.

Acceptance Criteria: Test message reaches target channel without leaking token.
