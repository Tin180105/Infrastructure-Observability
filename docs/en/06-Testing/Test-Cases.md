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

## Acceptance Criteria & Conditions per Feature (FC-01 – FC-52)

### FC-01 – Host Registration | P0 | BR-01, BR-08
| Attribute | Specification |
| --- | --- |
| Trigger | Administrator registers Host |
| Pre-Condition | Admin privileges and authorized endpoint |
| Post-Condition | Valid target appears in Prometheus; failed target reports reason without overwriting valid config. |

e. Acceptance Criteria: Valid target appears in Prometheus; failed target reports reason without overwriting valid config.

Acceptance Criteria: Valid target appears in Prometheus; failed target reports reason without overwriting valid config.

### FC-02 – Multi-Host Monitoring | P0 | BR-01
| Attribute | Specification |
| --- | --- |
| Trigger | Scrape interval elapsed |
| Pre-Condition | At least two targets registered |
| Post-Condition | Both Hosts report independent data; stopping one Host does not drop the other Host's data. |

e. Acceptance Criteria: Both Hosts report independent data; stopping one Host does not drop the other Host's data.

Acceptance Criteria: Both Hosts report independent data; stopping one Host does not drop the other Host's data.

### FC-03 – CPU Monitoring | P0 | BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | New CPU sample or dashboard query |
| Pre-Condition | Node Exporter provides CPU data |
| Post-Condition | Increasing Lab CPU load raises the chart; missing samples display `No data`. |

e. Acceptance Criteria: Increasing Lab CPU load raises the chart; missing samples display `No data`.

Acceptance Criteria: Increasing Lab CPU load raises the chart; missing samples display `No data`.

### FC-04 – RAM Monitoring | P0 | BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | New RAM sample available |
| Pre-Condition | Both metrics present for the same host |
| Post-Condition | Matches `free` command; missing samples are not coerced to 0. |

e. Acceptance Criteria: Matches `free` command; missing samples are not coerced to 0.

Acceptance Criteria: Matches `free` command; missing samples are not coerced to 0.

### FC-05 – Disk Monitoring | P0 | BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | New filesystem sample available |
| Pre-Condition | Mountpoint in monitored list |
| Post-Condition | Creating a test file on Lab mount increases usage; zero-size denominators are excluded. |

e. Acceptance Criteria: Creating a test file on Lab mount increases usage; zero-size denominators are excluded.

Acceptance Criteria: Creating a test file on Lab mount increases usage; zero-size denominators are excluded.

### FC-06 – Network Monitoring | P0 | BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | New network sample available |
| Pre-Condition | Interface is monitored |
| Post-Condition | Generate test traffic; do not confuse cumulative counters with transfer rate. |

e. Acceptance Criteria: Generate test traffic; do not confuse cumulative counters with transfer rate.

Acceptance Criteria: Generate test traffic; do not confuse cumulative counters with transfer rate.

### FC-07 – Uptime Monitoring | P0 | BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | Uptime query executed |
| Pre-Condition | Boot time metric available |
| Post-Condition | Rebooting Host resets uptime lower; missing data reports unknown. |

e. Acceptance Criteria: Rebooting Host resets uptime lower; missing data reports unknown.

Acceptance Criteria: Rebooting Host resets uptime lower; missing data reports unknown.

### FC-08 – Host Availability | P0 | BR-01, BR-03
| Attribute | Specification |
| --- | --- |
| Trigger | Check interval elapsed |
| Pre-Condition | Target and probe configured |
| Post-Condition | Stopping exporter reports collection failure without concluding Host is down. |

e. Acceptance Criteria: Stopping exporter reports collection failure without concluding Host is down.

Acceptance Criteria: Stopping exporter reports collection failure without concluding Host is down.

### FC-09 – Container Monitoring | P0 | BR-01
| Attribute | Specification |
| --- | --- |
| Trigger | New cAdvisor sample available |
| Pre-Condition | cAdvisor active and inventory present |
| Post-Condition | Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported. |

