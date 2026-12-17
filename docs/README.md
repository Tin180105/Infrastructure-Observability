# Tài liệu dự án — Infrastructure Monitoring System (IMS / N4.7)

Tài liệu được phân bổ từ **BRD v1.0** (*22/11/2026*, trạng thái: Draft — chờ xác nhận phạm vi, KPI và ngưỡng cụ thể của Giảng viên/Mentor; thời gian đề tài: 18 tuần). Toàn bộ tài liệu dùng định dạng **Markdown (`.md`)** và ảnh **`.png`** để xem trực tiếp trên GitHub.

---

## 1. Cấu trúc thư mục tài liệu (`docs/`)

- **[01-Business-Requirements/](./01-Business-Requirements/)**
  - [BRD.md](./01-Business-Requirements/BRD.md) — Toàn văn tài liệu yêu cầu nghiệp vụ v1.0.
  - [Project-Scope.md](./01-Business-Requirements/Project-Scope.md) — Bối cảnh, mục tiêu (`OBJ-01..10`), phạm vi bắt buộc/mở rộng/ngoài phạm vi, tiêu chí nghiệm thu & sản phẩm bàn giao.
  - [Stakeholder-List.md](./01-Business-Requirements/Stakeholder-List.md) — Danh sách các bên liên quan & nhật ký phê duyệt.
- **[02-System-Requirements/](./02-System-Requirements/)**
  - [SRS.md](./02-System-Requirements/SRS.md) — Đặc tả yêu cầu phần mềm trích xuất từ BRD.
  - [Functional-Requirements.md](./02-System-Requirements/Functional-Requirements.md) — Bảng yêu cầu nghiệp vụ (`BR-01..20`) và danh mục 52 chức năng (`FC-01..52`).
  - [Non-Functional-Requirements.md](./02-System-Requirements/Non-Functional-Requirements.md) — Yêu cầu phi chức năng (`NFR-01..10`) và bộ chỉ số đánh giá KPI (Giám sát, Cảnh báo & Tương quan, Anomaly Detection).
  - [Business-Rules.md](./02-System-Requirements/Business-Rules.md) — Các quy tắc nghiệp vụ & ràng buộc kỹ thuật (`RULE-01..11`).
- **[03-Business-Analysis/](./03-Business-Analysis/)**
  - [Use-Case-Diagram.png](./03-Business-Analysis/Use-Case-Diagram.png) — Sơ đồ Use Case tổng quát.
  - [Use-Case-Specification.md](./03-Business-Analysis/Use-Case-Specification.md) — Đặc tả `UC-01` đến `UC-08` / thông tin chung & điều kiện `FC-01..52`.
  - [User-Stories.md](./03-Business-Analysis/User-Stories.md) — User Stories (`US-01..12`) kèm tiêu chí chấp nhận.
  - [Activity-Diagram/README.md](./03-Business-Analysis/Activity-Diagram/README.md) — 52 ảnh Activity Diagram (`FC-01..FC-52`) trích từ SRS.
  - [Business-Process/Monitoring-and-Alerting-Workflow.md](./03-Business-Analysis/Business-Process/Monitoring-and-Alerting-Workflow.md) — Quy trình nghiệp vụ, 6 DFD (`dfd/`) và 52 Flowchart (`flowcharts/`).
- **[04-UI-UX/](./04-UI-UX/)**
  - [Figma-Link.md](./04-UI-UX/Figma-Link.md) — Giao tiếp người dùng, luồng màn hình (`Wireframe/`) và đặc tả Dashboard từ SRS.
  - [Screen-Flow.png](./04-UI-UX/Screen-Flow.png) — Luồng thao tác vận hành & nghiệm thu trên Grafana.
- **[05-System-Design/](./05-System-Design/)**
  - [System-Architecture.png](./05-System-Design/System-Architecture.png) — Sơ đồ kiến trúc Monitoring Stack, Backend Python & Independent Watchdog.
  - [ERD.png](./05-System-Design/ERD.png) — Sơ đồ thực thể quan hệ logic cho SQLite Backend.
  - [Data-Dictionary.md](./05-System-Design/Data-Dictionary.md) — Từ điển dữ liệu nhãn Prometheus & schema SQLite (`meta`, `alerts`, `incidents`, `dependencies`, `experiments`, `anomaly_events`).
  - [API-Specification.md](./05-System-Design/API-Specification.md) — Đặc tả luồng giao tiếp & API Backend/Demo App.
