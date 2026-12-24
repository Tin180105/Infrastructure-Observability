N4 – MẠNG, IoT VÀ HẠ TẦNG SỐ

SOFTWARE REQUIREMENTS SPECIFICATION

N4.7 – XÂY DỰNG HỆ THỐNG GIÁM SÁT MÁY CHỦ, CLOUD VÀ TRUNG TÂM DỮ LIỆU

Infrastructure Monitoring System (IMS)

Mã hiệu dự án: N4.7 – IMS  
Mã hiệu tài liệu: SRS_N47_IMS_v1.0  
Phiên bản: v1.0 – Đóng băng để đánh giá chéo (T52), chưa được phê duyệt  
Căn cứ: BRD_IMS_v1.0

## BẢNG GHI NHẬN THAY ĐỔI TÀI LIỆU

A* – Tạo mới; M – Sửa đổi; D – Xóa bỏ.

| Ngày | Vị trí | Loại | Nguồn gốc | Bản cũ | Mô tả | Bản mới | Người sửa |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 02/12/2026 | Toàn bộ | A* | BRD v1.0 | — | Đặc tả ban đầu | v1.0 | Pham Tan Thong |
| 03/12/2026 | Mục 3 | A* | SRS v1.0 | — | Đặc tả ban đầu | v1.0 | Pham Tan Thong |

## TRANG KÝ

| Vai trò | Họ tên / chữ ký | Ngày |
| --- | --- | --- |
| Người lập | Chưa xác nhận | ………… |
| Người xem xét | Chưa xác nhận | ………… |
| Người phê duyệt | Chưa xác nhận | ………… |

## MỤC LỤC

## 1. GIỚI THIỆU

### 1.1. Mục đích

Đặc tả yêu cầu có thể triển khai và kiểm thử, liên kết BRD với cấu hình Monitoring Stack, Backend, Dashboard và thực nghiệm. Các mã FC giữ nguyên; chi tiết giao diện, dữ liệu và xử lý dưới đây là thiết kế đề xuất, chưa phải kết quả triển khai.

### 1.2. Phạm vi

P0: ít nhất hai Host Linux, giám sát tài nguyên, Container và dịch vụ; ba Dashboard Grafana, cảnh báo, lịch sử, Watchdog độc lập, Topology, tương quan, RCA, ảnh hưởng, giảm nhiễu, phát hiện bất thường và đánh giá. FC-39 là P0 theo BRD nhưng cần bổ sung Task và xác nhận. P1: trực quan hóa Topology, dự báo, tự động phát hiện/đăng ký, triển khai Exporter, tích hợp Cloud và ML nếu đủ nguồn lực. P2: AI Assistant và Telegram (định hướng tương lai). Không xây NOC/DCIM hoàn chỉnh, không giám sát điện/làm mát thực, không bắt buộc Web IMS riêng.

### 1.3. Khái niệm, thuật ngữ

| Thuật ngữ | Giải thích | Dùng để làm gì trong IMS? |
| --- | --- | --- |
| BRD | Business Requirements Document – tài liệu yêu cầu nghiệp vụ | Xác định mục tiêu, phạm vi và tiêu chí nghiệm thu. |
| IMS | Infrastructure Monitoring System – hệ thống giám sát hạ tầng | Tên sản phẩm giám sát tập trung của đề tài. |
| BA | Business Analyst – phân tích nghiệp vụ | Làm rõ yêu cầu, phạm vi và phối hợp kiểm thử. |
| CPU / RAM | Bộ xử lý / bộ nhớ truy cập ngẫu nhiên | Đo tải xử lý và mức sử dụng bộ nhớ của Host. |
| VM | Virtual Machine – máy ảo | Tạo nhiều máy chủ Lab trên hạ tầng vật lý. |
| DC / DCIM | Data Center / quản lý hạ tầng trung tâm dữ liệu | Phân nhóm hạ tầng và phân tích ảnh hưởng; DCIM hoàn chỉnh ngoài phạm vi. |
| NOC | Network Operations Center – trung tâm vận hành mạng | Tham chiếu môi trường vận hành chuyên nghiệp, không thay thế NOC. |
| API | Application Programming Interface – giao diện lập trình ứng dụng | Kiểm tra dịch vụ và trao đổi dữ liệu giữa các Module. |
| KPI | Key Performance Indicator – chỉ số đánh giá | Đo hiệu quả phát hiện, cảnh báo và phục hồi. |
| ML / AI | Machine Learning / Artificial Intelligence | Thử nghiệm phát hiện bất thường; AI hỗ trợ phân tích là mở rộng. |
| Metric / Exporter | Chỉ số đo lường / thành phần cung cấp chỉ số | Cung cấp số liệu cho Prometheus để theo dõi tài nguyên. |
| Target / Endpoint | Đối tượng thu thập / điểm truy cập dịch vụ | Xác định nơi Prometheus thu thập hoặc Blackbox kiểm tra. |
| Topology | Mô hình quan hệ giữa các thành phần | Biểu diễn phụ thuộc để tương quan và phân tích ảnh hưởng. |
| Incident | Sự cố gồm một hoặc nhiều cảnh báo liên quan | Gom cảnh báo liên quan để người vận hành xử lý theo sự cố. |
| Watchdog | Thành phần giám sát độc lập | Phát hiện IMS lỗi từ môi trường độc lập. |
| Webhook | Cơ chế gửi dữ liệu qua HTTP khi có sự kiện | Chuyển sự kiện Alertmanager tới Backend. |
| MAD | Median Absolute Deviation – độ lệch tuyệt đối trung vị | Xây dựng baseline ít nhạy với điểm ngoại lệ. |
| P0–P2 | P0: bắt buộc; P1: nâng cao nếu đủ nguồn lực; P2: định hướng tương lai. | Phân biệt chức năng bắt buộc và mở rộng. |
| Prometheus | Công cụ thu thập và lưu chuỗi thời gian | Scrape Metrics, truy vấn và đánh giá luật cảnh báo. |
| Grafana | Công cụ trực quan hóa dữ liệu | Hiển thị ba nhóm Dashboard và lịch sử. |
| Alertmanager | Công cụ xử lý cảnh báo Prometheus | Gom nhóm, định tuyến, chống trùng và gửi thông báo. |
| Node Exporter | Exporter tài nguyên Linux | Cung cấp CPU, RAM, Disk, Network và Uptime. |
| cAdvisor | Công cụ thu thập Metrics Container | Theo dõi tài nguyên từng Container. |
| Blackbox Exporter | Công cụ kiểm tra Endpoint từ bên ngoài | Kiểm tra HTTP/API và thời gian phản hồi. |
| PromQL | Prometheus Query Language | Truy vấn Metrics, xây dựng Panel và luật cảnh báo. |
| Docker Compose | Công cụ quản lý ứng dụng nhiều Container | Tái lập Monitoring Stack và Demo App. |
| SQLite | Cơ sở dữ liệu quan hệ dạng tệp | Lưu cảnh báo, Incident và kết quả thực nghiệm. |
| Self-Monitoring | Tự giám sát hệ thống Monitoring | Theo dõi sức khỏe từng thành phần IMS. |
| Alert Correlation | Tương quan cảnh báo | Liên kết cảnh báo theo thời gian và phụ thuộc. |
| RCA | Root Cause Analysis – phân tích nguyên nhân gốc | Đề xuất nguyên nhân nghi ngờ có bằng chứng. |
| Impact Analysis | Phân tích phạm vi ảnh hưởng | Xác định thành phần có nguy cơ hoặc đã bị ảnh hưởng. |
| Deduplication | Loại thông báo trùng lặp | Giảm thông báo lặp của cùng cảnh báo. |
| Inhibition | Ức chế thông báo phụ thuộc | Hạn chế thông báo triệu chứng khi có cảnh báo nguyên nhân phù hợp. |
| Anomaly Detection | Phát hiện bất thường | Nhận biết hành vi lệch khỏi baseline lịch sử. |
| Baseline | Đường cơ sở tham chiếu | So sánh trạng thái hiện tại với hành vi bình thường. |
| Auto Discovery | Tự động phát hiện đối tượng | Tìm Endpoint đủ điều kiện trong mạng được cấp quyền. |
| CIDR | Classless Inter-Domain Routing | Biểu diễn dải IP được phép phát hiện. |
| HA | High Availability – tính sẵn sàng cao | Phân biệt cơ chế duy trì dịch vụ với Watchdog chỉ phát hiện lỗi. |
| NFR | Non-functional Requirement | Xác định chất lượng, bảo mật và khả năng tái lập. |
| HTTP | Hypertext Transfer Protocol | Kiểm tra Website/API và chuyển Webhook. |
| Rack / Zone | Tủ máy chủ / vùng hạ tầng | Phân nhóm và mô hình hóa phạm vi ảnh hưởng. |
| Uptime | Thời gian hoạt động | Theo dõi thời gian từ khi máy khởi động. |
| Firing / Resolved | Cảnh báo kích hoạt / đã kết thúc | Ghi nhận vòng đời cảnh báo và đo độ trễ phục hồi. |