e. Acceptance Criteria: Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported.

Acceptance Criteria: Stopping test container distinguishes missing metrics/state; no fake 0 CPU reported.

### FC-10 – Service Monitoring | P0 | BR-03
| Attribute | Specification |
| --- | --- |
| Trigger | Probe interval elapsed |
| Pre-Condition | Blackbox module and valid endpoint configured |
| Post-Condition | Failing endpoint yields probe failure; response duration includes units. |

e. Acceptance Criteria: Failing endpoint yields probe failure; response duration includes units.

Acceptance Criteria: Failing endpoint yields probe failure; response duration includes units.

### FC-11 – Data Freshness | P0 | BR-02, BR-09
| Attribute | Specification |
| --- | --- |
| Trigger | Evaluation interval elapsed |
| Pre-Condition | Expected series list configured |
| Post-Condition | Stopping scrape past limit yields `stale`/`no data` status. |

e. Acceptance Criteria: Stopping scrape past limit yields `stale`/`no data` status.

Acceptance Criteria: Stopping scrape past limit yields `stale`/`no data` status.

### FC-12 – Host Grouping | P0 | BR-15, BR-16
| Attribute | Specification |
| --- | --- |
| Trigger | Administrator updates topology |
| Pre-Condition | Verified inventory exists |
| Post-Condition | Filtering by rack/host returns the exact matching targets. |

e. Acceptance Criteria: Filtering by rack/host returns the exact matching targets.

Acceptance Criteria: Filtering by rack/host returns the exact matching targets.

### FC-13 – Host Dashboard | P0 | BR-01, BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | User opens Host Dashboard |
| Pre-Condition | Grafana has Prometheus datasource |
| Post-Condition | Selecting `Host-02` does not display `Host-01` series. |

e. Acceptance Criteria: Selecting `Host-02` does not display `Host-01` series.

Acceptance Criteria: Selecting `Host-02` does not display `Host-01` series.

### FC-14 – Service Dashboard | P0 | BR-03
| Attribute | Specification |
| --- | --- |
| Trigger | User opens Service Dashboard |
| Pre-Condition | Probe and cAdvisor data available |
| Post-Condition | Stopping API shows probe failure even while Host remains up. |

e. Acceptance Criteria: Stopping API shows probe failure even while Host remains up.

Acceptance Criteria: Stopping API shows probe failure even while Host remains up.

### FC-15 – Self-Monitoring Dashboard | P0 | BR-09
| Attribute | Specification |
| --- | --- |
| Trigger | User opens Stack Dashboard |
| Pre-Condition | Self-monitoring data available |
| Post-Condition | Stopping Alertmanager triggers appropriate panel/Watchdog error status. |

e. Acceptance Criteria: Stopping Alertmanager triggers appropriate panel/Watchdog error status.

Acceptance Criteria: Stopping Alertmanager triggers appropriate panel/Watchdog error status.

### FC-16 – Historical Metrics | P0 | BR-02
| Attribute | Specification |
| --- | --- |
| Trigger | User selects time range |
| Pre-Condition | Datasource retains historical data |
| Post-Condition | Range covering fault shows anomaly; outside retention reports missing data. |

e. Acceptance Criteria: Range covering fault shows anomaly; outside retention reports missing data.

Acceptance Criteria: Range covering fault shows anomaly; outside retention reports missing data.

### FC-17 – Incident Visualization | P0 | BR-06, BR-12
| Attribute | Specification |
| --- | --- |
| Trigger | Operator opens Incident |
| Pre-Condition | Backend has persisted results |
| Post-Condition | S6 displays Incident and raw alerts without claiming absolute RCA. |

e. Acceptance Criteria: S6 displays Incident and raw alerts without claiming absolute RCA.

Acceptance Criteria: S6 displays Incident and raw alerts without claiming absolute RCA.

