# Data Specification and Mapping (SRS Section 2.2 & Section 3)

The flows, data fields, and BRL rules in Section 3 are proposed technical specifications to implement BRD v1.0; they are not test results or Mentor approvals. Timing parameters, thresholds, and limits are finalized prior to experiments. Configuration fields are managed by the Administrator; metrics, events, and results are system-generated and read-only for Operator/Viewer.

## FC-01 – Host Registration | P0 | BR-01, BR-08

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| host_id | string | Unique ID |
| endpoint | URL | `/metrics` endpoint address |
| labels | map | Topology labels |

## FC-02 – Multi-Host Monitoring | P0 | BR-01

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| host_id | string | Host ID |
| instance | string | Scrape target |
| up | bool | Scrape result |

## FC-03 – CPU Monitoring | P0 | BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_cpu_seconds_total | counter | CPU seconds by mode |
| window | duration | Rate window |
| cpu_usage | gauge | CPU percentage |

## FC-04 – RAM Monitoring | P0 | BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_memory_MemTotal_bytes | gauge | Total RAM |
| node_memory_MemAvailable_bytes | gauge | Available RAM |
| ram_usage | gauge | RAM percentage |

## FC-05 – Disk Monitoring | P0 | BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_filesystem_size_bytes | gauge | Mount capacity |
| node_filesystem_avail_bytes | gauge | Available capacity |
| mountpoint | string | Mountpoint path |

## FC-06 – Network Monitoring | P0 | BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_network_receive_bytes_total | counter | Received bytes |
| node_network_transmit_bytes_total | counter | Transmitted bytes |
| device | string | Network interface |

## FC-07 – Uptime Monitoring | P0 | BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_boot_time_seconds | gauge | Boot timestamp |
| timestamp | datetime | Sample timestamp |
| uptime | gauge | Uptime in seconds |

## FC-08 – Host Availability | P0 | BR-01, BR-03

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| up | gauge | Scrape status |
| probe_success | gauge | Probe result |
| host_id | string | Host |

## FC-09 – Container Monitoring | P0 | BR-01

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| container_cpu_usage_seconds_total | counter | Container CPU |
| container_memory_working_set_bytes | gauge | Container RAM |
| container_id | string | Container ID |

## FC-10 – Service Monitoring | P0 | BR-03

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| probe_success | gauge | Probe success |
| probe_duration_seconds | gauge | Probe duration |
| target | URL | Endpoint URL |

## FC-11 – Data Freshness | P0 | BR-02, BR-09

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| last_sample_at | datetime | Last sample timestamp |
| freshness_limit | duration | Sample age threshold |
| state | enum | `Fresh`/`Stale`/`No data` |

## FC-12 – Host Grouping | P0 | BR-15, BR-16

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| env | string | Environment |
| zone | string | Zone |
| rack | string | Rack |
| host | string | Host |
| service | string | Service |
| tier | string | Tier |

## FC-13 – Host Dashboard | P0 | BR-01, BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| host_id | string | Host filter |
| time_range | range | Time range |
| resource_panels | panel | CPU RAM Disk Network Uptime |

## FC-14 – Service Dashboard | P0 | BR-03

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| service | string | Service filter |
| probe_success | gauge | Status |
| latency | gauge | Response seconds |
| container_usage | panel | Resource usage |

## FC-15 – Self-Monitoring Dashboard | P0 | BR-09

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| component | string | Stack component |
| up | gauge | Scrape |
| health | gauge | Probe |

## FC-16 – Historical Metrics | P0 | BR-02

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| from | datetime | Start time |
| to | datetime | End time |
| step | duration | Query step |

## FC-17 – Incident Visualization | P0 | BR-06, BR-12

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| alert_ids | list | Raw alert IDs |
| root_candidate | string | Suspected root cause |
| impact | list | Impact scope |

## FC-18 – Topology Visualization | P1 | BR-15

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| nodes | list | Nodes |
| edges | list | Directed edges |
| selected_node | string | Selected node |

## FC-19 – Alert Rules | P0 | BR-04

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| expression | string | PromQL expression |
| threshold | number | Threshold |
| for | duration | Confirmation duration |
| rule_id | string | Rule ID |

## FC-20 – Alert Severity | P0 | BR-04

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| rule_id | string | Rule ID |
| severity | enum | `Warning`/`Critical` |
| labels | map | Labels |

## FC-21 – Alert Notification | P0 | BR-04

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| receiver | string | Receiver |
| payload | object | Alert payload |
| t_notify | datetime | Webhook receipt timestamp |

## FC-22 – Alert History | P0 | BR-05

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| fingerprint | string | Alert fingerprint |
| status | enum | `Firing`/`Resolved` |
| startsAt | datetime | Start time |
| endsAt | datetime | End time |