- **[06-Testing/](./06-Testing/)**
  - [Test-Plan.md](./06-Testing/Test-Plan.md) — Kế hoạch kiểm thử, phương pháp đo module nghiên cứu & quản lý rủi ro.
  - [Test-Cases.md](./06-Testing/Test-Cases.md) — Chi tiết 11 kịch bản kiểm thử (`S1`–`S11`).
  - [RTM.md](./06-Testing/RTM.md) — Ma trận truy vết yêu cầu (`OBJ` ↔ `BR` ↔ `FC` ↔ `NFR` ↔ `Scenario` ↔ `KPI`).
  - [UAT.md](./06-Testing/UAT.md) — Danh sách tiêu chí nghiệm thu (`AC-01..12`).
- **[07-Project-Management/](./07-Project-Management/)**
  - [Product-Backlog.md](./07-Project-Management/Product-Backlog.md) — Product Backlog (`P0/P1/P2`) & sổ đăng ký rủi ro (`R-01..11`).
  - [Task-Assignment.md](./07-Project-Management/Task-Assignment.md) — Phân công & theo dõi tiến độ các Task.
- **[CHANGELOG.md](./CHANGELOG.md)** — Lịch sử thay đổi tài liệu.

---

## 2. Tài liệu kỹ thuật hiện có trong `docs/`

- [alert-parameters.md](./alert-parameters.md) — Đối chiếu tham số ngưỡng ban đầu với baseline (T16).
- [alert-rules.md](./alert-rules.md) — Chi tiết luật cảnh báo.
- [cloud-dc-vs-server.md](./cloud-dc-vs-server.md) — So sánh & mô hình hóa Server, Cloud và Data Center.
- [promql-cheatsheet.md](./promql-cheatsheet.md) — Truy vấn PromQL & đối chiếu dữ liệu baseline.
- [evidence/](./evidence/) — Ảnh minh họa kết quả thực nghiệm.

---

## 3. Thuật ngữ và Từ viết tắt (BRD v1.0)

