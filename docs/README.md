# Tài liệu dự án — Infrastructure Monitoring System (IMS / N4.7)

Tài liệu được phân bổ từ **BRD v1.0** (_22/11/2026_) và **SRS v1.0** (_03/12/2026_). Toàn bộ tài liệu dùng định dạng **Markdown (`.md`)** và ảnh **`.png`** để xem trực tiếp trên GitHub, có hai bản song ngữ: **[`vn/`](./vn/)** (tiếng Việt) và **[`en/`](./en/)** (tiếng Anh).

---

## 1. Thứ tự nên đọc (Đề xuất)

### 1.1. Đọc đầu tiên

1. [README.md (gốc dự án)](../README.md) — Hiểu tổng quan Lab 2 VM, `demo-app` và cách chạy Docker Compose.
2. [Project-Scope.md](./vn/01-Business-Requirements/Project-Scope.md) ([EN](./en/01-Business-Requirements/Project-Scope.md)) — Nắm rõ phạm vi bắt buộc (`P0`), mở rộng (`P1/P2`) và ngoài phạm vi.
3. Mục **4. Thuật ngữ và Từ viết tắt** bên dưới — Thống nhất khái niệm dùng chung.

### 1.2. Thứ tự cho Dev

1. `02-System-Requirements/`: [Functional-Requirements.md](./vn/02-System-Requirements/Functional-Requirements.md) ([EN](./en/02-System-Requirements/Functional-Requirements.md)) và [Business-Rules.md](./vn/02-System-Requirements/Business-Rules.md) ([EN](./en/02-System-Requirements/Business-Rules.md)) — Lọc các `FC` phụ trách và quy tắc bắt buộc `BRL-...`.
2. `05-System-Design/`: [System-Architecture.png](./vn/05-System-Design/System-Architecture.png), [API-Specification.md](./vn/05-System-Design/API-Specification.md) ([EN](./en/05-System-Design/API-Specification.md)), [Data-Dictionary.md](./vn/05-System-Design/Data-Dictionary.md) ([EN](./en/05-System-Design/Data-Dictionary.md)) và [ERD.png](./vn/05-System-Design/ERD.png) — Nắm kiến trúc, luồng giao tiếp, schema SQLite và nhãn Prometheus.
3. `03-Business-Analysis/`: [Monitoring-and-Alerting-Workflow.md](./vn/03-Business-Analysis/Business-Process/Monitoring-and-Alerting-Workflow.md) ([EN](./en/03-Business-Analysis/Business-Process/Monitoring-and-Alerting-Workflow.md)) và [Activity-Diagram/README.md](./vn/03-Business-Analysis/Activity-Diagram/README.md) — Xem Flowchart, DFD và các nhánh xử lý ngoại lệ.
4. Tài liệu & mã nguồn thực tế: [promql-cheatsheet.md](./promql-cheatsheet.md), [alert-rules.md](./alert-rules.md), [docker-compose.yml](../docker-compose.yml), [backend/README.md](../backend/README.md).

### 1.3. Thứ tự cho Tester / QA

1. `02-System-Requirements/`: [Business-Rules.md](./vn/02-System-Requirements/Business-Rules.md) ([EN](./en/02-System-Requirements/Business-Rules.md)) và [Non-Functional-Requirements.md](./vn/02-System-Requirements/Non-Functional-Requirements.md) ([EN](./en/02-System-Requirements/Non-Functional-Requirements.md)) — Nắm ranh giới lỗi/biên và công thức tính KPI.
2. `03-Business-Analysis/` & `04-UI-UX/`: [Use-Case-Specification.md](./vn/03-Business-Analysis/Use-Case-Specification.md) ([EN](./en/03-Business-Analysis/Use-Case-Specification.md)), [User-Stories.md](./vn/03-Business-Analysis/User-Stories.md) ([EN](./en/03-Business-Analysis/User-Stories.md)), [Figma-Link.md](./vn/04-UI-UX/Figma-Link.md) ([EN](./en/04-UI-UX/Figma-Link.md)).
3. `06-Testing/` (đọc theo đúng thứ tự):
   - [Test-Plan.md](./vn/06-Testing/Test-Plan.md) ([EN](./en/06-Testing/Test-Plan.md)) → chiến lược & phương pháp đo.
   - [RTM.md](./vn/06-Testing/RTM.md) ([EN](./en/06-Testing/RTM.md)) → kiểm tra độ phủ `BR ↔ FC`.
   - [Test-Cases.md](./vn/06-Testing/Test-Cases.md) ([EN](./en/06-Testing/Test-Cases.md)) → kịch bản `S1–S11` và tiêu chí từng `FC`.
   - [UAT.md](./vn/06-Testing/UAT.md) ([EN](./en/06-Testing/UAT.md)) → checklist nghiệm thu cuối.
