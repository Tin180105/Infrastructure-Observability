## 2. TỔNG QUAN THIẾT KẾ

Mô hình tổng quan: Monitoring-01 chạy Prometheus, Grafana, Alertmanager, Blackbox và IMS Backend; Host-01 chạy demo-web/API; Host-02 chạy demo-db. Hai Host có Node Exporter và cAdvisor. Watchdog ở miền lỗi độc lập. Rack/Zone là nhãn giả lập.

| Nguồn | Đích | Dữ liệu / giao tiếp |
| --- | --- | --- |
| Node Exporter / cAdvisor | Prometheus | HTTP scrape /metrics |
| Prometheus | Blackbox | HTTP /probe; Blackbox kiểm tra endpoint |
| Grafana | Prometheus | PromQL qua HTTP API |
| Prometheus | Alertmanager | Alert firing/resolved |
| Alertmanager | IMS Backend | Webhook JSON |
| IMS Backend | SQLite | Alert, Incident, Topology, Experiment |
| Grafana | Kết quả Backend | Nguồn dữ liệu/panel tích hợp đề xuất |
| Watchdog | Kênh độc lập | Kiểm tra Stack và thông báo ngoài Stack |

Giao tiếp người dùng: Grafana, cấu hình YAML/CLI được cấp quyền, báo cáo thực nghiệm. Môi trường phát triển/triển khai: Ubuntu, Docker Compose, Python, SQLite và trình duyệt; phiên bản cụ thể khóa trong repository. Giả định: mạng Lab được phép, đồng bộ thời gian, đủ dữ liệu lịch sử; không giả định Cloud thật.

## Luồng màn hình (Mục 3.1.2 – 3.6.2)