### FC-18 – Topology Visualization | P1 | BR-15
| Attribute | Specification |
| --- | --- |
| Trigger | User opens topology view |
| Pre-Condition | Validated graph exists |
| Post-Condition | Graph matches declared data without inferring edges. |

e. Acceptance Criteria: Graph matches declared data without inferring edges.

Acceptance Criteria: Graph matches declared data without inferring edges.

### FC-19 – Alert Rules | P0 | BR-04
| Attribute | Specification |
| --- | --- |
| Trigger | Administrator configures rule |
| Pre-Condition | Metric exists and config permissions granted |
| Post-Condition | Valid rule fires per conditions; invalid rule is rejected. |

e. Acceptance Criteria: Valid rule fires per conditions; invalid rule is rejected.

Acceptance Criteria: Valid rule fires per conditions; invalid rule is rejected.

### FC-20 – Alert Severity | P0 | BR-04
| Attribute | Specification |
| --- | --- |
| Trigger | Rule triggers alert |
| Pre-Condition | Severity policy defined |
| Post-Condition | Alert carries configured severity. |

e. Acceptance Criteria: Alert carries configured severity.

Acceptance Criteria: Alert carries configured severity.

### FC-21 – Alert Notification | P0 | BR-04
| Attribute | Specification |
| --- | --- |
| Trigger | Alertmanager receives eligible alert |
| Pre-Condition | Route and receiver configured |
| Post-Condition | Webhook receives payload; delivery failures are not counted as successes. |

e. Acceptance Criteria: Webhook receives payload; delivery failures are not counted as successes.

Acceptance Criteria: Webhook receives payload; delivery failures are not counted as successes.

### FC-22 – Alert History | P0 | BR-05
| Attribute | Specification |
| --- | --- |
| Trigger | Backend receives webhook |
| Pre-Condition | Valid payload |
| Post-Condition | Re-delivering the same event creates no duplicates; firing/resolved history remains traceable. |

e. Acceptance Criteria: Re-delivering the same event creates no duplicates; firing/resolved history remains traceable.

Acceptance Criteria: Re-delivering the same event creates no duplicates; firing/resolved history remains traceable.

### FC-23 – Recovery Detection | P0 | BR-05
| Attribute | Specification |
| --- | --- |
| Trigger | Rule condition clears |
| Pre-Condition | Alert is currently firing |
| Post-Condition | Recovering service records `resolved` and computes delay if timestamps exist. |

e. Acceptance Criteria: Recovering service records `resolved` and computes delay if timestamps exist.

Acceptance Criteria: Recovering service records `resolved` and computes delay if timestamps exist.

### FC-24 – Alert Grouping | P0 | BR-13
| Attribute | Specification |
| --- | --- |
| Trigger | Alertmanager receives alert |
| Pre-Condition | Grouping configured |
| Post-Condition | Matching alerts are bundled into one notification per config. |

e. Acceptance Criteria: Matching alerts are bundled into one notification per config.

Acceptance Criteria: Matching alerts are bundled into one notification per config.

### FC-25 – Alert Deduplication | P0 | BR-13
| Attribute | Specification |
| --- | --- |
| Trigger | Unchanged alert re-evaluated |
| Pre-Condition | Repeat policy configured |
| Post-Condition | Unchanged alerts are not resent outside policy intervals. |

e. Acceptance Criteria: Unchanged alerts are not resent outside policy intervals.

Acceptance Criteria: Unchanged alerts are not resent outside policy intervals.

### FC-26 – Alert Inhibition | P0 | BR-13
| Attribute | Specification |
| --- | --- |
| Trigger | Root-cause and symptom alerts active |
| Pre-Condition | Valid inhibition rule |
| Post-Condition | Failing Host suppresses dependent notifications; other Hosts remain unaffected. |

e. Acceptance Criteria: Failing Host suppresses dependent notifications; other Hosts remain unaffected.