## FC-23 – Recovery Detection | P0 | BR-05

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| status | enum | Status |
| t_restore | datetime | Actual recovery timestamp |
| t_resolved | datetime | Resolved timestamp |

## FC-24 – Alert Grouping | P0 | BR-13

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| group_by | list | Grouping labels |
| group_wait | duration | Initial wait duration |
| group_interval | duration | Group repeat interval |

## FC-25 – Alert Deduplication | P0 | BR-13

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| fingerprint | string | Fingerprint ID |
| repeat_interval | duration | Repeat interval |
| receiver | string | Receiver |

## FC-26 – Alert Inhibition | P0 | BR-13

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| source_matchers | list | Source matchers |
| target_matchers | list | Target matchers |
| equal | list | Equal labels |

## FC-27 – Alert Stability | P0 | BR-13

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| for | duration | Hold duration |
| expression | string | Condition expression |
| recovery_policy | string | Recovery policy |

## FC-28 – Self-Monitoring | P0 | BR-09

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| component | string | Component |
| up | gauge | Scrape |
| health_probe | gauge | Probe |
| notification_test | object | Delivery path test |

## FC-29 – Independent Watchdog | P0 | BR-10

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| health_url | URL | IMS Endpoint |
| timeout | duration | Timeout limit |
| receiver | string | Independent channel |
| failure_count | integer | Failure count |

## FC-30 – Dependency Management | P0 | BR-15, BR-16

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| node_id | string | Node ID |
| type | enum | `Host`/`VM`/`Container`/`Service` |
| depends_on | list | Dependencies |
| hosted_on | string | Hosted location |

## FC-31 – Alert Correlation | P0 | BR-11

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| alert_id | string | Alert ID |
| labels | map | Labels |
| timestamp | datetime | Alert timestamp |
| correlation_window | duration | Correlation window |
| graph | object | Graph |

## FC-32 – Incident Grouping | P0 | BR-11

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| alert_ids | list | Member alert IDs |
| state | enum | `Open`/`Resolved` |
| updated_at | datetime | Updated timestamp |

## FC-33 – Root Cause Analysis | P0 | BR-12

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| graph | object | Graph |
| probe_evidence | list | Evidence |
| root_candidate | string | Candidate |

## FC-34 – Impact Analysis | P0 | BR-12

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| root_candidate | string | Candidate |
| reverse_edges | list | Reverse edges |
| observed_status | map | Observed status |
| impact | list | Impact results |

## FC-35 – Historical Baseline | P0 | BR-14

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| series | list | Historical series |
| training_window | range | Training window |
| baseline | object | Baseline parameters |
| version | string | Version |

## FC-36 – Anomaly Detection | P0 | BR-14

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| metric_value | number | New metric value |
| baseline | object | Baseline |
| score | number | Deviation score |
| score_threshold | number | Score threshold |

## FC-37 – Predictive Monitoring | P1 | BR-14

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| historical_series | list | Historical series |
| horizon | duration | Forecast horizon |
| forecast | number | Forecast value |
| error | number | Forecast error |

## FC-38 – Algorithm Comparison | P0 | BR-14

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| method | string | Method |
| dataset | string | Dataset |
| split | range | Data split |
| ground_truth | list | Ground truth |

## FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| anomaly_id | string | Anomaly ID |
| score | number | Score |
| metric | string | Metric |
| evidence | object | Evidence |

## FC-40 – Fault Simulation | P0 | BR-07, BR-08

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| scenario_id | string | Scenario ID |
| target | string | Target |
| timeout | duration | Timeout |
| cleanup | string | Cleanup script |

## FC-41 – Experiment Tracking | P0 | BR-07

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| run_id | string | Run ID |
| scenario_id | string | Scenario |
| config_version | string | Config version |
| timestamps | map | Timestamps |
| ground_truth | object | Ground truth |

## FC-42 – KPI Calculation | P0 | BR-07

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| t_inject | datetime | Fault injection time |
| t_firing | datetime | Firing time |
| t_notify | datetime | Notification receipt time |
| t_restore | datetime | Recovery time |
| t_resolved | datetime | Resolved time |

## FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| baseline_count | integer | Baseline notification count |
| proposed_count | integer | Post-processing count |
| missed_incidents | integer | Missed incidents |

## FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| predicted_incidents | list | Predicted incidents |
| ground_truth | list | Ground truth |
| predicted_impact | list | Predicted impact |

## FC-45 – Experiment Report | P0 | BR-07, BR-08

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| run_ids | list | Run IDs |
| kpi | object | KPI metrics |
| versions | map | Component versions |
| report | document | Report |

