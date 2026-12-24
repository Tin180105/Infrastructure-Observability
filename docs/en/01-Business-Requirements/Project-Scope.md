# Project Scope & Objectives — IMS (N4.7)

> Source: BRD v1.0 (22/11/2026) — Status: Frozen for peer review (T52), pending confirmation of scope, KPIs, and specific thresholds from Lecturer/Mentor.
> Project duration: **18 weeks**.

## 1. Introduction & Background

- **Background:** Infrastructure includes physical servers, virtual machines, Containers, networks, databases, and interdependent services. Manual monitoring struggles to detect outages promptly, generates alert noise, and makes impact assessment difficult.
- **Target Direction:** Build an **Infrastructure Monitoring System (IMS)** Prototype in a controlled Lab using an open-source Monitoring Stack (Prometheus, Grafana, Alertmanager, Node Exporter, cAdvisor, Blackbox Exporter) combined with custom research Modules (Self-Monitoring, independent Watchdog, alert correlation, RCA, Impact Analysis, alert noise reduction, anomaly detection). Aims to reduce detection and analysis time, without committing to self-healing or replacing professional NOC/DCIM platforms.
- **Final Deliverables:** Reproducible Lab environment, 3 Grafana Dashboard groups, Python Backend for incident storage & analysis (SQLite), independent Watchdog, and KPI experiment report.

## 2. Project Objectives (OBJ-01 – OBJ-10)

| ID | Objective |
|---|---|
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

## 3. Project Scope

### 3.1. Mandatory Scope (P0)
- At least **two Lab servers** collecting CPU, RAM, Disk, Network, Uptime, Container, and Website/API metrics.
- **Three Grafana Dashboard groups**: Host Dashboard, Service/Container Dashboard, and Stack Health (Self-Monitoring) Dashboard (no separate management website required).
- Detect, classify, deliver, and store alert + recovery history.
- **Self-Monitoring & Independent Watchdog** to detect Stack outages.
- **Alert Correlation**, suspected root cause identification (RCA), Impact Analysis, Alert Noise Reduction, Anomaly Detection, and comparative KPI experiments.
- `demo-app` (Nginx Web – FastAPI API – PostgreSQL Database) is the monitored workload, not the IMS UI.

### 3.2. Extended Scope (P1 / P2 — only after P0 is complete)
- **Auto Discovery & Auto Registration** (P1): scan only authorized CIDR ranges and verify Exporters; never auto-install Agents or access unauthorized hosts.
- **Automated Exporter Deployment (Ansible)** (P1), **Cloud Free Trial** (P1 — cost-controlled), **Topology Visualization** (P1), **ML-Based Anomaly Detection** (P1).
- **AI Incident Assistant** & **Telegram Notification** (P2): not mandatory acceptance criteria.
- *Proposed BRD adjustment:* Anomaly alert integration (`FC-39`) is proposed for promotion to **P0** (requires adding a Task and Mentor alignment).

### 3.3. Out of Scope
- Full NOC/DCIM system.
- Production infrastructure, real physical power and cooling systems.
- Untested commitments to operate thousands of servers.
- Automated remediation of all incidents.
- Building a commercial Cloud or rewriting the entire Monitoring Stack.

## 4. Acceptance Criteria & Deliverables

### 4.1. Acceptance Criteria
- **AC-01** (*Mandatory*): Monitor at least two hosts and core Metrics.
- **AC-02** (*Mandatory*): Monitor Containers, Website, API, and services.
- **AC-03** (*Mandatory*): Provide three Dashboard groups.
- **AC-04** (*Mandatory*): Detect, deliver, store alerts, and track recovery.
- **AC-05** (*Mandatory*): Independent Watchdog detects Stack failures.
- **AC-06** (*Mandatory*): Correlate via dependencies; identify suspected root cause and impact.
- **AC-07** (*Mandatory*): Evaluate redundant alert reduction.
- **AC-08** (*Mandatory*): Compare at least two anomaly detection methods.
- **AC-09** (*Mandatory*): Complete the six mandatory scenarios and experimental KPI report.
- **AC-10** (*Mandatory*): Source code, configs, reproduction guide, report, and Demo.
- **AC-11** (*Proposed Addition*): Anomaly results must be converted into traceable experimental alerts; Incident outputs must be viewable in Grafana or a compatible data source.
- **AC-12** (*Proposed Addition*): For correlation, test both cascading faults and two simultaneous independent faults.

### 4.2. Deliverables
- IMS Prototype, Monitoring Stack (Docker Compose), Grafana Dashboards, Analysis Backend (Python + SQLite), Self-Monitoring / Watchdog, Anomaly Detection Module, experimental scenarios & datasets, KPI report, source code, deployment and user guides, slides, and Demo.