Acceptance Criteria: Failing Host suppresses dependent notifications; other Hosts remain unaffected.

### FC-27 – Alert Stability | P0 | BR-13
| Attribute | Specification |
| --- | --- |
| Trigger | Rule evaluated |
| Pre-Condition | Evaluation interval configured |
| Post-Condition | S4 does not fire if spike is shorter than `for`; sustained faults still fire. |

e. Acceptance Criteria: S4 does not fire if spike is shorter than `for`; sustained faults still fire.

Acceptance Criteria: S4 does not fire if spike is shorter than `for`; sustained faults still fire.

### FC-28 – Self-Monitoring | P0 | BR-09
| Attribute | Specification |
| --- | --- |
| Trigger | Self-monitoring schedule elapsed |
| Pre-Condition | Stack endpoints and delivery path check configured |
| Post-Condition | Stopping each component detects the exact unavailable part. |

e. Acceptance Criteria: Stopping each component detects the exact unavailable part.

Acceptance Criteria: Stopping each component detects the exact unavailable part.

### FC-29 – Independent Watchdog | P0 | BR-10
| Attribute | Specification |
| --- | --- |
| Trigger | Watchdog schedule elapsed |
| Pre-Condition | Watchdog runs outside IMS failure domain |
| Post-Condition | Stopping main Stack still produces out-of-band alerts. |

e. Acceptance Criteria: Stopping main Stack still produces out-of-band alerts.

Acceptance Criteria: Stopping main Stack still produces out-of-band alerts.

### FC-30 – Dependency Management | P0 | BR-15, BR-16
| Attribute | Specification |
| --- | --- |
| Trigger | Administrator inputs topology |
| Pre-Condition | Valid inventory exists |
| Post-Condition | API depends on DB; dependency path across two Hosts is queryable. |

e. Acceptance Criteria: API depends on DB; dependency path across two Hosts is queryable.

Acceptance Criteria: API depends on DB; dependency path across two Hosts is queryable.

### FC-31 – Alert Correlation | P0 | BR-11
| Attribute | Specification |
| --- | --- |
| Trigger | Backend receives valid alert |
| Pre-Condition | History and topology available |
| Post-Condition | S6 groups related alerts; two independent Hosts are not merged by time alone. |

e. Acceptance Criteria: S6 groups related alerts; two independent Hosts are not merged by time alone.

Acceptance Criteria: S6 groups related alerts; two independent Hosts are not merged by time alone.

### FC-32 – Incident Grouping | P0 | BR-11
| Attribute | Specification |
| --- | --- |
| Trigger | Correlation output available |
| Pre-Condition | Alert persisted |
| Post-Condition | Repeated alert creates no duplicate Incident; state history preserved. |

e. Acceptance Criteria: Repeated alert creates no duplicate Incident; state history preserved.

Acceptance Criteria: Repeated alert creates no duplicate Incident; state history preserved.

### FC-33 – Root Cause Analysis | P0 | BR-12
| Attribute | Specification |
| --- | --- |
| Trigger | Incident updated |
| Pre-Condition | Alerts and dependency graph available |
| Post-Condition | DB failure with evidence ranks DB as candidate without claiming physical causes. |

e. Acceptance Criteria: DB failure with evidence ranks DB as candidate without claiming physical causes.

Acceptance Criteria: DB failure with evidence ranks DB as candidate without claiming physical causes.

### FC-34 – Impact Analysis | P0 | BR-12
| Attribute | Specification |
| --- | --- |
| Trigger | RCA candidate identified |
| Pre-Condition | Valid graph edges exist |
| Post-Condition | Distinguishes at-risk services from services confirmed failing. |

e. Acceptance Criteria: Distinguishes at-risk services from services confirmed failing.

Acceptance Criteria: Distinguishes at-risk services from services confirmed failing.