### 3.1.2. Luồng màn hình
![3.1.2-luong-man-hinh](./Wireframe/3.1.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

### 3.2.2. Luồng màn hình
![3.2.2-luong-man-hinh](./Wireframe/3.2.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

### 3.3.2. Luồng màn hình
![3.3.2-luong-man-hinh](./Wireframe/3.3.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

### 3.4.2. Luồng màn hình
![3.4.2-luong-man-hinh](./Wireframe/3.4.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

### 3.5.2. Luồng màn hình
![3.5.2-luong-man-hinh](./Wireframe/3.5.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

### 3.6.2. Luồng màn hình
![3.6.2-luong-man-hinh](./Wireframe/3.6.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

### 3.2. Dashboard

#### 3.2.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Dashboard – Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái. |
| Tác nhân | Operator, Viewer, Grafana |
| Trigger | Mở Dashboard hoặc refresh |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

#### 3.2.2. Luồng màn hình

![3.2.2-luong-man-hinh](./Wireframe/3.2.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

#### 3.2.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

#### FC-13 – Host Dashboard | P0 | BR-01, BR-02

Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Host Dashboard |
| Pre-Condition | Grafana có datasource Prometheus |
| Post-Condition | Chọn Host-02 không hiện series Host-01. |

b. Flowchart – Luồng xử lý chính

![FC-13-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-13-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-13-activity](../03-Business-Analysis/Activity-Diagram/FC-13-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| host_id | string | Bộ lọc host |
| time_range | range | Khoảng xem |
| resource_panels | panel | CPU RAM Disk Network Uptime |

Quy tắc xử lý: Truy vấn theo bộ lọc; hiển thị trạng thái và đơn vị.

BRL-13-01: Không trộn host khi lọc

e. Tiêu chí nghiệm thu: Chọn Host-02 không hiện series Host-01.

Tiêu chí nghiệm thu: Chọn Host-02 không hiện series Host-01.

#### FC-14 – Service Dashboard | P0 | BR-03

Hiển thị trạng thái dịch vụ, thời gian phản hồi và tài nguyên Container.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Service Dashboard |
| Pre-Condition | Có probe và cAdvisor |
| Post-Condition | Dừng API: panel probe lỗi dù Host còn chạy. |

b. Flowchart – Luồng xử lý chính

![FC-14-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-14-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-14-activity](../03-Business-Analysis/Activity-Diagram/FC-14-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| service | string | Bộ lọc service |
| probe_success | gauge | Trạng thái |
| latency | gauge | Giây phản hồi |
| container_usage | panel | Tài nguyên |

Quy tắc xử lý: Hiển thị probe, latency và tài nguyên theo dịch vụ.

BRL-14-01: Không gán metric container khác service

e. Tiêu chí nghiệm thu: Dừng API: panel probe lỗi dù Host còn chạy.

Tiêu chí nghiệm thu: Dừng API: panel probe lỗi dù Host còn chạy.

#### FC-15 – Self-Monitoring Dashboard | P0 | BR-09

Hiển thị tình trạng Prometheus, Grafana, Alertmanager, Target và lỗi thu thập.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Stack Dashboard |
| Pre-Condition | Có dữ liệu tự giám sát |
| Post-Condition | Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp. |

b. Flowchart – Luồng xử lý chính

![FC-15-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-15-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-15-activity](../03-Business-Analysis/Activity-Diagram/FC-15-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| component | string | Thành phần stack |
| up | gauge | Scrape |
| health | gauge | Probe |

Quy tắc xử lý: Hiển thị sức khỏe Stack và lỗi scrape; khi Grafana chết dùng Watchdog.

BRL-15-01: Không hiển thị trạng thái khỏe khi nguồn mất

e. Tiêu chí nghiệm thu: Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp.

Tiêu chí nghiệm thu: Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp.

#### FC-16 – Historical Metrics | P0 | BR-02

Cho phép chọn khoảng thời gian để xem xu hướng và đối chiếu sự cố.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng chọn thời gian |
| Pre-Condition | Datasource có dữ liệu lịch sử |
| Post-Condition | Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu. |

b. Flowchart – Luồng xử lý chính

![FC-16-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-16-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-16-activity](../03-Business-Analysis/Activity-Diagram/FC-16-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| from | datetime | Bắt đầu |
| to | datetime | Kết thúc |
| step | duration | Bước truy vấn |

Quy tắc xử lý: Kiểm tra from < to; truy vấn range theo retention.

BRL-16-01: Không nội suy dữ liệu thiếu thành số đo thật

e. Tiêu chí nghiệm thu: Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu.

Tiêu chí nghiệm thu: Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu.

#### FC-17 – Incident Visualization | P0 | BR-06, BR-12

Hiển thị Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Operator mở Incident |
| Pre-Condition | Backend đã lưu kết quả |
| Post-Condition | S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối. |

b. Flowchart – Luồng xử lý chính

![FC-17-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-17-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-17-activity](../03-Business-Analysis/Activity-Diagram/FC-17-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| alert_ids | list | Cảnh báo gốc |
| root_candidate | string | Nguyên nhân nghi ngờ |
| impact | list | Phạm vi |

Quy tắc xử lý: Đọc kết quả Backend; phân biệt suspected và confirmed impact.

BRL-17-01: Không khẳng định nguyên nhân chưa kiểm chứng

e. Tiêu chí nghiệm thu: S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối.

Tiêu chí nghiệm thu: S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối.

#### FC-18 – Topology Visualization | P1 | BR-15

Trực quan hóa các nút và cạnh phụ thuộc giữa Host, VM và Service.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở topology |
| Pre-Condition | Có đồ thị đã kiểm tra |
| Post-Condition | Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh. |

b. Flowchart – Luồng xử lý chính

![FC-18-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-18-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-18-activity](../03-Business-Analysis/Activity-Diagram/FC-18-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| nodes | list | Nút |
| edges | list | Cạnh có hướng |
| selected_node | string | Nút chọn |

Quy tắc xử lý: Vẽ đồ thị từ topology; đánh dấu cạnh phụ thuộc.

BRL-18-01: Không tự tạo cạnh chưa khai báo

e. Tiêu chí nghiệm thu: Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh.

Tiêu chí nghiệm thu: Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh.

#### 3.2.4. Luồng dữ liệu (DFD)

![3.2.4-dfd](../03-Business-Analysis/Business-Process/dfd/3.2.4-dfd.png)

#### 3.2.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Kiểm tra bộ lọc, truy vấn nguồn, hiển thị dữ liệu và lỗi nguồn. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.2.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Grafana → Prometheus / nguồn Incident → Panel. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.
