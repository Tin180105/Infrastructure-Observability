# Phạm vi & Mục tiêu Dự án — IMS (N4.7)

> Nguồn: BRD v1.0 (22/11/2026) — Trạng thái: Đóng băng để đánh giá chéo (T52), chờ xác nhận phạm vi, KPI và ngưỡng cụ thể từ Giảng viên/Mentor.
> Thời gian đề tài: **18 tuần**.

## 1. Giới thiệu & Bối cảnh

- **Bối cảnh:** Hạ tầng gồm máy chủ vật lý, máy ảo, Container, mạng, cơ sở dữ liệu và dịch vụ phụ thuộc lẫn nhau. Giám sát thủ công khó phát hiện kịp thời sự cố, dễ phát sinh cảnh báo dư thừa và khó xác định phạm vi ảnh hưởng.
- **Mục tiêu định hướng:** Xây dựng Prototype **Infrastructure Monitoring System (IMS)** trong môi trường Lab có kiểm soát, tận dụng Monitoring Stack mã nguồn mở (Prometheus, Grafana, Alertmanager, Node Exporter, cAdvisor, Blackbox Exporter) kết hợp phát triển các Module nghiên cứu riêng (Self-Monitoring, Watchdog độc lập, tương quan cảnh báo, RCA, Impact Analysis, giảm cảnh báo dư thừa, phát hiện bất thường). Hướng tới giảm thời gian phát hiện và phân tích, không cam kết tự sửa lỗi và không thay thế NOC/DCIM chuyên nghiệp.
- **Sản phẩm cuối cùng:** Môi trường Lab tái lập được, 3 nhóm Dashboard Grafana, Backend Python lưu & phân tích sự cố (SQLite), Watchdog độc lập và báo cáo thực nghiệm KPI.

## 2. Mục tiêu dự án (OBJ-01 – OBJ-10)

| Mã | Mục tiêu |
|---|---|
| OBJ-01 | Giám sát nhiều máy chủ, Container, dịch vụ |
| OBJ-02 | Thu thập và hiển thị dữ liệu theo thời gian |
| OBJ-03 | Phát hiện và gửi cảnh báo |
| OBJ-04 | Giám sát Monitoring Stack |
| OBJ-05 | Tương quan cảnh báo |
| OBJ-06 | Xác định nguyên nhân nghi ngờ và phạm vi ảnh hưởng |
| OBJ-07 | Giảm cảnh báo dư thừa |
| OBJ-08 | So sánh phương pháp phát hiện bất thường |
| OBJ-09 | Nghiên cứu Cloud và Data Center |
| OBJ-10 | Mô phỏng sự cố và đánh giá KPI |

## 3. Phạm vi dự án

### 3.1. Phạm vi bắt buộc (P0)
- Ít nhất **hai máy chủ Lab** thu thập CPU, RAM, Disk, Network, Uptime, Container, Website/API.
- **Ba nhóm Dashboard Grafana**: Host Dashboard, Service/Container Dashboard, Stack Health (Self-Monitoring) Dashboard (không xây dựng website quản trị riêng).
- Phát hiện, phân loại, gửi và lưu lịch sử cảnh báo + phục hồi.
- **Self-Monitoring & Independent Watchdog** phát hiện lỗi Stack.
- **Tương quan cảnh báo (Alert Correlation)**, xác định nguyên nhân nghi ngờ (RCA), phân tích phạm vi ảnh hưởng (Impact Analysis), giảm cảnh báo dư thừa (Alert Noise Reduction), phát hiện bất thường (Anomaly Detection) và thực nghiệm đối chứng KPI.
- `demo-app` (Web Nginx – API FastAPI – Database PostgreSQL) là đối tượng được giám sát, không phải giao diện IMS.

### 3.2. Phạm vi mở rộng (P1 / P2 — chỉ làm khi P0 hoàn thành)
- **Auto Discovery & Auto Registration** (P1): chỉ quét dải mạng CIDR được cấp quyền và kiểm tra Exporter; không tự cài Agent hay truy cập máy chưa được phép.
- **Automated Exporter Deployment (Ansible)** (P1), **Cloud Free Trial** (P1 — kiểm soát chi phí), **Topology Visualization** (P1), **ML-Based Anomaly Detection** (P1).
- **AI Incident Assistant** & **Telegram Notification** (P2): không phải tiêu chí nghiệm thu bắt buộc.
- *Đề xuất điều chỉnh từ BRD:* Tích hợp cảnh báo bất thường (`FC-39`) được đề xuất nâng lên **P0** (cần bổ sung Task và thống nhất với Mentor).

### 3.3. Ngoài phạm vi (Out of Scope)
- Hệ thống NOC/DCIM hoàn chỉnh.
- Hạ tầng sản xuất thật, hệ thống điện và làm mát thực tế.
- Cam kết vận hành hàng nghìn máy chủ chưa kiểm thử.
- Tự động khắc phục mọi sự cố (auto-remediation).
- Xây dựng Cloud thương mại hoặc viết lại toàn bộ Monitoring Stack.

## 4. Tiêu chí nghiệm thu & Sản phẩm bàn giao

### 4.1. Tiêu chí nghiệm thu
- **AC-01** (*Bắt buộc*): Giám sát ít nhất hai máy chủ và Metrics cơ bản.
- **AC-02** (*Bắt buộc*): Giám sát Container, Website, API và dịch vụ.
- **AC-03** (*Bắt buộc*): Có ba nhóm Dashboard.
- **AC-04** (*Bắt buộc*): Phát hiện, gửi, lưu cảnh báo và phục hồi.
- **AC-05** (*Bắt buộc*): Watchdog độc lập phát hiện lỗi Stack.
- **AC-06** (*Bắt buộc*): Tương quan theo phụ thuộc, xác định nguyên nhân nghi ngờ và ảnh hưởng.
- **AC-07** (*Bắt buộc*): Đánh giá giảm cảnh báo dư thừa.
- **AC-08** (*Bắt buộc*): So sánh ít nhất hai phương pháp phát hiện bất thường.
- **AC-09** (*Bắt buộc*): Hoàn thành sáu kịch bản bắt buộc và báo cáo KPI thực nghiệm.
- **AC-10** (*Bắt buộc*): Mã nguồn, cấu hình, hướng dẫn tái lập, báo cáo và Demo.
- **AC-11** (*Đề xuất bổ sung*): Kết quả bất thường phải được chuyển thành cảnh báo thực nghiệm có thể truy vết; kết quả Incident phải có cách xem trên Grafana hoặc nguồn hiển thị tương thích.
- **AC-12** (*Đề xuất bổ sung*): Đối với tương quan, cần kiểm thử cả lỗi dây chuyền và hai lỗi độc lập xảy ra đồng thời.

### 4.2. Sản phẩm bàn giao
- IMS Prototype, Monitoring Stack (Docker Compose), Grafana Dashboard, Backend phân tích (Python + SQLite), Self-Monitoring / Watchdog, Module phát hiện bất thường, kịch bản & dữ liệu thực nghiệm, báo cáo KPI, mã nguồn, hướng dẫn triển khai và sử dụng, slide và Demo.