### FC-35 – Historical Baseline | P0 | BR-14
| Attribute | Specification |
| --- | --- |
| Trigger | Baseline build schedule elapsed |
| Pre-Condition | Sufficient historical samples available |
| Post-Condition | Reproducible baseline; insufficient samples report lack of data. |

e. Acceptance Criteria: Reproducible baseline; insufficient samples report lack of data.

Acceptance Criteria: Reproducible baseline; insufficient samples report lack of data.

### FC-36 – Anomaly Detection | P0 | BR-14
| Attribute | Specification |
| --- | --- |
| Trigger | New sample arrives |
| Pre-Condition | Valid baseline exists |
| Post-Condition | Labeled anomalous samples detected; anomalies not equated with incidents. |

e. Acceptance Criteria: Labeled anomalous samples detected; anomalies not equated with incidents.

Acceptance Criteria: Labeled anomalous samples detected; anomalies not equated with incidents.

### FC-37 – Predictive Monitoring | P1 | BR-14
| Attribute | Specification |
| --- | --- |
| Trigger | Forecast run triggered |
| Pre-Condition | Suitable series available |
| Post-Condition | Outputs forecast and error on held-out data. |

e. Acceptance Criteria: Outputs forecast and error on held-out data.

Acceptance Criteria: Outputs forecast and error on held-out data.

### FC-38 – Algorithm Comparison | P0 | BR-14
| Attribute | Specification |
| --- | --- |
| Trigger | Team runs comparison experiment |
| Pre-Condition | At least two methods and labeled dataset available |
| Post-Condition | Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds. |

e. Acceptance Criteria: Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds.

Acceptance Criteria: Outputs precision/recall/F1/delay/false-alerts table; test split never used to pick thresholds.

### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04
| Attribute | Specification |
| --- | --- |
| Trigger | FC-36 detects anomaly |
| Pre-Condition | Experimental alert integration path configured |
| Post-Condition | An anomaly generates a traceable alert; integration Task to be finalized. |

e. Acceptance Criteria: An anomaly generates a traceable alert; integration Task to be finalized.

Acceptance Criteria: An anomaly generates a traceable alert; integration Task to be finalized.

### FC-40 – Fault Simulation | P0 | BR-07, BR-08
| Attribute | Specification |
| --- | --- |
| Trigger | Tester starts simulation |
| Pre-Condition | Authorized Lab and cleanup ready |
| Post-Condition | S1–S4, S6, S8 have scripts/scenarios and verified recovery. |

e. Acceptance Criteria: S1–S4, S6, S8 have scripts/scenarios and verified recovery.

Acceptance Criteria: S1–S4, S6, S8 have scripts/scenarios and verified recovery.

### FC-41 – Experiment Tracking | P0 | BR-07
| Attribute | Specification |
| --- | --- |
| Trigger | Experiment run starts |
| Pre-Condition | Finalized scenario exists |
| Post-Condition | Each run has a unique ID; missing timestamps are flagged. |

e. Acceptance Criteria: Each run has a unique ID; missing timestamps are flagged.

Acceptance Criteria: Each run has a unique ID; missing timestamps are flagged.

### FC-42 – KPI Calculation | P0 | BR-07
| Attribute | Specification |
| --- | --- |
| Trigger | Experiment run ends |
| Pre-Condition | Synchronized timestamps available |
| Post-Condition | Matches manual calculation; distinguishes webhook receipt from user read. |

e. Acceptance Criteria: Matches manual calculation; distinguishes webhook receipt from user read.

Acceptance Criteria: Matches manual calculation; distinguishes webhook receipt from user read.

### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07
| Attribute | Specification |
| --- | --- |
| Trigger | Two comparison runs available |
| Pre-Condition | Same scenario and window |
| Post-Condition | Before/after counts and reduction ratio computed; zero denominator recorded as N/A. |

e. Acceptance Criteria: Before/after counts and reduction ratio computed; zero denominator recorded as N/A.