### 1.4. Tài liệu tham khảo

| Tên tài liệu | Ngày/phiên bản | Nguồn | Ghi chú |
| --- | --- | --- | --- |
| BRD_IMS_v1.0.docx | v1.0 | Nhóm IMS | Nguồn yêu cầu |

### 1.5. Mô tả tài liệu

Phần 1 giới thiệu; phần 2 tổng quan thiết kế và quyền; phần 3 đặc tả chức năng theo sáu mục của mẫu; phần 4 NFR, phần 5 kiểm thử, truy vết và vấn đề cần chốt (bổ sung để kiểm chứng BRD).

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

### 2.1. Mô hình phân rã phân hệ/chức năng

IMS → Giám sát hạ tầng → FC-01, FC-02, FC-03, FC-04, FC-05, FC-06, FC-07, FC-08, FC-09, FC-10, FC-11, FC-12

IMS → Dashboard → FC-13, FC-14, FC-15, FC-16, FC-17, FC-18

IMS → Cảnh báo → FC-19, FC-20, FC-21, FC-22, FC-23, FC-24, FC-25, FC-26, FC-27

IMS → Nghiên cứu nâng cao → FC-28, FC-29, FC-30, FC-31, FC-32, FC-33, FC-34, FC-35, FC-36, FC-37, FC-38, FC-39

IMS → Kiểm thử và đánh giá → FC-40, FC-41, FC-42, FC-43, FC-44, FC-45

IMS → Mở rộng → FC-46, FC-47, FC-48, FC-49, FC-50, FC-51, FC-52

### 2.2. Bảng ma trận phân quyền

Y: được phép; N: không được phép. Đây là ma trận đề xuất cho Lab, sử dụng quyền Grafana và quyền cấu hình hệ điều hành; không yêu cầu tự xây hệ thống tài khoản.

| Thao tác | Administrator | Operator | Viewer |
| --- | --- | --- | --- |
| Xem Dashboard và lịch sử | Y | Y | Y |
| Cấu hình Target, rule, topology | Y | N | N |
| Xem Incident và bằng chứng | Y | Y | Y |
| Chạy thực nghiệm được phép | Y | Y | N |
| Thay đổi cấu hình Watchdog | Y | N | N |
| Xuất kết quả thực nghiệm | Y | Y | N |

Các luồng, trường dữ liệu và quy tắc BRL trong mục 3 là đặc tả kỹ thuật đề xuất để triển khai BRD v1.0; không phải kết quả kiểm thử hoặc phê duyệt của Mentor. Các tham số thời gian, ngưỡng và giới hạn được chốt trước thực nghiệm. Các trường cấu hình do Administrator quản lý; metric, sự kiện và kết quả do hệ thống sinh, chỉ đọc đối với Operator/Viewer.

## 3. YÊU CẦU CHỨC NĂNG

Mỗi FC có sơ đồ luồng chính và Activity Diagram riêng, đặc tả dữ liệu, quy tắc và tiêu chí kiểm thử. Các sơ đồ là thiết kế logic đề xuất, chưa phải kết quả triển khai.

### 3.1. Giám sát hạ tầng

#### 3.1.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Giám sát hạ tầng – Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape. |
| Tác nhân | Administrator, Prometheus |
| Trigger | Cấu hình hoặc chu kỳ scrape |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

#### 3.1.2. Luồng màn hình