4. Thực hành chạy lỗi & xử lý: [scenarios/README.md](../scenarios/README.md) và thư mục [runbooks/](../runbooks/).

### 1.4. Thứ tự cho BA / PM / Giảng viên & Mentor

1. [BRD.md](./vn/01-Business-Requirements/BRD.md) ([EN](./en/01-Business-Requirements/BRD.md)) và [Stakeholder-List.md](./vn/01-Business-Requirements/Stakeholder-List.md) ([EN](./en/01-Business-Requirements/Stakeholder-List.md)).
2. [Product-Backlog.md](./vn/07-Project-Management/Product-Backlog.md) ([EN](./en/07-Project-Management/Product-Backlog.md)) — Theo dõi `P0/P1/P2` và bảng vấn đề cần chốt (`TBD`).
3. [SRS.md](./vn/02-System-Requirements/SRS.md) ([EN](./en/02-System-Requirements/SRS.md)) — Tra cứu đặc tả chi tiết khi cần.
4. [RTM.md](./vn/06-Testing/RTM.md) và [UAT.md](./vn/06-Testing/UAT.md) — Đối chiếu độ phủ và điều kiện nghiệm thu.

---

## 2. Cấu trúc thư mục tài liệu (`docs/vn/` và `docs/en/`)

- **[01-Business-Requirements/](./vn/01-Business-Requirements/)** ([EN](./en/01-Business-Requirements/))
  - [BRD.md](./vn/01-Business-Requirements/BRD.md) — Toàn văn tài liệu yêu cầu nghiệp vụ v1.0.
  - [Project-Scope.md](./vn/01-Business-Requirements/Project-Scope.md) — Bối cảnh, mục tiêu (`OBJ-01..10`), phạm vi bắt buộc/mở rộng/ngoài phạm vi, tiêu chí nghiệm thu & sản phẩm bàn giao.
  - [Stakeholder-List.md](./vn/01-Business-Requirements/Stakeholder-List.md) — Danh sách các bên liên quan & nhật ký phê duyệt.
- **[02-System-Requirements/](./vn/02-System-Requirements/)** ([EN](./en/02-System-Requirements/))
  - [SRS.md](./vn/02-System-Requirements/SRS.md) — Toàn văn đặc tả yêu cầu phần mềm (`SRS_N47_IMS_v1.0`).
  - [Functional-Requirements.md](./vn/02-System-Requirements/Functional-Requirements.md) — Phân rã phân hệ và đặc tả chi tiết 52 chức năng (`FC-01..52`).
  - [Non-Functional-Requirements.md](./vn/02-System-Requirements/Non-Functional-Requirements.md) — Yêu cầu phi chức năng (`NFR-01..10`) và bộ chỉ số đánh giá KPI.
  - [Business-Rules.md](./vn/02-System-Requirements/Business-Rules.md) — Ma trận phân quyền, quy tắc xử lý & `BRL-01-01..BRL-52-01`.
