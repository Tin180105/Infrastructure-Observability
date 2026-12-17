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

## Interactive Event Flow Handling (Sections 3.1.6 – 3.6.6)

### 3.1.6. Interactive Event Flow Handling
Success flow: Exporter / probe → Prometheus TSDB → Grafana. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.2.6. Interactive Event Flow Handling
Success flow: Grafana → Prometheus / Incident source → Panel. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.3.6. Interactive Event Flow Handling
Success flow: Prometheus → Alertmanager → Webhook → Backend → SQLite. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.4.6. Interactive Event Flow Handling
Success flow: Alert + graph + metric → Python → SQLite → results; Watchdog → independent channel. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.5.6. Interactive Event Flow Handling
Success flow: Fault script → Lab → IMS → Experiment store → KPI. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.

### 3.6.6. Interactive Event Flow Handling
Success flow: Authorized source → extension module → output. Exception flow: invalid data or unavailable sources must log contextual errors without fabricating success results. For configuration updates or persistence, keep the previous valid version or roll back on failure. For scheduled processes, the next run follows the configured interval; retry policies remain to be finalized.