| Thuật ngữ | Giải thích | Dùng để làm gì trong IMS? |
|---|---|---|
| **BRD** | Business Requirements Document – tài liệu yêu cầu nghiệp vụ | Xác định mục tiêu, phạm vi và tiêu chí nghiệm thu. |
| **IMS** | Infrastructure Monitoring System – hệ thống giám sát hạ tầng | Tên sản phẩm giám sát tập trung của đề tài. |
| **BA** | Business Analyst – phân tích nghiệp vụ | Làm rõ yêu cầu, phạm vi và phối hợp kiểm thử. |
| **CPU / RAM** | Bộ xử lý / bộ nhớ truy cập ngẫu nhiên | Đo tải xử lý và mức sử dụng bộ nhớ của Host. |
| **VM** | Virtual Machine – máy ảo | Tạo nhiều máy chủ Lab trên hạ tầng vật lý. |
| **DC / DCIM** | Data Center / quản lý hạ tầng trung tâm dữ liệu | Phân nhóm hạ tầng và phân tích ảnh hưởng; DCIM hoàn chỉnh ngoài phạm vi. |
| **NOC** | Network Operations Center – trung tâm vận hành mạng | Tham chiếu môi trường vận hành chuyên nghiệp, không thay thế NOC. |
| **API** | Application Programming Interface | Kiểm tra dịch vụ và trao đổi dữ liệu giữa các Module. |
| **KPI** | Key Performance Indicator – chỉ số đánh giá | Đo hiệu quả phát hiện, cảnh báo và phục hồi. |
| **ML / AI** | Machine Learning / Artificial Intelligence | Thử nghiệm phát hiện bất thường; AI hỗ trợ phân tích là mở rộng. |
| **Metric / Exporter** | Chỉ số đo lường / thành phần cung cấp chỉ số | Cung cấp số liệu cho Prometheus để theo dõi tài nguyên. |
| **Target / Endpoint** | Đối tượng thu thập / điểm truy cập dịch vụ | Xác định nơi Prometheus thu thập hoặc Blackbox kiểm tra. |
| **Topology** | Mô hình quan hệ giữa các thành phần | Biểu diễn phụ thuộc để tương quan và phân tích ảnh hưởng. |
| **Incident** | Sự cố gồm một hoặc nhiều cảnh báo liên quan | Gom cảnh báo liên quan để người vận hành xử lý theo sự cố. |
| **Watchdog** | Thành phần giám sát độc lập | Phát hiện IMS lỗi từ môi trường độc lập. |
| **Webhook** | Cơ chế gửi dữ liệu qua HTTP khi có sự kiện | Chuyển sự kiện Alertmanager tới Backend. |
| **MAD** | Median Absolute Deviation – độ lệch tuyệt đối trung vị | Xây dựng baseline ít nhạy với điểm ngoại lệ. |
| **P0–P2** | Mức ưu tiên từ nền tảng đến mở rộng | Phân biệt chức năng bắt buộc và mở rộng. |
| **Prometheus** | Công cụ thu thập và lưu chuỗi thời gian | Scrape Metrics, truy vấn và đánh giá luật cảnh báo. |
| **Grafana** | Công cụ trực quan hóa dữ liệu | Hiển thị ba nhóm Dashboard và lịch sử. |
| **Alertmanager** | Công cụ xử lý cảnh báo Prometheus | Gom nhóm, định tuyến, chống trùng và gửi thông báo. |
| **Node Exporter** | Exporter tài nguyên Linux | Cung cấp CPU, RAM, Disk, Network và Uptime. |
| **cAdvisor** | Công cụ thu thập Metrics Container | Theo dõi tài nguyên từng Container. |
| **Blackbox Exporter** | Công cụ kiểm tra Endpoint từ bên ngoài | Kiểm tra HTTP/API và thời gian phản hồi. |
| **PromQL** | Prometheus Query Language | Truy vấn Metrics, xây dựng Panel và luật cảnh báo. |
| **Docker Compose** | Công cụ quản lý ứng dụng nhiều Container | Tái lập Monitoring Stack và Demo App. |
| **SQLite** | Cơ sở dữ liệu quan hệ dạng tệp | Lưu cảnh báo, Incident và kết quả thực nghiệm. |
| **Self-Monitoring** | Tự giám sát hệ thống Monitoring | Theo dõi sức khỏe từng thành phần IMS. |
| **Alert Correlation** | Tương quan cảnh báo | Liên kết cảnh báo theo thời gian và phụ thuộc. |
| **RCA** | Root Cause Analysis – phân tích nguyên nhân gốc | Đề xuất nguyên nhân nghi ngờ có bằng chứng. |
| **Impact Analysis** | Phân tích phạm vi ảnh hưởng | Xác định thành phần có nguy cơ hoặc đã bị ảnh hưởng. |
| **Deduplication** | Loại thông báo trùng lặp | Giảm thông báo lặp của cùng cảnh báo. |
| **Inhibition** | Ức chế thông báo phụ thuộc | Hạn chế thông báo triệu chứng khi có cảnh báo nguyên nhân phù hợp. |
| **Anomaly Detection** | Phát hiện bất thường | Nhận biết hành vi lệch khỏi baseline lịch sử. |
| **Baseline** | Đường cơ sở tham chiếu | So sánh trạng thái hiện tại với hành vi bình thường. |
| **Auto Discovery** | Tự động phát hiện đối tượng | Tìm Endpoint đủ điều kiện trong mạng được cấp quyền. |
| **CIDR** | Classless Inter-Domain Routing | Biểu diễn dải IP được phép phát hiện. |
| **HA** | High Availability – tính sẵn sàng cao | Phân biệt cơ chế duy trì dịch vụ với Watchdog chỉ phát hiện lỗi. |
| **NFR** | Non-functional Requirement | Xác định chất lượng, bảo mật và khả năng tái lập. |
| **HTTP** | Hypertext Transfer Protocol | Kiểm tra Website/API và chuyển Webhook. |
| **Rack / Zone** | Tủ máy chủ / vùng hạ tầng | Phân nhóm và mô hình hóa phạm vi ảnh hưởng. |
| **Uptime** | Thời gian hoạt động | Theo dõi thời gian từ khi máy khởi động. |
| **Firing / Resolved** | Cảnh báo kích hoạt / đã kết thúc | Ghi nhận vòng đời cảnh báo và độ trễ phục hồi. |

---

## 4. Tài liệu tham khảo (BRD Phụ lục)

1. Prometheus Authors. *Overview – Prometheus Documentation*. https://prometheus.io/docs/introduction/overview/
2. Prometheus Authors. *Alerting overview – Prometheus Documentation*. https://prometheus.io/docs/alerting/latest/overview/
3. OpenTelemetry Authors. *Signals – OpenTelemetry Documentation*. https://opentelemetry.io/docs/concepts/signals/
4. ISO/IEC. (2023). *ISO/IEC 25010:2023 – Systems and software engineering — SQuaRE — Product quality model*. https://www.iso.org/standard/78176.html
