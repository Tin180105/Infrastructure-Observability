# Định hướng Giao diện & UI/UX — IMS (N4.7)

> Nguồn: BRD v1.0 (Mục 1.2, Mục 4.1, Mục 7.2, Mục 8.2).

## 1. Nguyên tắc thiết kế giao diện
- **Grafana là giao diện trực quan chính** của hệ thống IMS; **không bắt buộc** xây dựng Website/Frontend quản trị riêng biệt.
- `demo-app` (`web → api → db`) là đối tượng giả lập để giám sát và gây lỗi trong Lab, **không phải** giao diện sản phẩm IMS.
- Kết quả Incident, nguyên nhân nghi ngờ và phạm vi ảnh hưởng từ Backend được đọc/hiển thị qua nguồn dữ liệu tương thích trên Grafana hoặc API bổ sung (`FC-17`).

## 2. Ba nhóm Dashboard bắt buộc trên Grafana
1. **Host Dashboard (`FC-13`)**:
   - Bộ lọc theo `zone`, `rack`, `host`.
   - Hiển thị CPU (%), RAM (%), Disk (%) theo mountpoint, Network RX/TX (byte/s), Uptime và trạng thái Host.
2. **Service / Container Dashboard (`FC-14`)**:
   - Hiển thị trạng thái Endpoint HTTP/API (`probe_success`), thời gian phản hồi và tài nguyên CPU/RAM theo từng Container (`cAdvisor`).
3. **Self-Monitoring / Stack Health Dashboard (`FC-15`)**:
   - Hiển thị tình trạng sống/chết của Prometheus, Grafana, Alertmanager, Blackbox, trạng thái scrape từng Target và lỗi thu thập.
4. **Hỗ trợ Incident & Lịch sử (`FC-16`, `FC-17`)**:
   - Bộ chọn khoảng thời gian (`Time Range`) để đối chiếu trước/trong/sau sự cố.
   - Hiển thị Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng.
   - *(Mở rộng P1 — `FC-18`)*: Trực quan hóa đồ thị Topology (nút và cạnh phụ thuộc giữa Host, VM, Service).

## 3. Liên kết thiết kế (Figma / Mockup)
- Design / Mockup URL: _(Sử dụng trực tiếp Grafana Provisioning JSON tại `infra/grafana/dashboards/`; bổ sung link Figma nếu nhóm vẽ thêm wireframe cho Incident panel)_

## 4. Luồng màn hình vận hành

![Screen Flow](./Screen-Flow.png)
