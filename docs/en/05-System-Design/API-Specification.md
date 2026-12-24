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

# 4. ACTUAL BACKEND API SPECIFICATION

The backend uses FastAPI. The current API version is `0.3.0`. The endpoints below are verified against `backend/app/main.py`.

## 4.1. Backend Health Check

- **Method:** `GET`
- **Path:** `/health`
- **Purpose:** Check backend and SQLite availability.
- **Success – HTTP 200:**

```json
{
  "status": "ok",
  "db": "up",
  "schema_version": 3
}
```

- **Error – HTTP 503:** SQLite is unavailable.

```json
{
  "status": "degraded",
  "db": "down"
}
```

## 4.2. Receive Alertmanager Webhook

- **Method:** `POST`
- **Path:** `/webhook/alertmanager`
- **Purpose:** Receive firing/resolved alert payloads from Alertmanager and persist the event in SQLite.
- **Request:** JSON payload conforming to `WebhookPayload`.
- **Receipt timestamp:** The backend records `received_at` before processing the payload. This timestamp represents `t_notify`.

**Success – HTTP 200:**

```json
{
  "event_id": 1,
  "alerts": 2,
  "received_at": "2026-12-24T00:00:00Z"
}
```

**Errors:**
- HTTP 422: Invalid JSON payload or schema validation failure.
- HTTP 503: SQLite persistence failure.

## 4.3. Retrieve Alert Episodes

- **Method:** `GET`
- **Path:** `/webhook/episodes`
- **Purpose:** Retrieve alert episodes for detection-time and notification-time analysis.
- **Query parameter:** `limit`, default 50, range 1–1000.
- **Time fields:** `startsAt` represents `t_firing`; `received_at` represents `t_notify`; `t_resolved` represents the resolution time.

Example:

```http
GET /webhook/episodes?limit=50
```

## 4.4. Retrieve Alerts

- **Method:** `GET`
- **Path:** `/alerts`
- **Purpose:** Retrieve persisted alerts with topology labels.
- **Query parameters:**
  - `status`: optional; accepts `firing` or `resolved`.
  - `limit`: default 50, range 1–1000.

Example:

```http
GET /alerts?status=firing&limit=50
```

## 4.5. Retrieve Topology

- **Method:** `GET`
- **Path:** `/topology`
- **Purpose:** Retrieve hosts and services from the topology configuration file.
- **Success:** HTTP 200, with `hosts` and `services` fields.
- **Error:** HTTP 503 if the topology file cannot be read, YAML is invalid, or topology validation fails.

## 4.6. Retrieve Incidents

- **Method:** `GET`
- **Path:** `/incidents`
- **Purpose:** Correlate alerts into incidents and identify root causes and affected services.
- **Query parameters:**
  - `state`: optional; accepts `open` or `resolved`.
  - `limit`: default 50, range 1–1000.

Example:

```http
GET /incidents?state=open&limit=50
```

- **Error:** HTTP 503 if topology loading or validation fails.

## 4.7. Retrieve Incident Details

- **Method:** `GET`
- **Path:** `/incidents/{incident_id}`
- **Purpose:** Retrieve one incident by ID.
- **Path parameter:** `incident_id`, integer.
- **Success:** HTTP 200, returns incident details.
- **Errors:** HTTP 404 if the incident does not exist; HTTP 503 if topology loading or validation fails.

## 4.8. Endpoint Summary

| Method | Endpoint | Function |
|---|---|---|
| GET | `/health` | Check backend and SQLite |
| POST | `/webhook/alertmanager` | Receive Alertmanager webhook |
| GET | `/webhook/episodes` | Retrieve alert episodes |
| GET | `/alerts` | Retrieve alerts |
| GET | `/topology` | Retrieve topology |
| GET | `/incidents` | Retrieve incident list |
| GET | `/incidents/{incident_id}` | Retrieve incident details |

**Note:** These endpoints are declared in the current backend implementation. Detailed list response schemas should also be verified against `backend/app/db.py` and `backend/app/webhook.py`. The JSON examples above are illustrative and do not replace the actual runtime response.