Acceptance Criteria: Before/after counts and reduction ratio computed; zero denominator recorded as N/A.

### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07
| Attribute | Specification |
| --- | --- |
| Trigger | Correlation run completes |
| Pre-Condition | Independent ground truth exists |
| Post-Condition | Outputs true/false breakdown and impact precision/recall. |

e. Acceptance Criteria: Outputs true/false breakdown and impact precision/recall.

Acceptance Criteria: Outputs true/false breakdown and impact precision/recall.

### FC-45 – Experiment Report | P0 | BR-07, BR-08
| Attribute | Specification |
| --- | --- |
| Trigger | Tester requests export |
| Pre-Condition | Experiment data exists |
| Post-Condition | Another person can reproduce measurements from the evidence. |

e. Acceptance Criteria: Another person can reproduce measurements from the evidence.

Acceptance Criteria: Another person can reproduce measurements from the evidence.

### FC-46 – Auto Discovery | P1 | BR-17
| Attribute | Specification |
| --- | --- |
| Trigger | Administrator runs discovery |
| Pre-Condition | Allowlist and permissions configured |
| Post-Condition | Never scans outside allowlist; discovery does not imply successful scrape. |

e. Acceptance Criteria: Never scans outside allowlist; discovery does not imply successful scrape.

Acceptance Criteria: Never scans outside allowlist; discovery does not imply successful scrape.

### FC-47 – Auto Registration | P1 | BR-17
| Attribute | Specification |
| --- | --- |
| Trigger | Candidate verified |
| Pre-Condition | FC-46 results and authorization exist |
| Post-Condition | Valid target added; failures do not break existing config. |

e. Acceptance Criteria: Valid target added; failures do not break existing config.

Acceptance Criteria: Valid target added; failures do not break existing config.

### FC-48 – Automated Exporter Deployment | P1 | BR-18
| Attribute | Specification |
| --- | --- |
| Trigger | Administrator triggers deployment |
| Pre-Condition | Host admin privileges granted |
| Post-Condition | Installs exporter on test Host and verifies scrape. |

e. Acceptance Criteria: Installs exporter on test Host and verifies scrape.

Acceptance Criteria: Installs exporter on test Host and verifies scrape.

### FC-49 – Cloud Monitoring Integration | P1 | BR-18
| Attribute | Specification |
| --- | --- |
| Trigger | Team decides to trial Cloud |
| Pre-Condition | Approved account and budget available |
| Post-Condition | Collects Cloud VM metrics if deployed; does not claim real DC. |

e. Acceptance Criteria: Collects Cloud VM metrics if deployed; does not claim real DC.

Acceptance Criteria: Collects Cloud VM metrics if deployed; does not claim real DC.

### FC-50 – ML-Based Anomaly Detection | P1 | BR-19
| Attribute | Specification |
| --- | --- |
| Trigger | Team runs ML trial |
| Pre-Condition | Dataset and baseline methods available |
| Post-Condition | Reports using the same KPIs as FC-38. |

e. Acceptance Criteria: Reports using the same KPIs as FC-38.

Acceptance Criteria: Reports using the same KPIs as FC-38.

### FC-51 – AI Incident Assistant | P2 | BR-20
| Attribute | Specification |
| --- | --- |
| Trigger | Operator requests assistance |
| Pre-Condition | Incident and read access exist |
| Post-Condition | Recommendations verified by operator. |

e. Acceptance Criteria: Recommendations verified by operator.

Acceptance Criteria: Recommendations verified by operator.

### FC-52 – Telegram Notification | P2 | BR-20
| Attribute | Specification |
| --- | --- |
| Trigger | Alert eligible for Telegram notification |
| Pre-Condition | Bot and authorized channel configured |
| Post-Condition | Test message reaches target channel without leaking token. |

e. Acceptance Criteria: Test message reaches target channel without leaking token.

Acceptance Criteria: Test message reaches target channel without leaking token.