![3.1.2-luong-man-hinh](../04-UI-UX/Wireframe/3.1.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

#### 3.1.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

#### FC-01 – Host Registration | P0 | BR-01, BR-08

Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator khai báo Host |
| Pre-Condition | Có quyền quản trị và endpoint được cấp phép |
| Post-Condition | Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt. |

b. Flowchart – Luồng xử lý chính

![FC-01-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-01-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-01-activity](../03-Business-Analysis/Activity-Diagram/FC-01-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| host_id | string | ID duy nhất |
| endpoint | URL | Địa chỉ /metrics |
| labels | map | Nhãn topology |

Quy tắc xử lý: Kiểm tra định dạng, quyền, trùng ID; kiểm tra scrape trước khi kích hoạt.

BRL-01-01: Không đăng ký ngoài phạm vi được cấp quyền

e. Tiêu chí nghiệm thu: Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt.

Tiêu chí nghiệm thu: Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt.

#### FC-02 – Multi-Host Monitoring | P0 | BR-01

Thu thập đồng thời từ ít nhất hai Host; phân biệt dữ liệu theo instance và nhãn.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ scrape |
| Pre-Condition | Ít nhất hai target đã đăng ký |
| Post-Condition | Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia. |

b. Flowchart – Luồng xử lý chính

![FC-02-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-02-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-02-activity](../03-Business-Analysis/Activity-Diagram/FC-02-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| host_id | string | ID host |
| instance | string | Target scrape |
| up | bool | Kết quả scrape |

Quy tắc xử lý: Scrape theo lịch; tách series theo host.

BRL-02-01: Không trộn series của các host

e. Tiêu chí nghiệm thu: Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia.

Tiêu chí nghiệm thu: Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia.

#### FC-03 – CPU Monitoring | P0 | BR-02

Hiển thị mức sử dụng CPU theo thời gian, phục vụ phát hiện quá tải.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu CPU mới hoặc truy vấn dashboard |
| Pre-Condition | Node Exporter có dữ liệu CPU |
| Post-Condition | Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data. |

b. Flowchart – Luồng xử lý chính

![FC-03-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-03-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-03-activity](../03-Business-Analysis/Activity-Diagram/FC-03-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_cpu_seconds_total | counter | Giây CPU theo mode |
| window | duration | Cửa sổ rate |
| cpu_usage | gauge | Phần trăm CPU |

Quy tắc xử lý: Tính 100 × (1 − tỷ lệ idle) theo cửa sổ; hiển thị %.

BRL-03-01: Không thay dữ liệu thiếu bằng 0

e. Tiêu chí nghiệm thu: Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data.

Tiêu chí nghiệm thu: Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data.

#### FC-04 – RAM Monitoring | P0 | BR-02

Theo dõi bộ nhớ sử dụng và khả dụng, nhận biết xu hướng tăng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu RAM mới |
| Pre-Condition | Có hai metric cùng host |
| Post-Condition | So sánh với free; mẫu thiếu không quy về 0. |

b. Flowchart – Luồng xử lý chính

![FC-04-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-04-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-04-activity](../03-Business-Analysis/Activity-Diagram/FC-04-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_memory_MemTotal_bytes | gauge | Tổng RAM |
| node_memory_MemAvailable_bytes | gauge | RAM khả dụng |
| ram_usage | gauge | Phần trăm RAM |

Quy tắc xử lý: Tính RAM dùng = total − available; hiển thị bytes và %.

BRL-04-01: Không dùng free thay cho available

e. Tiêu chí nghiệm thu: So sánh với free; mẫu thiếu không quy về 0.

Tiêu chí nghiệm thu: So sánh với free; mẫu thiếu không quy về 0.

#### FC-05 – Disk Monitoring | P0 | BR-02

Theo dõi dung lượng filesystem và phần trăm sử dụng; loại trừ mount không phù hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu filesystem mới |
| Pre-Condition | Mount thuộc danh sách giám sát |
| Post-Condition | Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính. |

b. Flowchart – Luồng xử lý chính

![FC-05-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-05-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-05-activity](../03-Business-Analysis/Activity-Diagram/FC-05-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_filesystem_size_bytes | gauge | Dung lượng mount |
| node_filesystem_avail_bytes | gauge | Dung lượng khả dụng |
| mountpoint | string | Điểm mount |

Quy tắc xử lý: Tính % dùng theo mount; loại filesystem giả theo cấu hình.

BRL-05-01: Không cộng phần trăm các mount

e. Tiêu chí nghiệm thu: Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính.

Tiêu chí nghiệm thu: Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính.

#### FC-06 – Network Monitoring | P0 | BR-02

Theo dõi tốc độ nhận/gửi dữ liệu và xu hướng lưu lượng theo interface.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu network mới |
| Pre-Condition | Interface được giám sát |
| Post-Condition | Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ. |

b. Flowchart – Luồng xử lý chính

![FC-06-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-06-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-06-activity](../03-Business-Analysis/Activity-Diagram/FC-06-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_network_receive_bytes_total | counter | Byte nhận |
| node_network_transmit_bytes_total | counter | Byte gửi |
| device | string | Interface |

Quy tắc xử lý: rate theo interface; đơn vị B/s hoặc bit/s nhất quán.

BRL-06-01: Đơn vị B/s hoặc bit/s phải nhất quán

e. Tiêu chí nghiệm thu: Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ.

Tiêu chí nghiệm thu: Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ.

#### FC-07 – Uptime Monitoring | P0 | BR-02

Hiển thị thời gian từ khi Host khởi động để nhận biết restart.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Truy vấn uptime |
| Pre-Condition | Có mẫu boot time mới |
| Post-Condition | Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định. |

b. Flowchart – Luồng xử lý chính

![FC-07-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-07-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-07-activity](../03-Business-Analysis/Activity-Diagram/FC-07-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_boot_time_seconds | gauge | Thời điểm boot |
| timestamp | datetime | Thời điểm mẫu |
| uptime | gauge | Số giây hoạt động |

Quy tắc xử lý: Lấy thời gian hiện tại trừ thời điểm boot.

BRL-07-01: Không suy diễn nguyên nhân restart

e. Tiêu chí nghiệm thu: Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định.

Tiêu chí nghiệm thu: Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định.

#### FC-08 – Host Availability | P0 | BR-01, BR-03

Theo dõi trạng thái scrape và probe; phân biệt mất Exporter với Host ngừng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ kiểm tra |
| Pre-Condition | Có target và probe nếu được cấu hình |
| Post-Condition | Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt. |

b. Flowchart – Luồng xử lý chính

![FC-08-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-08-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-08-activity](../03-Business-Analysis/Activity-Diagram/FC-08-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| up | gauge | Trạng thái scrape |
| probe_success | gauge | Kết quả probe |
| host_id | string | Host |

Quy tắc xử lý: Phân biệt scrape thất bại và probe Host; không suy diễn mất điện.

BRL-08-01: Không kết luận mất điện từ up=0

e. Tiêu chí nghiệm thu: Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt.

Tiêu chí nghiệm thu: Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt.

#### FC-09 – Container Monitoring | P0 | BR-01

Thu thập CPU, RAM và trạng thái Container qua nguồn Metrics phù hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu cAdvisor mới |
| Pre-Condition | cAdvisor hoạt động và có inventory |
| Post-Condition | Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả. |

b. Flowchart – Luồng xử lý chính

![FC-09-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-09-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-09-activity](../03-Business-Analysis/Activity-Diagram/FC-09-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| container_cpu_usage_seconds_total | counter | CPU container |
| container_memory_working_set_bytes | gauge | RAM container |
| container_id | string | ID container |

Quy tắc xử lý: Tính CPU rate, RAM working set; đối chiếu inventory và freshness.

BRL-09-01: Mất metric không đồng nghĩa container dừng

e. Tiêu chí nghiệm thu: Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả.

Tiêu chí nghiệm thu: Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả.

#### FC-10 – Service Monitoring | P0 | BR-03

Kiểm tra Endpoint HTTP/API, trạng thái probe và thời gian phản hồi.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ probe |
| Pre-Condition | Blackbox có module và endpoint hợp lệ |
| Post-Condition | Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị. |

b. Flowchart – Luồng xử lý chính

![FC-10-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-10-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-10-activity](../03-Business-Analysis/Activity-Diagram/FC-10-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| probe_success | gauge | Thành công probe |
| probe_duration_seconds | gauge | Thời gian probe |
| target | URL | Endpoint |

Quy tắc xử lý: Probe HTTP/API theo cấu hình; kiểm tra mã phản hồi và timeout.

BRL-10-01: Không coi HTTP 200 health là toàn bộ ứng dụng khỏe

e. Tiêu chí nghiệm thu: Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị.

Tiêu chí nghiệm thu: Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị.

#### FC-11 – Data Freshness | P0 | BR-02, BR-09

Phát hiện mẫu dữ liệu quá cũ hoặc không còn cập nhật; không thay bằng số 0.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ đánh giá |
| Pre-Condition | Có danh sách series kỳ vọng |
| Post-Condition | Ngắt scrape đủ thời gian: trạng thái stale/no data. |

b. Flowchart – Luồng xử lý chính

![FC-11-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-11-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-11-activity](../03-Business-Analysis/Activity-Diagram/FC-11-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| last_sample_at | datetime | Mốc mẫu cuối |
| freshness_limit | duration | Ngưỡng tuổi mẫu |
| state | enum | Fresh/Stale/No data |

Quy tắc xử lý: So tuổi mẫu với ngưỡng freshness cấu hình; đánh dấu stale/no data.

BRL-11-01: Không biến mẫu thiếu thành 0

e. Tiêu chí nghiệm thu: Ngắt scrape đủ thời gian: trạng thái stale/no data.

Tiêu chí nghiệm thu: Ngắt scrape đủ thời gian: trạng thái stale/no data.

#### FC-12 – Host Grouping | P0 | BR-15, BR-16

Gắn nhãn môi trường, Zone, Rack, Host và Service để lọc và phân tích phụ thuộc.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator cập nhật topology |
| Pre-Condition | Có inventory được xác nhận |
| Post-Condition | Lọc rack/host trả đúng đối tượng. |

b. Flowchart – Luồng xử lý chính

![FC-12-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-12-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-12-activity](../03-Business-Analysis/Activity-Diagram/FC-12-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| env | string | Môi trường |
| zone | string | Vùng |
| rack | string | Rack |
| host | string | Host |
| service | string | Dịch vụ |
| tier | string | Tầng |

Quy tắc xử lý: Chuẩn hóa nhãn và liên kết ID; không dùng rack giả làm bằng chứng vật lý.

BRL-12-01: Rack giả lập không chứng minh vị trí vật lý

e. Tiêu chí nghiệm thu: Lọc rack/host trả đúng đối tượng.

Tiêu chí nghiệm thu: Lọc rack/host trả đúng đối tượng.

#### 3.1.4. Luồng dữ liệu (DFD)

![3.1.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.1.4-dfd.png)

#### 3.1.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Cấu hình target và nhãn; kiểm tra scrape; truy vấn series; hiển thị hoặc No data. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.1.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Exporter / probe → Prometheus TSDB → Grafana. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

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

![3.2.2-luong-man-hinh](../04-UI-UX/Wireframe/3.2.2-luong-man-hinh.png)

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

![3.2.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.2.4-dfd.png)

#### 3.2.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Kiểm tra bộ lọc, truy vấn nguồn, hiển thị dữ liệu và lỗi nguồn. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.2.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Grafana → Prometheus / nguồn Incident → Panel. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.3. Cảnh báo

#### 3.3.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Cảnh báo – Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng. |
| Tác nhân | Administrator, Alertmanager, Operator |
| Trigger | Rule evaluation / webhook |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

#### 3.3.2. Luồng màn hình

![3.3.2-luong-man-hinh](../04-UI-UX/Wireframe/3.3.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

#### 3.3.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

#### FC-19 – Alert Rules | P0 | BR-04

Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator cấu hình rule |
| Pre-Condition | Có metric và quyền cấu hình |
| Post-Condition | Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối. |

b. Flowchart – Luồng xử lý chính

![FC-19-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-19-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-19-activity](../03-Business-Analysis/Activity-Diagram/FC-19-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| expression | string | PromQL |
| threshold | number | Ngưỡng |
| for | duration | Thời gian xác nhận |
| rule_id | string | Mã rule |

Quy tắc xử lý: Kiểm tra cú pháp rule trước reload; giữ cấu hình cũ nếu lỗi.

BRL-19-01: Ngưỡng phải được thống nhất trước thử nghiệm

e. Tiêu chí nghiệm thu: Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối.

Tiêu chí nghiệm thu: Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối.

#### FC-20 – Alert Severity | P0 | BR-04

Phân loại Warning/Critical theo quy tắc đã thống nhất.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Rule tạo alert |
| Pre-Condition | Có chính sách severity |
| Post-Condition | Alert có severity đúng cấu hình. |

b. Flowchart – Luồng xử lý chính

![FC-20-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-20-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-20-activity](../03-Business-Analysis/Activity-Diagram/FC-20-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| rule_id | string | Mã luật |
| severity | enum | Warning/Critical |
| labels | map | Nhãn |

Quy tắc xử lý: Gán Warning/Critical theo rule đã thống nhất.

BRL-20-01: Không tự nâng severity nếu không có luật

e. Tiêu chí nghiệm thu: Alert có severity đúng cấu hình.

Tiêu chí nghiệm thu: Alert có severity đúng cấu hình.

#### FC-21 – Alert Notification | P0 | BR-04

Chuyển thông báo tới điểm nhận được cấu hình, ghi nhận kết quả gửi.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alertmanager nhận alert đủ điều kiện |
| Pre-Condition | Có route và receiver |
| Post-Condition | Webhook nhận payload; lỗi gửi không được tính thành công. |

b. Flowchart – Luồng xử lý chính

![FC-21-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-21-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-21-activity](../03-Business-Analysis/Activity-Diagram/FC-21-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| receiver | string | Điểm nhận |
| payload | object | Dữ liệu alert |
| t_notify | datetime | Mốc nhận webhook |

Quy tắc xử lý: Route qua Alertmanager; ghi nhận thời điểm nhận webhook và lỗi gửi.

BRL-21-01: Không coi gửi webhook là người dùng đã đọc

e. Tiêu chí nghiệm thu: Webhook nhận payload; lỗi gửi không được tính thành công.

Tiêu chí nghiệm thu: Webhook nhận payload; lỗi gửi không được tính thành công.

#### FC-22 – Alert History | P0 | BR-05

Lưu sự kiện firing/resolved, nhãn, thời gian và liên kết Incident để truy vết.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Backend nhận webhook |
| Pre-Condition | Payload hợp lệ |
| Post-Condition | Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết. |

b. Flowchart – Luồng xử lý chính

![FC-22-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-22-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-22-activity](../03-Business-Analysis/Activity-Diagram/FC-22-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| fingerprint | string | Định danh alert |
| status | enum | Firing/Resolved |
| startsAt | datetime | Bắt đầu |
| endsAt | datetime | Kết thúc |

Quy tắc xử lý: Lưu sự kiện gốc idempotent và liên kết Incident.

BRL-22-01: Giữ lịch sử firing/resolved

e. Tiêu chí nghiệm thu: Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết.

Tiêu chí nghiệm thu: Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết.

#### FC-23 – Recovery Detection | P0 | BR-05

Ghi nhận khi điều kiện cảnh báo kết thúc, đối chiếu phục hồi thực tế.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Điều kiện rule kết thúc |
| Pre-Condition | Alert đang firing |
| Post-Condition | Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc. |

b. Flowchart – Luồng xử lý chính

![FC-23-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-23-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-23-activity](../03-Business-Analysis/Activity-Diagram/FC-23-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| status | enum | Trạng thái |
| t_restore | datetime | Mốc phục hồi thực tế |
| t_resolved | datetime | Mốc resolved |

Quy tắc xử lý: Ghi mốc resolved; đối chiếu phục hồi thực tế từ thử nghiệm.

BRL-23-01: Phân biệt resolved với phục hồi đã kiểm chứng

e. Tiêu chí nghiệm thu: Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc.

Tiêu chí nghiệm thu: Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc.

#### FC-24 – Alert Grouping | P0 | BR-13

Gom thông báo theo nhãn và ngữ cảnh, giữ thông tin cảnh báo thành phần.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alertmanager nhận alert |
| Pre-Condition | Có cấu hình grouping |
| Post-Condition | Các alert cùng nhóm nằm trong một thông báo theo cấu hình. |

b. Flowchart – Luồng xử lý chính

![FC-24-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-24-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-24-activity](../03-Business-Analysis/Activity-Diagram/FC-24-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| group_by | list | Nhãn nhóm |
| group_wait | duration | Thời gian chờ |
| group_interval | duration | Khoảng gửi nhóm |

Quy tắc xử lý: Gom thông báo theo nhãn cấu hình; giữ từng alert.

BRL-24-01: Giữ từng alert trong payload

e. Tiêu chí nghiệm thu: Các alert cùng nhóm nằm trong một thông báo theo cấu hình.

Tiêu chí nghiệm thu: Các alert cùng nhóm nằm trong một thông báo theo cấu hình.

#### FC-25 – Alert Deduplication | P0 | BR-13

Hạn chế gửi lại cùng cảnh báo không đổi theo chính sách đã cấu hình.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alert không đổi được đánh giá lại |
| Pre-Condition | Có chính sách lặp |
| Post-Condition | Alert không đổi không gửi lại ngoài chính sách. |

b. Flowchart – Luồng xử lý chính

![FC-25-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-25-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-25-activity](../03-Business-Analysis/Activity-Diagram/FC-25-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| fingerprint | string | Định danh |
| repeat_interval | duration | Khoảng lặp |
| receiver | string | Điểm nhận |

Quy tắc xử lý: Dùng cơ chế Alertmanager; không xóa bằng chứng gốc.

BRL-25-01: Không xóa cảnh báo gốc

e. Tiêu chí nghiệm thu: Alert không đổi không gửi lại ngoài chính sách.

Tiêu chí nghiệm thu: Alert không đổi không gửi lại ngoài chính sách.

#### FC-26 – Alert Inhibition | P0 | BR-13

Hạn chế thông báo triệu chứng khi cảnh báo nguyên nhân phù hợp đang hoạt động.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có alert nguyên nhân và triệu chứng |
| Pre-Condition | Inhibition rule hợp lệ |
| Post-Condition | Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn. |

b. Flowchart – Luồng xử lý chính

![FC-26-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-26-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-26-activity](../03-Business-Analysis/Activity-Diagram/FC-26-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| source_matchers | list | Điều kiện nguồn |
| target_matchers | list | Điều kiện đích |
| equal | list | Nhãn phải bằng nhau |

Quy tắc xử lý: Chỉ inhibit khi nguyên nhân và triệu chứng khớp nhãn.

BRL-26-01: Không chặn host độc lập

e. Tiêu chí nghiệm thu: Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn.

Tiêu chí nghiệm thu: Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn.

#### FC-27 – Alert Stability | P0 | BR-13

Dùng thời gian xác nhận và điều kiện phục hồi phù hợp để giảm dao động.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Rule được đánh giá |
| Pre-Condition | Có chu kỳ evaluation |
| Post-Condition | S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing. |

b. Flowchart – Luồng xử lý chính

![FC-27-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-27-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-27-activity](../03-Business-Analysis/Activity-Diagram/FC-27-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| for | duration | Thời gian duy trì |
| expression | string | Điều kiện |
| recovery_policy | string | Chính sách phục hồi |

Quy tắc xử lý: Xác nhận điều kiện duy trì; kiểm tra spike ngắn.

BRL-27-01: Không kéo dài for tùy tiện để giảm alert

e. Tiêu chí nghiệm thu: S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing.

Tiêu chí nghiệm thu: S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing.

#### 3.3.4. Luồng dữ liệu (DFD)

![3.3.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.3.4-dfd.png)

#### 3.3.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Đánh giá rule, route/group/inhibit, lưu sự kiện và trạng thái; ghi lỗi gửi. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.3.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Prometheus → Alertmanager → Webhook → Backend → SQLite. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.4. Nghiên cứu nâng cao

#### 3.4.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Nghiên cứu nâng cao – Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo. |
| Tác nhân | Backend, Watchdog, Operator, Administrator |
| Trigger | Webhook, lịch phân tích hoặc probe độc lập |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

#### 3.4.2. Luồng màn hình

![3.4.2-luong-man-hinh](../04-UI-UX/Wireframe/3.4.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

#### 3.4.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

#### FC-28 – Self-Monitoring | P0 | BR-09

Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch self-monitoring |
| Pre-Condition | Có endpoint stack và kiểm tra đường gửi |
| Post-Condition | Dừng từng thành phần: phát hiện đúng phần không khả dụng. |

b. Flowchart – Luồng xử lý chính

![FC-28-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-28-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-28-activity](../03-Business-Analysis/Activity-Diagram/FC-28-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| component | string | Thành phần |
| up | gauge | Scrape |
| health_probe | gauge | Probe |
| notification_test | object | Kiểm tra đường gửi |

Quy tắc xử lý: Kiểm tra từng thành phần và đường nhận thông báo.

BRL-28-01: Self-monitoring không thay thế watchdog

e. Tiêu chí nghiệm thu: Dừng từng thành phần: phát hiện đúng phần không khả dụng.

Tiêu chí nghiệm thu: Dừng từng thành phần: phát hiện đúng phần không khả dụng.

#### FC-29 – Independent Watchdog | P0 | BR-10

Kiểm tra IMS từ môi trường độc lập, gửi cảnh báo qua kênh không phụ thuộc IMS.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch watchdog |
| Pre-Condition | Watchdog chạy ngoài miền lỗi IMS |
| Post-Condition | Dừng Stack chính vẫn nhận cảnh báo ngoài Stack. |

b. Flowchart – Luồng xử lý chính

![FC-29-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-29-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-29-activity](../03-Business-Analysis/Activity-Diagram/FC-29-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| health_url | URL | Endpoint IMS |
| timeout | duration | Giới hạn chờ |
| receiver | string | Kênh độc lập |
| failure_count | integer | Số lần lỗi |

Quy tắc xử lý: Probe từ miền lỗi khác; gửi thông báo độc lập, ghi thời điểm.

BRL-29-01: Không phụ thuộc Prometheus/Alertmanager chính

e. Tiêu chí nghiệm thu: Dừng Stack chính vẫn nhận cảnh báo ngoài Stack.

Tiêu chí nghiệm thu: Dừng Stack chính vẫn nhận cảnh báo ngoài Stack.

#### FC-30 – Dependency Management | P0 | BR-15, BR-16

Lưu quan hệ Host–VM–Container–Service phục vụ phân tích sự cố.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator nhập topology |
| Pre-Condition | Có inventory hợp lệ |
| Post-Condition | API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host. |

b. Flowchart – Luồng xử lý chính

![FC-30-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-30-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-30-activity](../03-Business-Analysis/Activity-Diagram/FC-30-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_id | string | ID nút |
| type | enum | Host/VM/Container/Service |
| depends_on | list | Phụ thuộc |
| hosted_on | string | Vị trí |

Quy tắc xử lý: Kiểm tra tham chiếu tồn tại; lưu cạnh có hướng; tránh vòng lặp khi duyệt.

BRL-30-01: Duyệt đồ thị phải có tập visited

e. Tiêu chí nghiệm thu: API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host.

Tiêu chí nghiệm thu: API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host.

#### FC-31 – Alert Correlation | P0 | BR-11

Liên kết cảnh báo theo thời gian, nhãn và quan hệ phụ thuộc; giữ bằng chứng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Backend nhận alert hợp lệ |
| Pre-Condition | Có lịch sử và topology |
| Post-Condition | S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ. |

b. Flowchart – Luồng xử lý chính

![FC-31-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-31-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-31-activity](../03-Business-Analysis/Activity-Diagram/FC-31-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| alert_id | string | ID alert |
| labels | map | Nhãn |
| timestamp | datetime | Mốc alert |
| correlation_window | duration | Cửa sổ |
| graph | object | Đồ thị |

Quy tắc xử lý: Tìm alert trong cửa sổ tương quan và đường phụ thuộc; giữ bằng chứng.

BRL-31-01: Không gom chỉ vì cùng thời điểm

e. Tiêu chí nghiệm thu: S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ.

Tiêu chí nghiệm thu: S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ.

#### FC-32 – Incident Grouping | P0 | BR-11

Tạo Incident có mã riêng, danh sách cảnh báo và trạng thái vòng đời.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có kết quả tương quan |
| Pre-Condition | Alert đã lưu |
| Post-Condition | Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái. |

b. Flowchart – Luồng xử lý chính

![FC-32-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-32-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-32-activity](../03-Business-Analysis/Activity-Diagram/FC-32-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| alert_ids | list | Thành viên |
| state | enum | Open/Resolved |
| updated_at | datetime | Mốc cập nhật |

Quy tắc xử lý: Tạo/cập nhật Incident; đóng khi điều kiện phục hồi được xác nhận.

BRL-32-01: Không đóng incident chỉ vì một alert resolved

e. Tiêu chí nghiệm thu: Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái.

Tiêu chí nghiệm thu: Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái.

#### FC-33 – Root Cause Analysis | P0 | BR-12

Đề xuất nguyên nhân nghi ngờ dựa trên đồ thị và bằng chứng, không khẳng định tuyệt đối.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Incident được cập nhật |
| Pre-Condition | Có alert và quan hệ phụ thuộc |
| Post-Condition | DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý. |

b. Flowchart – Luồng xử lý chính

![FC-33-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-33-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-33-activity](../03-Business-Analysis/Activity-Diagram/FC-33-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| graph | object | Đồ thị |
| probe_evidence | list | Bằng chứng |
| root_candidate | string | Ứng viên |

Quy tắc xử lý: Xếp ứng viên nguyên nhân theo quan hệ và bằng chứng; nếu thiếu ghi unknown.

BRL-33-01: Không khẳng định lỗi vật lý thiếu bằng chứng

e. Tiêu chí nghiệm thu: DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý.

Tiêu chí nghiệm thu: DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý.

#### FC-34 – Impact Analysis | P0 | BR-12

Xác định ảnh hưởng trực tiếp/gián tiếp; phân biệt nguy cơ và ảnh hưởng xác nhận.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có ứng viên RCA |
| Pre-Condition | Đồ thị có cạnh hợp lệ |
| Post-Condition | Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi. |

b. Flowchart – Luồng xử lý chính

![FC-34-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-34-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-34-activity](../03-Business-Analysis/Activity-Diagram/FC-34-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| root_candidate | string | Ứng viên |
| reverse_edges | list | Cạnh ngược |
| observed_status | map | Trạng thái quan sát |
| impact | list | Kết quả |

Quy tắc xử lý: Duyệt thành phần phụ thuộc trực tiếp/gián tiếp; đối chiếu probe.

BRL-34-01: Không coi mọi nút phụ thuộc là đã lỗi

e. Tiêu chí nghiệm thu: Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi.

Tiêu chí nghiệm thu: Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi.

#### FC-35 – Historical Baseline | P0 | BR-14

Xây dựng mức tham chiếu từ dữ liệu lịch sử bình thường theo cửa sổ phù hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch xây baseline |
| Pre-Condition | Có dữ liệu lịch sử đủ mẫu |
| Post-Condition | Baseline tái lập; thiếu mẫu báo không đủ dữ liệu. |

b. Flowchart – Luồng xử lý chính

![FC-35-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-35-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-35-activity](../03-Business-Analysis/Activity-Diagram/FC-35-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| series | list | Chuỗi lịch sử |
| training_window | range | Khoảng huấn luyện |
| baseline | object | Tham số |
| version | string | Phiên bản |

Quy tắc xử lý: Chọn dữ liệu bình thường; tách train/test theo thời gian; lưu tham số.

BRL-35-01: Không dùng tập test để huấn luyện

e. Tiêu chí nghiệm thu: Baseline tái lập; thiếu mẫu báo không đủ dữ liệu.

Tiêu chí nghiệm thu: Baseline tái lập; thiếu mẫu báo không đủ dữ liệu.

#### FC-36 – Anomaly Detection | P0 | BR-14

Phát hiện điểm hoặc khoảng thời gian lệch baseline; ghi nhận điểm bất thường.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu mới |
| Pre-Condition | Baseline hợp lệ |
| Post-Condition | Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố. |

b. Flowchart – Luồng xử lý chính

![FC-36-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-36-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-36-activity](../03-Business-Analysis/Activity-Diagram/FC-36-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| metric_value | number | Mẫu mới |
| baseline | object | Đường cơ sở |
| score | number | Điểm lệch |
| score_threshold | number | Ngưỡng |

Quy tắc xử lý: Tính điểm lệch bằng phương pháp chọn; ghi điểm và thời gian.

BRL-36-01: Bất thường không đồng nghĩa sự cố

e. Tiêu chí nghiệm thu: Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố.

Tiêu chí nghiệm thu: Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố.

#### FC-37 – Predictive Monitoring | P1 | BR-14

Dự báo xu hướng vượt ngưỡng, ví dụ dung lượng Disk; đánh giá sai số.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Chạy thử dự báo |
| Pre-Condition | Có chuỗi phù hợp |
| Post-Condition | Xuất dự báo và sai số trên dữ liệu giữ lại. |

b. Flowchart – Luồng xử lý chính

![FC-37-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-37-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-37-activity](../03-Business-Analysis/Activity-Diagram/FC-37-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| historical_series | list | Chuỗi lịch sử |
| horizon | duration | Chân trời |
| forecast | number | Dự báo |
| error | number | Sai số |

Quy tắc xử lý: Thử predict_linear hoặc phương pháp phù hợp; đánh giá sai số.

BRL-37-01: predict_linear không phải phát hiện bất thường

e. Tiêu chí nghiệm thu: Xuất dự báo và sai số trên dữ liệu giữ lại.

Tiêu chí nghiệm thu: Xuất dự báo và sai số trên dữ liệu giữ lại.

#### FC-38 – Algorithm Comparison | P0 | BR-14

So sánh phương pháp trên cùng dữ liệu có nhãn và điều kiện đo.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm chạy thực nghiệm |
| Pre-Condition | Có ít nhất hai phương pháp và dữ liệu nhãn |
| Post-Condition | Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng. |

b. Flowchart – Luồng xử lý chính

![FC-38-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-38-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-38-activity](../03-Business-Analysis/Activity-Diagram/FC-38-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| method | string | Phương pháp |
| dataset | string | Bộ dữ liệu |
| split | range | Phân chia |
| ground_truth | list | Nhãn thật |

Quy tắc xử lý: So sánh ít nhất hai phương pháp cùng dữ liệu và quy tắc đánh giá.

BRL-38-01: Không chỉnh ngưỡng dựa trên test

e. Tiêu chí nghiệm thu: Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng.

Tiêu chí nghiệm thu: Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng.

#### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04

Chuyển kết quả bất thường thành cảnh báo thực nghiệm có nhãn, thời gian và bằng chứng; hạn chế gửi lặp. Cần bổ sung Task tích hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | FC-36 phát hiện bất thường |
| Pre-Condition | Có đường tích hợp cảnh báo thử nghiệm |
| Post-Condition | Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp. |

b. Flowchart – Luồng xử lý chính

![FC-39-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-39-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-39-activity](../03-Business-Analysis/Activity-Diagram/FC-39-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| anomaly_id | string | Mã bất thường |
| score | number | Điểm |
| metric | string | Metric |
| evidence | object | Bằng chứng |

Quy tắc xử lý: Chuyển kết quả thành cảnh báo thực nghiệm; gắn ID và hạn chế lặp.

BRL-39-01: Phân biệt alert thực nghiệm với rule ngưỡng

e. Tiêu chí nghiệm thu: Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp.

Tiêu chí nghiệm thu: Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp.

#### 3.4.4. Luồng dữ liệu (DFD)

![3.4.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.4.4-dfd.png)

#### 3.4.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Xác thực sự kiện, tương quan, duyệt phụ thuộc, tính baseline; giữ bằng chứng và ghi lỗi. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.4.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Alert + graph + metric → Python → SQLite → kết quả; Watchdog → kênh độc lập. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.5. Kiểm thử và đánh giá

#### 3.5.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Kiểm thử và đánh giá – Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab. |
| Tác nhân | Nhóm kiểm thử, Administrator |
| Trigger | Chạy kịch bản được phép |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

#### 3.5.2. Luồng màn hình

![3.5.2-luong-man-hinh](../04-UI-UX/Wireframe/3.5.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

#### 3.5.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

#### FC-40 – Fault Simulation | P0 | BR-07, BR-08

Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Tester bắt đầu thử nghiệm |
| Pre-Condition | Lab được cấp phép và có cleanup |
| Post-Condition | S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục. |

b. Flowchart – Luồng xử lý chính

![FC-40-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-40-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-40-activity](../03-Business-Analysis/Activity-Diagram/FC-40-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| scenario_id | string | Mã kịch bản |
| target | string | Đối tượng |
| timeout | duration | Giới hạn |
| cleanup | string | Khôi phục |

Quy tắc xử lý: Chỉ chạy lỗi được phép trong Lab; có timeout và khôi phục.

BRL-40-01: Không tạo lỗi trên production

e. Tiêu chí nghiệm thu: S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục.

Tiêu chí nghiệm thu: S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục.

#### FC-41 – Experiment Tracking | P0 | BR-07

Lưu mã lần thử, kịch bản, cấu hình, mốc thời gian và ground truth.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Bắt đầu lần thử |
| Pre-Condition | Có kịch bản đã chốt |
| Post-Condition | Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu. |

b. Flowchart – Luồng xử lý chính

![FC-41-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-41-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-41-activity](../03-Business-Analysis/Activity-Diagram/FC-41-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| run_id | string | Mã lần thử |
| scenario_id | string | Kịch bản |
| config_version | string | Phiên bản |
| timestamps | map | Mốc thời gian |
| ground_truth | object | Nhãn thật |

Quy tắc xử lý: Lưu ground truth, phiên bản và các mốc đo UTC.

BRL-41-01: Không sửa mốc để làm đẹp KPI

e. Tiêu chí nghiệm thu: Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu.

Tiêu chí nghiệm thu: Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu.

#### FC-42 – KPI Calculation | P0 | BR-07

Tính độ trễ phát hiện, thông báo, phục hồi và tỷ lệ phát hiện.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Kết thúc lần thử |
| Pre-Condition | Có mốc thời gian cùng chuẩn |
| Post-Condition | Đối chiếu phép tính thủ công; phân biệt webhook với người nhận. |

b. Flowchart – Luồng xử lý chính

![FC-42-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-42-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-42-activity](../03-Business-Analysis/Activity-Diagram/FC-42-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| t_inject | datetime | Tiêm lỗi |
| t_firing | datetime | Firing |
| t_notify | datetime | Nhận thông báo |
| t_restore | datetime | Khôi phục |
| t_resolved | datetime | Resolved |

Quy tắc xử lý: Tính chênh lệch mốc hợp lệ; không thay thiếu bằng 0.

BRL-42-01: Không thay thiếu bằng 0

e. Tiêu chí nghiệm thu: Đối chiếu phép tính thủ công; phân biệt webhook với người nhận.

Tiêu chí nghiệm thu: Đối chiếu phép tính thủ công; phân biệt webhook với người nhận.

#### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07

So sánh số thông báo trước/sau và kiểm tra không bỏ sót sự cố quan trọng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có hai lượt thử so sánh |
| Pre-Condition | Cùng kịch bản và cửa sổ |
| Post-Condition | Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A. |

b. Flowchart – Luồng xử lý chính

![FC-43-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-43-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-43-activity](../03-Business-Analysis/Activity-Diagram/FC-43-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| baseline_count | integer | Số thông báo gốc |
| proposed_count | integer | Số sau xử lý |
| missed_incidents | integer | Sự cố bỏ sót |

Quy tắc xử lý: So cùng kịch bản, cùng cửa sổ; kiểm tra sự cố bị bỏ sót.

BRL-43-01: Giảm thông báo không được che sự cố quan trọng

e. Tiêu chí nghiệm thu: Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A.

Tiêu chí nghiệm thu: Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A.

#### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07

Đối chiếu Incident, nguyên nhân và ảnh hưởng với ground truth.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Kết thúc thử correlation |
| Pre-Condition | Có ground truth độc lập |
| Post-Condition | Có kết quả đúng/sai và precision/recall ảnh hưởng. |

b. Flowchart – Luồng xử lý chính

![FC-44-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-44-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-44-activity](../03-Business-Analysis/Activity-Diagram/FC-44-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| predicted_incidents | list | Nhóm dự đoán |
| ground_truth | list | Nhãn thật |
| predicted_impact | list | Ảnh hưởng dự đoán |

Quy tắc xử lý: Đối chiếu nhóm, nguyên nhân, tập ảnh hưởng với nhãn thật.

BRL-44-01: Không dùng dự đoán làm ground truth

e. Tiêu chí nghiệm thu: Có kết quả đúng/sai và precision/recall ảnh hưởng.

Tiêu chí nghiệm thu: Có kết quả đúng/sai và precision/recall ảnh hưởng.

#### FC-45 – Experiment Report | P0 | BR-07, BR-08

Xuất kết quả thực nghiệm và nêu giới hạn, điều kiện tái lập.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Tester yêu cầu xuất kết quả |
| Pre-Condition | Có dữ liệu thực nghiệm |
| Post-Condition | Người khác tái lập được phép đo từ bằng chứng. |

b. Flowchart – Luồng xử lý chính

![FC-45-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-45-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-45-activity](../03-Business-Analysis/Activity-Diagram/FC-45-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| run_ids | list | Lần thử |
| kpi | object | Chỉ số |
| versions | map | Phiên bản |
| report | document | Báo cáo |

Quy tắc xử lý: Xuất CSV/báo cáo kèm cấu hình, giới hạn, lần chạy thất bại.

BRL-45-01: Không loại lần thất bại mà không giải thích

e. Tiêu chí nghiệm thu: Người khác tái lập được phép đo từ bằng chứng.

Tiêu chí nghiệm thu: Người khác tái lập được phép đo từ bằng chứng.

#### 3.5.4. Luồng dữ liệu (DFD)

![3.5.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.5.4-dfd.png)

#### 3.5.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Ghi ground truth, gây lỗi, quan sát, khôi phục, tính KPI và xuất báo cáo. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.5.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Fault script → Lab → IMS → Experiment store → KPI. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

### 3.6. Mở rộng

#### 3.6.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Mở rộng – Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics. |
| Tác nhân | Administrator, Operator |
| Trigger | Kích hoạt mở rộng đã duyệt |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

#### 3.6.2. Luồng màn hình

![3.6.2-luong-man-hinh](../04-UI-UX/Wireframe/3.6.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

#### 3.6.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

#### FC-46 – Auto Discovery | P1 | BR-17

Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator chạy discovery |
| Pre-Condition | Có allowlist và quyền |
| Post-Condition | Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công. |

b. Flowchart – Luồng xử lý chính

![FC-46-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-46-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-46-activity](../03-Business-Analysis/Activity-Diagram/FC-46-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| cidr | string | Dải được phép |
| endpoint | URL | Endpoint |
| scan_rate | number | Giới hạn tốc độ |

Quy tắc xử lý: Chỉ phát hiện trong allowlist; giới hạn tốc độ.

BRL-46-01: Không quét ngoài mạng được phép

e. Tiêu chí nghiệm thu: Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công.

Tiêu chí nghiệm thu: Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công.

#### FC-47 – Auto Registration | P1 | BR-17

Kiểm tra Exporter, loại trùng và cập nhật Target hợp lệ vào Prometheus.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Ứng viên được xác nhận |
| Pre-Condition | FC-46 có kết quả và quyền |
| Post-Condition | Target hợp lệ được thêm; lỗi không phá cấu hình. |

b. Flowchart – Luồng xử lý chính

![FC-47-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-47-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-47-activity](../03-Business-Analysis/Activity-Diagram/FC-47-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| candidate | object | Ứng viên |
| host_id | string | ID |
| labels | map | Nhãn |

Quy tắc xử lý: Xác minh exporter, loại trùng, xác nhận quyền trước cập nhật.

BRL-47-01: Discovery không đồng nghĩa đăng ký thành công

e. Tiêu chí nghiệm thu: Target hợp lệ được thêm; lỗi không phá cấu hình.

Tiêu chí nghiệm thu: Target hợp lệ được thêm; lỗi không phá cấu hình.

#### FC-48 – Automated Exporter Deployment | P1 | BR-18

Thử tự động cài và cấu hình Exporter bằng công cụ quản trị được cấp quyền.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator yêu cầu triển khai |
| Pre-Condition | Có quyền quản trị host |
| Post-Condition | Cài exporter trên Host thử và xác minh scrape. |

b. Flowchart – Luồng xử lý chính

![FC-48-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-48-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-48-activity](../03-Business-Analysis/Activity-Diagram/FC-48-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| inventory | list | Host |
| credential_ref | secret_ref | Tham chiếu bí mật |
| exporter_version | string | Phiên bản |

Quy tắc xử lý: Dùng công cụ quản trị được phép; không lưu secret trong repo.

BRL-48-01: Không lưu credential trong repo

e. Tiêu chí nghiệm thu: Cài exporter trên Host thử và xác minh scrape.

Tiêu chí nghiệm thu: Cài exporter trên Host thử và xác minh scrape.

#### FC-49 – Cloud Monitoring Integration | P1 | BR-18

Thử giám sát VM Cloud và kiểm soát chi phí, quyền truy cập.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm quyết định thử Cloud |
| Pre-Condition | Có tài khoản và ngân sách được duyệt |
| Post-Condition | Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật. |

b. Flowchart – Luồng xử lý chính

![FC-49-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-49-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-49-activity](../03-Business-Analysis/Activity-Diagram/FC-49-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| cloud_vm | string | VM |
| budget | number | Giới hạn phí |
| access | config | Quyền truy cập |
| metrics | list | Metric |

Quy tắc xử lý: Giới hạn chi phí, bảo vệ endpoint, thu hồi tài nguyên sau thử.

BRL-49-01: Không công khai exporter tùy tiện

e. Tiêu chí nghiệm thu: Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật.

Tiêu chí nghiệm thu: Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật.

#### FC-50 – ML-Based Anomaly Detection | P1 | BR-19

Thử Isolation Forest hoặc phương pháp ML phù hợp, so sánh với baseline.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm thử ML |
| Pre-Condition | Có dữ liệu và phương pháp baseline |
| Post-Condition | Báo cáo cùng KPI FC-38. |

b. Flowchart – Luồng xử lý chính

![FC-50-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-50-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-50-activity](../03-Business-Analysis/Activity-Diagram/FC-50-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| features | list | Đặc trưng |
| model_version | string | Phiên bản |
| train_test | range | Phân chia |
| score | number | Điểm |

Quy tắc xử lý: Thử Isolation Forest; tách train/test và so baseline.

BRL-50-01: Không dùng test để fit scaler/model

e. Tiêu chí nghiệm thu: Báo cáo cùng KPI FC-38.

Tiêu chí nghiệm thu: Báo cáo cùng KPI FC-38.

#### FC-51 – AI Incident Assistant | P2 | BR-20

Tóm tắt bằng chứng sự cố và đề xuất hướng xử lý có kiểm chứng, không tự thực thi.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Operator yêu cầu hỗ trợ |
| Pre-Condition | Có incident và quyền đọc |
| Post-Condition | Đề xuất được người vận hành kiểm chứng. |

b. Flowchart – Luồng xử lý chính

![FC-51-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-51-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-51-activity](../03-Business-Analysis/Activity-Diagram/FC-51-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| evidence | list | Bằng chứng |
| summary | text | Tóm tắt |
| recommendation | text | Gợi ý |

Quy tắc xử lý: Tóm tắt bằng chứng, nêu thiếu dữ liệu; không tự thực thi.

BRL-51-01: Không tự thực thi thao tác khắc phục

e. Tiêu chí nghiệm thu: Đề xuất được người vận hành kiểm chứng.

Tiêu chí nghiệm thu: Đề xuất được người vận hành kiểm chứng.

#### FC-52 – Telegram Notification | P2 | BR-20

Gửi thông báo cảnh báo và phục hồi qua Telegram nếu được cấu hình.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alert đủ điều kiện gửi Telegram |
| Pre-Condition | Có bot và kênh được cấp quyền |
| Post-Condition | Thông báo thử đến đúng kênh; không lộ token. |

b. Flowchart – Luồng xử lý chính

![FC-52-flowchart](../03-Business-Analysis/Business-Process/flowcharts/FC-52-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ

![FC-52-activity](../03-Business-Analysis/Activity-Diagram/FC-52-activity.png)

d. Đặc tả dữ liệu và ánh xạ

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| bot_token | secret | Bí mật bot |
| chat_id | string | Kênh nhận |
| alert | object | Cảnh báo |
| send_status | enum | Kết quả gửi |

Quy tắc xử lý: Gửi firing/resolved qua kênh Telegram cấu hình; ghi lỗi.

BRL-52-01: Không lộ token trong log

e. Tiêu chí nghiệm thu: Thông báo thử đến đúng kênh; không lộ token.

Tiêu chí nghiệm thu: Thông báo thử đến đúng kênh; không lộ token.

#### 3.6.4. Luồng dữ liệu (DFD)

![3.6.4-dfd](../03-Business-Analysis/Business-Process/DFD/3.6.4-dfd.png)

#### 3.6.5. Mô tả luồng dữ liệu

| Bước | Tác nhân / nguồn | Hệ thống xử lý |
| --- | --- | --- |
| 1 | Tác nhân hoặc lịch tự động | Nhận dữ liệu và kiểm tra quyền/cấu hình. |
| 2 | Nguồn dữ liệu liên quan | Chỉ kích hoạt nếu được duyệt; xác thực quyền, xử lý lỗi và lưu kết quả. |
| 3 | Hệ thống đích | Ghi kết quả, trạng thái và thời gian; hiển thị nếu có giao diện. |

#### 3.6.6. Xử lý luồng sự kiện tương tác

Luồng thành công: Nguồn được phép → module mở rộng → kết quả. Luồng ngoại lệ: dữ liệu không hợp lệ hoặc nguồn không khả dụng phải ghi lỗi có ngữ cảnh; không tạo kết quả thành công giả. Với cập nhật cấu hình/lưu dữ liệu, giữ bản hợp lệ trước đó hoặc rollback khi thất bại. Với tiến trình định kỳ, lần chạy tiếp theo theo lịch cấu hình; chính sách retry cần chốt.

## 4. YÊU CẦU PHI CHỨC NĂNG

| Mã | Nhóm | Yêu cầu BRD | Cách kiểm chứng đề xuất |
| --- | --- | --- | --- |
| NFR-01 | Hiệu năng | Thu thập và xử lý phù hợp mục tiêu | Đo scrape, query, xử lý webhook và độ trễ; mục tiêu TBD. |
| NFR-02 | Mở rộng | Bổ sung máy chủ không đổi toàn bộ kiến trúc | Thêm Host thứ hai và target mới không đổi kiến trúc. |
| NFR-03 | Tin cậy | Phát hiện mất dữ liệu và lỗi Stack | Dừng exporter/Stack; kiểm tra freshness và Watchdog. |
| NFR-04 | Bảo mật | Chỉ giám sát đối tượng được cấp quyền | Kiểm tra allowlist, quyền cấu hình, secret không nằm trong repo. |
| NFR-05 | Sử dụng | Dashboard rõ ràng | Kiểm tra bộ lọc, đơn vị, trạng thái No data. |
| NFR-06 | Bảo trì | Cấu hình và mã nguồn rõ ràng | Kiểm tra README, cấu hình có phiên bản, test rule. |
| NFR-07 | Tái lập | Triển khai và kiểm thử lại được | Clone sạch, chạy Compose và kịch bản lại. |
| NFR-08 | Nhất quán | Đối chiếu theo thời gian và đối tượng | Đồng bộ UTC, ID đối tượng, timestamp; đối chiếu log. |
| NFR-09 | An toàn | Gây lỗi trong Lab | Chỉ Lab, timeout và cleanup; không gây lỗi production. |
| NFR-10 | Kiểm chứng | Xác minh nội dung AI bằng thực nghiệm | Đối chiếu kết quả AI với bằng chứng và thực nghiệm. |

## 5. KIỂM THỬ, TRUY VẾT VÀ NGHIỆM THU

| Mã | Kịch bản | Mục tiêu | Phạm vi |
| --- | --- | --- | --- |
| S1 | CPU quá tải | Phát hiện và cảnh báo | Bắt buộc |
| S2 | Disk gần đầy | Cảnh báo dung lượng | Bắt buộc |
| S3 | Dịch vụ ngừng | Phát hiện Endpoint lỗi | Bắt buộc |
| S4 | CPU tăng ngắn hạn | Hạn chế cảnh báo thừa | Bắt buộc |
| S5 | Rò rỉ bộ nhớ | Phát hiện xu hướng RAM | Mở rộng |
| S6 | Sự cố dây chuyền | Tương quan và ảnh hưởng | Bắt buộc |
| S7 | Chập chờn | Hạn chế cảnh báo lặp | Mở rộng |
| S8 | Stack lỗi | Watchdog cảnh báo | Bắt buộc |
| S9 | Máy chủ ngừng | Phân tích dịch vụ phụ thuộc | Mở rộng |
| S10 | Bất thường dưới ngưỡng | So sánh phương pháp | Đề xuất |
| S11 | Máy chủ mới | Kiểm tra Auto Discovery | Mở rộng |

### 5.1. Chỉ số đánh giá

Mốc UTC: t_inject (gây lỗi), t_firing (kích hoạt), t_notify (điểm nhận đo được), t_restore (phục hồi thực tế), t_resolved (ghi nhận kết thúc). Detection Time = t_firing − t_inject; Notification Time = t_notify − t_firing; E2E = t_notify − t_inject; Recovery Detection Time = t_resolved − t_restore. Thiếu mốc: N/A. Không coi webhook receipt là thông báo tới người dùng.

| KPI | Ý nghĩa |
| --- | --- |
| Detection Time | Từ gây lỗi đến phát hiện |
| Notification Time | Từ kích hoạt đến nhận thông báo tại điểm đo |
| End-to-End Alert Time | Từ gây lỗi đến nhận thông báo |
| Recovery Detection Time | Từ phục hồi thực tế đến ghi nhận |
| Detection Rate | Tỷ lệ sự cố phát hiện |
| Data Collection Success Rate | Tỷ lệ thu thập thành công |

| KPI | Ý nghĩa |
| --- | --- |
| Alert Reduction Rate | Tỷ lệ giảm thông báo |
| Correlation Accuracy | Độ chính xác gom sự cố |
| Root Cause Accuracy | Tỷ lệ đúng nguyên nhân đã biết |
| Impact Precision | Tỷ lệ dự đoán ảnh hưởng đúng |
| Impact Recall | Tỷ lệ ảnh hưởng thực tế được phát hiện |

| KPI | Ý nghĩa |
| --- | --- |
| Precision | Tỷ lệ phát hiện đúng trong số dự đoán |
| Recall | Tỷ lệ bất thường thực tế được phát hiện |
| F1-score | Tổng hợp Precision và Recall |
| False Positive Rate | Tỷ lệ bình thường bị báo sai |
| Detection Delay | Độ trễ phát hiện |
| False Alerts per Day | Số cảnh báo sai mỗi ngày |

Detection Rate = số sự cố phát hiện / số sự cố thật; Collection Success Rate = scrape thành công / tổng lần scrape; Alert Reduction Rate = (số thông báo trước − sau)/số trước. Precision = TP/(TP+FP); Recall = TP/(TP+FN); F1 = 2PR/(P+R); FPR = FP/(FP+TN). Mẫu số 0 ghi N/A; định nghĩa đơn vị đánh giá theo lần thử hoặc sự kiện phải thống nhất trước đo.

### 5.2. Ma trận truy vết BR – FC

| BR | Yêu cầu | Ưu tiên | FC liên quan |
| --- | --- | --- | --- |
| BR-01 | Giám sát tập trung nhiều máy chủ và dịch vụ | P0 | FC-01, FC-02, FC-08, FC-09, FC-13 |
| BR-02 | Cung cấp dữ liệu tài nguyên và xu hướng | P0 | FC-03, FC-04, FC-05, FC-06, FC-07, FC-11, FC-13, FC-16 |
| BR-03 | Phát hiện dịch vụ ngừng hoạt động | P0 | FC-08, FC-10, FC-14 |
| BR-04 | Phân loại và gửi cảnh báo | P0 | FC-19, FC-20, FC-21, FC-39 |
| BR-05 | Lưu cảnh báo và phục hồi | P0 | FC-22, FC-23 |
| BR-06 | Hỗ trợ phân tích và xử lý sự cố | P0 | FC-17 |
| BR-07 | Mô phỏng sự cố và đánh giá KPI | P0 | FC-40, FC-41, FC-42, FC-43, FC-44, FC-45 |
| BR-08 | Môi trường có khả năng tái lập | P0 | FC-01, FC-40, FC-45 |
| BR-09 | Giám sát Monitoring Stack | P0 | FC-11, FC-15, FC-28 |
| BR-10 | Phát hiện IMS lỗi từ thành phần độc lập | P0 | FC-29 |
| BR-11 | Tương quan cảnh báo | P0 | FC-31, FC-32, FC-44 |
| BR-12 | Xác định nguyên nhân nghi ngờ và ảnh hưởng | P0 | FC-17, FC-33, FC-34, FC-44 |
| BR-13 | Hạn chế cảnh báo dư thừa | P0 | FC-24, FC-25, FC-26, FC-27, FC-43 |
| BR-14 | So sánh phương pháp phát hiện bất thường | P0 | FC-35, FC-36, FC-37, FC-38, FC-39 |
| BR-15 | Mô hình hóa quan hệ Host, Container, Service | P0 | FC-12, FC-18, FC-30 |
| BR-16 | Nghiên cứu Server, Cloud, DC | P0 | FC-12, FC-30 |
| BR-17 | Tự động phát hiện và đăng ký máy chủ | P1 | FC-46, FC-47 |
| BR-18 | Tích hợp Cloud và triển khai Exporter hàng loạt | P1 | FC-48, FC-49 |
| BR-19 | Ứng dụng Machine Learning | P1 | FC-50 |
| BR-20 | AI Assistant và Telegram | P2 | FC-51, FC-52 |

### 5.3. Điều kiện nghiệm thu và vấn đề cần chốt

Nghiệm thu P0: ít nhất hai Host, ba Dashboard, cảnh báo/lịch sử, Watchdog độc lập, tương quan và ảnh hưởng, giảm nhiễu, so sánh ít nhất hai phương pháp bất thường, sáu kịch bản bắt buộc và KPI đo thực tế, repository tái lập.

| Vấn đề | Trạng thái / quyết định cần xác nhận |
| --- | --- |
| Ngưỡng, for, scrape interval, retention, KPI mục tiêu | TBD – Mentor/nhóm thống nhất sau đo baseline. |
| FC-39 | P0 theo BRD; bổ sung Task và xác nhận phạm vi. |
| API Backend, schema SQLite, nguồn Grafana Incident | Thiết kế logic đề xuất; chốt hợp đồng kỹ thuật trước code. |
| Ma trận quyền, cơ chế retry, giới hạn trường | Đề xuất; chưa được duyệt. |
| Cloud, AI, Telegram, auto discovery | Không bắt buộc nghiệm thu P0. |

Không có số liệu KPI thực tế hoặc xác nhận triển khai trong tài liệu này.