## FC-46 – Auto Discovery | P1 | BR-17

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| cidr | string | Authorized CIDR range |
| endpoint | URL | Endpoint URL |
| scan_rate | number | Scan rate limit |

## FC-47 – Auto Registration | P1 | BR-17

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| candidate | object | Candidate |
| host_id | string | Host ID |
| labels | map | Labels |

## FC-48 – Automated Exporter Deployment | P1 | BR-18

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| inventory | list | Host inventory |
| credential_ref | secret_ref | Secret reference |
| exporter_version | string | Exporter version |

## FC-49 – Cloud Monitoring Integration | P1 | BR-18

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| cloud_vm | string | Cloud VM |
| budget | number | Budget limit |
| access | config | Access config |
| metrics | list | Metrics |

## FC-50 – ML-Based Anomaly Detection | P1 | BR-19

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| features | list | Features |
| model_version | string | Model version |
| train_test | range | Train/test split |
| score | number | Score |

## FC-51 – AI Incident Assistant | P2 | BR-20

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| incident_id | string | Incident ID |
| evidence | list | Evidence |
| summary | text | Summary |
| recommendation | text | Recommendation |

## FC-52 – Telegram Notification | P2 | BR-20

| Data Field | Type / Control | Description and Mapping |
| --- | --- | --- |
| bot_token | secret | Bot secret token |
| chat_id | string | Target chat ID |
| alert | object | Alert payload |
| send_status | enum | Delivery status |

## Table: webhook_events – Webhook Receipt History

Each Alertmanager webhook request is stored as one record. `id` is the primary key.

| Column | SQLite Data Type | Constraint | Description |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | Webhook event ID |
| received_at | TEXT | NOT NULL | Webhook receipt time in UTC ISO 8601 |
| status | TEXT | NOT NULL | Overall group status: firing or resolved |
| receiver | TEXT | NULL | Alertmanager receiver name |
| group_key | TEXT | NULL | Alert group key |
| alert_count | INTEGER | NOT NULL | Number of alerts in the payload |
| payload | TEXT | NOT NULL | Original JSON payload received from Alertmanager |

## Table: webhook_alerts – Webhook Alert Details

Each alert within a webhook request is stored as one record. `event_id` links the alert to its parent webhook event.

| Column | SQLite Data Type | Constraint | Description |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | Alert record ID |
| event_id | INTEGER | NOT NULL, FOREIGN KEY | References `webhook_events.id`; related alerts are deleted when the event is deleted |
| received_at | TEXT | NOT NULL | Webhook receipt time copied from `webhook_events` |
| fingerprint | TEXT | NOT NULL | Alert fingerprint |
| alertname | TEXT | NULL | Alert name |
| status | TEXT | NOT NULL | Individual alert status: firing or resolved |
| starts_at | TEXT | NOT NULL | Alert start time from Alertmanager |
| ends_at | TEXT | NULL | Alert end time |
| labels | TEXT | NOT NULL | Alert labels stored as JSON |

**Index:** `ix_webhook_alerts_episode` on `(fingerprint, starts_at, status, received_at)` to support alert occurrence queries and correlation.

## Table: alerts – Alert Episodes (T55)

Each alert episode, identified by `(fingerprint, starts_at)`, is stored as one record. The table is built from `webhook_alerts` on every webhook and rebuilt when the backend starts. It is the input for `GET /alerts` and the correlation endpoint `GET /incidents`.

| Column | SQLite Data Type | Constraint | Description |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | Alert episode ID |
| fingerprint | TEXT | NOT NULL | Alertmanager fingerprint |
| starts_at | TEXT | NOT NULL | Start time from Alertmanager, used as `t_firing` |
| alertname | TEXT | NULL | Alert rule name |
| severity | TEXT | NULL | Severity, from the `severity` label |
| status | TEXT | NOT NULL, CHECK firing/resolved | Latest status of the episode |
| env, zone, rack, host, service, tier | TEXT | NULL | Six topology labels (six separate columns); NULL when missing |
| instance | TEXT | NULL | Target `instance` label |
| ends_at | TEXT | NULL | End time; NULL while firing |
| t_notify | TEXT | NULL | First time the backend received a firing notification |
| t_resolved | TEXT | NULL | First resolved notification received after the last firing one |
| last_received_at | TEXT | NOT NULL | Most recent webhook receipt for the episode |
| labels | TEXT | NOT NULL | All labels, as JSON |

**Constraint:** `UNIQUE (fingerprint, starts_at)`.

**Index:** `ix_alerts_status` on `(status, starts_at)`.

**Note:** Incidents are computed on each API call from the `alerts` table and `infra/topology.yml`; there is no `incidents` table in SQLite yet.