- **[03-Business-Analysis/](./vn/03-Business-Analysis/)** ([EN](./en/03-Business-Analysis/))
  - [Use-Case-Diagram.png](./vn/03-Business-Analysis/Use-Case-Diagram.png) — Sơ đồ Use Case tổng quát.
  - [Use-Case-Specification.md](./vn/03-Business-Analysis/Use-Case-Specification.md) — Thông tin chung, điều kiện & tiêu chí nghiệm thu `FC-01..52`.
  - [User-Stories.md](./vn/03-Business-Analysis/User-Stories.md) — User Stories (`US-01..12`) kèm tiêu chí chấp nhận.
  - [Activity-Diagram/README.md](./vn/03-Business-Analysis/Activity-Diagram/README.md) — 52 ảnh Activity Diagram (`FC-01..FC-52`) trích từ SRS.
  - [Business-Process/Monitoring-and-Alerting-Workflow.md](./vn/03-Business-Analysis/Business-Process/Monitoring-and-Alerting-Workflow.md) — Quy trình nghiệp vụ, 6 DFD (`DFD/`) và 52 Flowchart (`flowcharts/`).
- **[04-UI-UX/](./vn/04-UI-UX/)** ([EN](./en/04-UI-UX/))
  - [Figma-Link.md](./vn/04-UI-UX/Figma-Link.md) — Giao tiếp người dùng, 6 ảnh luồng màn hình (`Wireframe/`) và đặc tả Dashboard từ SRS.
  - [Screen-Flow.png](./vn/04-UI-UX/Screen-Flow.png) — Luồng thao tác vận hành & nghiệm thu trên Grafana.
- **[05-System-Design/](./vn/05-System-Design/)** ([EN](./en/05-System-Design/))
  - [System-Architecture.png](./vn/05-System-Design/System-Architecture.png) — Sơ đồ kiến trúc Monitoring Stack, Backend Python & Independent Watchdog.
  - [ERD.png](./vn/05-System-Design/ERD.png) — Sơ đồ thực thể quan hệ logic cho SQLite Backend.
  - [Data-Dictionary.md](./vn/05-System-Design/Data-Dictionary.md) — Đặc tả dữ liệu và ánh xạ (`FC-01..52`).
  - [API-Specification.md](./vn/05-System-Design/API-Specification.md) — Tổng quan thiết kế, luồng giao tiếp & xử lý sự kiện tương tác.
- **[06-Testing/](./vn/06-Testing/)** ([EN](./en/06-Testing/))
  - [Test-Plan.md](./vn/06-Testing/Test-Plan.md) — Kiểm chứng NFR, chỉ số đánh giá & điều kiện nghiệm thu.
  - [Test-Cases.md](./vn/06-Testing/Test-Cases.md) — Kịch bản kiểm thử (`S1`–`S11`) & điều kiện nghiệm thu từng `FC`.
  - [RTM.md](./vn/06-Testing/RTM.md) — Ma trận truy vết `BR – FC` (`BR-01..20`).
  - [UAT.md](./vn/06-Testing/UAT.md) — Trang ký & điều kiện nghiệm thu (`5.3`).
- **[07-Project-Management/](./vn/07-Project-Management/)** ([EN](./en/07-Project-Management/))
  - [Product-Backlog.md](./vn/07-Project-Management/Product-Backlog.md) — Phạm vi, danh sách `FC-01..52` & vấn đề cần chốt (`TBD`).
- **[CHANGELOG.md](./CHANGELOG.md)** — Lịch sử thay đổi tài liệu.

---

## 3. Tài liệu kỹ thuật hiện có trong `docs/`

- [design.md](./design.md) — Tài liệu thiết kế tổng quan (bản chính, trỏ sang `05-System-Design/`).
- [T35-correlation-design.md](./T35-correlation-design.md) — Thiết kế tương quan cảnh báo.
- [T38-research-questions.md](./T38-research-questions.md) — Câu hỏi nghiên cứu, mốc đo và chỉ số.
- [alert-parameters.md](./alert-parameters.md) — Đối chiếu tham số ngưỡng ban đầu với baseline (T16).
- [alert-rules.md](./alert-rules.md) — Chi tiết luật cảnh báo.
- [cloud-dc-vs-server.md](./cloud-dc-vs-server.md) — So sánh & mô hình hóa Server, Cloud và Data Center.
- [promql-cheatsheet.md](./promql-cheatsheet.md) — Truy vấn PromQL & đối chiếu dữ liệu baseline.
- [public-datasets.md](./public-datasets.md) — Khảo sát dữ liệu public (T14).
- [evidence/](./evidence/) — Ảnh minh họa kết quả thực nghiệm.

---

## 4. Thuật ngữ và Từ viết tắt (BRD v1.0)

| Thuật ngữ             | Giải thích                                                   | Dùng để làm gì trong IMS?                                                |
| --------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| **BRD**               | Business Requirements Document – tài liệu yêu cầu nghiệp vụ  | Xác định mục tiêu, phạm vi và tiêu chí nghiệm thu.                       |
| **IMS**               | Infrastructure Monitoring System – hệ thống giám sát hạ tầng | Tên sản phẩm giám sát tập trung của đề tài.                              |
| **BA**                | Business Analyst – phân tích nghiệp vụ                       | Làm rõ yêu cầu, phạm vi và phối hợp kiểm thử.                            |
| **CPU / RAM**         | Bộ xử lý / bộ nhớ truy cập ngẫu nhiên                        | Đo tải xử lý và mức sử dụng bộ nhớ của Host.                             |
| **VM**                | Virtual Machine – máy ảo                                     | Tạo nhiều máy chủ Lab trên hạ tầng vật lý.                               |
| **DC / DCIM**         | Data Center / quản lý hạ tầng trung tâm dữ liệu              | Phân nhóm hạ tầng và phân tích ảnh hưởng; DCIM hoàn chỉnh ngoài phạm vi. |
| **NOC**               | Network Operations Center – trung tâm vận hành mạng          | Tham chiếu môi trường vận hành chuyên nghiệp, không thay thế NOC.        |
| **API**               | Application Programming Interface                            | Kiểm tra dịch vụ và trao đổi dữ liệu giữa các Module.                    |
| **KPI**               | Key Performance Indicator – chỉ số đánh giá                  | Đo hiệu quả phát hiện, cảnh báo và phục hồi.                             |
| **ML / AI**           | Machine Learning / Artificial Intelligence                   | Thử nghiệm phát hiện bất thường; AI hỗ trợ phân tích là mở rộng.         |
| **Metric / Exporter** | Chỉ số đo lường / thành phần cung cấp chỉ số                 | Cung cấp số liệu cho Prometheus để theo dõi tài nguyên.                  |
| **Target / Endpoint** | Đối tượng thu thập / điểm truy cập dịch vụ                   | Xác định nơi Prometheus thu thập hoặc Blackbox kiểm tra.                 |
| **Topology**          | Mô hình quan hệ giữa các thành phần                          | Biểu diễn phụ thuộc để tương quan và phân tích ảnh hưởng.                |
| **Incident**          | Sự cố gồm một hoặc nhiều cảnh báo liên quan                  | Gom cảnh báo liên quan để người vận hành xử lý theo sự cố.               |
| **Watchdog**          | Thành phần giám sát độc lập                                  | Phát hiện IMS lỗi từ môi trường độc lập.                                 |
| **Webhook**           | Cơ chế gửi dữ liệu qua HTTP khi có sự kiện                   | Chuyển sự kiện Alertmanager tới Backend.                                 |
| **MAD**               | Median Absolute Deviation – độ lệch tuyệt đối trung vị       | Xây dựng baseline ít nhạy với điểm ngoại lệ.                             |
| **P0–P2**             | Mức ưu tiên từ nền tảng đến mở rộng                          | Phân biệt chức năng bắt buộc và mở rộng.                                 |
| **Prometheus**        | Công cụ thu thập và lưu chuỗi thời gian                      | Scrape Metrics, truy vấn và đánh giá luật cảnh báo.                      |
| **Grafana**           | Công cụ trực quan hóa dữ liệu                                | Hiển thị ba nhóm Dashboard và lịch sử.                                   |
| **Alertmanager**      | Công cụ xử lý cảnh báo Prometheus                            | Gom nhóm, định tuyến, chống trùng và gửi thông báo.                      |
| **Node Exporter**     | Exporter tài nguyên Linux                                    | Cung cấp CPU, RAM, Disk, Network và Uptime.                              |
| **cAdvisor**          | Công cụ thu thập Metrics Container                           | Theo dõi tài nguyên từng Container.                                      |
| **Blackbox Exporter** | Công cụ kiểm tra Endpoint từ bên ngoài                       | Kiểm tra HTTP/API và thời gian phản hồi.                                 |
| **PromQL**            | Prometheus Query Language                                    | Truy vấn Metrics, xây dựng Panel và luật cảnh báo.                       |
| **Docker Compose**    | Công cụ quản lý ứng dụng nhiều Container                     | Tái lập Monitoring Stack và Demo App.                                    |
| **SQLite**            | Cơ sở dữ liệu quan hệ dạng tệp                               | Lưu cảnh báo, Incident và kết quả thực nghiệm.                           |
| **Self-Monitoring**   | Tự giám sát hệ thống Monitoring                              | Theo dõi sức khỏe từng thành phần IMS.                                   |
| **Alert Correlation** | Tương quan cảnh báo                                          | Liên kết cảnh báo theo thời gian và phụ thuộc.                           |
| **RCA**               | Root Cause Analysis – phân tích nguyên nhân gốc              | Đề xuất nguyên nhân nghi ngờ có bằng chứng.                              |
| **Impact Analysis**   | Phân tích phạm vi ảnh hưởng                                  | Xác định thành phần có nguy cơ hoặc đã bị ảnh hưởng.                     |
| **Deduplication**     | Loại thông báo trùng lặp                                     | Giảm thông báo lặp của cùng cảnh báo.                                    |
| **Inhibition**        | Ức chế thông báo phụ thuộc                                   | Hạn chế thông báo triệu chứng khi có cảnh báo nguyên nhân phù hợp.       |
| **Anomaly Detection** | Phát hiện bất thường                                         | Nhận biết hành vi lệch khỏi baseline lịch sử.                            |
| **Baseline**          | Đường cơ sở tham chiếu                                       | So sánh trạng thái hiện tại với hành vi bình thường.                     |
| **Auto Discovery**    | Tự động phát hiện đối tượng                                  | Tìm Endpoint đủ điều kiện trong mạng được cấp quyền.                     |
| **CIDR**              | Classless Inter-Domain Routing                               | Biểu diễn dải IP được phép phát hiện.                                    |
| **HA**                | High Availability – tính sẵn sàng cao                        | Phân biệt cơ chế duy trì dịch vụ với Watchdog chỉ phát hiện lỗi.         |
| **NFR**               | Non-functional Requirement                                   | Xác định chất lượng, bảo mật và khả năng tái lập.                        |
| **HTTP**              | Hypertext Transfer Protocol                                  | Kiểm tra Website/API và chuyển Webhook.                                  |
| **Rack / Zone**       | Tủ máy chủ / vùng hạ tầng                                    | Phân nhóm và mô hình hóa phạm vi ảnh hưởng.                              |
| **Uptime**            | Thời gian hoạt động                                          | Theo dõi thời gian từ khi máy khởi động.                                 |
| **Firing / Resolved** | Cảnh báo kích hoạt / đã kết thúc                             | Ghi nhận vòng đời cảnh báo và độ trễ phục hồi.                           |

---

## 5. Tài liệu tham khảo (BRD Phụ lục)

1. Prometheus Authors. _Overview – Prometheus Documentation_. https://prometheus.io/docs/introduction/overview/
2. Prometheus Authors. _Alerting overview – Prometheus Documentation_. https://prometheus.io/docs/alerting/latest/overview/
3. OpenTelemetry Authors. _Signals – OpenTelemetry Documentation_. https://opentelemetry.io/docs/concepts/signals/
4. ISO/IEC. (2023). _ISO/IEC 25010:2023 – Systems and software engineering — SQuaRE — Product quality model_. https://www.iso.org/standard/78176.html
