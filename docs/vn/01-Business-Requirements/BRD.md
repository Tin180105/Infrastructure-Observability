# BUSINESS REQUIREMENTS DOCUMENT (BRD v1.0)

**N4 – MẠNG, IoT VÀ HẠ TẦNG SỐ**  
**N4.7 – XÂY DỰNG HỆ THỐNG GIÁM SÁT MÁY CHỦ, CLOUD VÀ TRUNG TÂM DỮ LIỆU**

- **Tên hệ thống:** Infrastructure Monitoring System (IMS)
- **Phiên bản:** v1.0 | **Trạng thái:** Đóng băng để đánh giá chéo (T52) | **Thời gian đề tài:** 18 tuần
- *Phê duyệt phạm vi, KPI và ngưỡng cụ thể: chờ xác nhận của giảng viên/mentor.*

---

## Lịch sử thay đổi

| Phiên bản | Ngày cập nhật | Nội dung thay đổi | Người cập nhật |
| --- | --- | --- | --- |
| v1.0 | 22/11/2026 | Bản tài liệu hiện hành; bổ sung trang quản lý tài liệu và chuẩn hóa trình bày | Phạm Tấn Thông |

## Thuật ngữ và Từ viết tắt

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
| P0–P2 | Mức ưu tiên từ nền tảng đến mở rộng | Phân biệt chức năng bắt buộc và mở rộng. |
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
| Firing / Resolved | Cảnh báo kích hoạt / đã kết thúc | Ghi nhận vòng đời cảnh báo và độ trễ phục hồi. |

## 1. Giới thiệu dự án

### 1.1. Bối cảnh
Hạ tầng doanh nghiệp gồm máy chủ vật lý, máy ảo, Container, mạng, cơ sở dữ liệu và dịch vụ phụ thuộc lẫn nhau. Giám sát thủ công khó phát hiện kịp thời sự cố, cảnh báo dư thừa và phạm vi ảnh hưởng. IMS cung cấp giám sát tập trung và hỗ trợ phân tích vận hành.

Trong môi trường nhiều máy chủ, việc theo dõi riêng từng máy không cung cấp đầy đủ bức tranh vận hành. Ví dụ một cơ sở dữ liệu ngừng hoạt động có thể khiến API trả lỗi và website không tải được nội dung. Người vận hành cần nhìn thấy cả trạng thái tài nguyên, dịch vụ và quan hệ giữa chúng để ưu tiên xử lý. IMS hướng tới giảm thời gian phát hiện và phân tích, không cam kết tự sửa lỗi.

### 1.2. Định hướng sản phẩm
Xây dựng Prototype trong Lab có kiểm soát, tận dụng Monitoring Stack mã nguồn mở và phát triển các Module nghiên cứu riêng: Self-Monitoring, Watchdog, tương quan cảnh báo, nguyên nhân nghi ngờ, phạm vi ảnh hưởng, giảm cảnh báo dư thừa và phát hiện bất thường. Không thay thế NOC/DCIM chuyên nghiệp.

Sản phẩm cuối cùng gồm môi trường Lab có thể tái lập, ba Dashboard Grafana, Backend Python lưu và phân tích sự cố, Watchdog độc lập và báo cáo thực nghiệm. Giá trị nghiên cứu nằm ở việc so sánh phương pháp, không phải số lượng công cụ được cài đặt. Các mục P1/P2 chỉ triển khai khi phạm vi trọng tâm đã hoàn thành.

**Ví dụ nghiệm thu:** người vận hành mở Grafana, chọn Host A và Host B, quan sát tài nguyên, sau đó gây lỗi Database trong Demo App. IMS ghi nhận các cảnh báo, Backend liên kết chúng thành một Incident và chỉ ra dịch vụ bị ảnh hưởng. Khi lỗi được khắc phục, nhóm đối chiếu thời gian phục hồi và xuất kết quả thực nghiệm.

## 2. Bài toán nghiệp vụ

### 2.1. Giám sát nhiều máy chủ
Theo dõi tập trung CPU, RAM, Disk, Network, Uptime, trạng thái kết nối, Container và dịch vụ. Mỗi máy chủ Linux cấu hình Node Exporter và cấp quyền kết nối từ Prometheus. Mất dữ liệu phải được phân biệt với giá trị bằng 0; mất kết nối Exporter không đủ để kết luận máy chủ đã tắt.

### 2.2. Server, Cloud và Data Center
Server tập trung vào tài nguyên từng máy; Cloud có tài nguyên động, Instance và dịch vụ phụ thuộc; Data Center có Rack, máy chủ, mạng, điện và làm mát. Prototype mô hình hóa quan hệ hạ tầng bằng nhãn Zone/Rack/Host/Service, không triển khai điện và làm mát thực tế. Có thể thử một VM Cloud nếu chi phí và điều kiện cho phép.

### 2.3. Giám sát chính Monitoring
Khi IMS ngừng hoạt động, hệ thống có thể không tự gửi cảnh báo. Cần Watchdog độc lập chạy trên máy hoặc miền lỗi khác và có kênh thông báo không phụ thuộc Stack chính. Kiểm thử từng thành phần và trường hợp toàn bộ Stack không khả dụng.

### 2.4. Tương quan cảnh báo
Database lỗi có thể kéo theo API và Website lỗi. Backend sử dụng thời gian, nhãn đối tượng và đồ thị phụ thuộc để gom các cảnh báo vào một Incident, giữ lại bằng chứng gốc và đánh dấu Database là nguyên nhân nghi ngờ. Hai sự cố không có quan hệ phụ thuộc không được gom chỉ vì xảy ra cùng thời điểm.

### 2.5. Phạm vi ảnh hưởng
Quan hệ phụ thuộc cho biết thành phần có nguy cơ bị ảnh hưởng; kết quả probe và Metrics cho biết ảnh hưởng quan sát được. Cần phân biệt giữa thành phần có nguy cơ và thành phần đã xác nhận ảnh hưởng.

### 2.6. Cảnh báo dư thừa
Gom nhóm, loại trùng, xác nhận theo thời gian, hạn chế thông báo phụ thuộc; không bỏ sót sự cố độc lập. Dùng Alertmanager grouping, deduplication, inhibition làm đối chứng và đánh giá phương pháp dựa trên Topology. Các thông báo bị hạn chế cần có khả năng truy vết.

### 2.7. Phát hiện bất thường
CPU thường 20–30% tăng lên 75% có thể bất thường dù chưa vượt ngưỡng 90% (ví dụ minh họa). Phương pháp lịch sử cần học từ dữ liệu bình thường, kiểm tra trên dữ liệu tách biệt và đánh giá cả cảnh báo sai lẫn bỏ sót; cần đối chiếu ngữ cảnh vì bất thường có thể xuất phát từ tải hợp lệ.

## 3. Mục tiêu dự án

Xây dựng IMS có khả năng giám sát, phát hiện và phân tích sự cố, đánh giá bằng thực nghiệm. Mục tiêu nghiệm thu là chứng minh luồng giám sát từ thu thập đến cảnh báo, phân tích và phục hồi trên ít nhất hai Host; không đặt trước kết quả KPI khi chưa đo.

| Mã | Mục tiêu |
| --- | --- |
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

## 4. Phạm vi dự án

### 4.1. Phạm vi bắt buộc
Ít nhất hai máy chủ Lab; CPU, RAM, Disk, Network, Uptime, Container, Website/API; ba Dashboard Grafana (Host, Service/Container, Stack Health); cảnh báo và lịch sử; Self-Monitoring, Watchdog, tương quan, phân tích ảnh hưởng, giảm cảnh báo dư thừa, phát hiện bất thường và thực nghiệm. Demo App Web – API – Database là đối tượng được giám sát.

### 4.2. Phạm vi mở rộng
Auto Discovery (chỉ quét dải mạng được cấp quyền, không tự cài Agent hoặc truy cập máy chưa được phép), Auto Registration, Ansible, Cloud Free Trial (kiểm soát chi phí), trực quan Topology, Machine Learning, AI Assistant và Telegram (không phải tiêu chí bắt buộc). Tích hợp cảnh báo bất thường được đề xuất nâng lên P0; cần bổ sung Task và thống nhất với Mentor.

### 4.3. Ngoài phạm vi
NOC/DCIM hoàn chỉnh, hạ tầng sản xuất, điện/làm mát thực tế, cam kết hàng nghìn máy chủ chưa kiểm thử, tự động khắc phục mọi sự cố, xây dựng Cloud thương mại hoặc làm lại toàn bộ Monitoring Stack.

## 5. Các bên liên quan

| Mã | Đối tượng | Vai trò | Đơn vị / Nhóm | Trách nhiệm chính |
| --- | --- | --- | --- | --- |
| SH-01 | Mentor | Định hướng, góp ý phạm vi và phương pháp | VNPT / Doanh nghiệp | Phê duyệt phạm vi, KPI, ngưỡng cảnh báo |
| SH-02 | Giảng viên | Theo dõi và đánh giá | UTH / Khoa CNTT | Nghiệm thu kết quả, báo cáo đề tài 18 tuần |
| SH-03 | Administrator | Cấu hình hệ thống | Vận hành Lab | Khai báo Target, luật cảnh báo, dải mạng hợp lệ |
| SH-04 | Operator | Theo dõi, tiếp nhận và phân tích cảnh báo | Vận hành / NOC Lab | Theo dõi Dashboard, xử lý Incident, RCA, Impact Analysis |
| SH-05 | Viewer | Xem tình trạng hạ tầng | Quan sát | Xem Dashboard tình trạng hạ tầng (read-only) |
| SH-06 | Nhóm phát triển | Nghiên cứu, triển khai, kiểm thử | Nhóm N4.7 (tác giả BRD: Phạm Tấn Thông) | Triển khai Monitoring Stack, Backend, R&D và thực nghiệm |

## 6. Yêu cầu nghiệp vụ

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| BR-01 | Giám sát tập trung nhiều máy chủ và dịch vụ | P0 |
| BR-02 | Cung cấp dữ liệu tài nguyên và xu hướng | P0 |
| BR-03 | Phát hiện dịch vụ ngừng hoạt động | P0 |
| BR-04 | Phân loại và gửi cảnh báo | P0 |
| BR-05 | Lưu cảnh báo và phục hồi | P0 |
| BR-06 | Hỗ trợ phân tích và xử lý sự cố | P0 |
| BR-07 | Mô phỏng sự cố và đánh giá KPI | P0 |
| BR-08 | Môi trường có khả năng tái lập | P0 |
| BR-09 | Giám sát Monitoring Stack | P0 |
| BR-10 | Phát hiện IMS lỗi từ thành phần độc lập | P0 |
| BR-11 | Tương quan cảnh báo | P0 |
| BR-12 | Xác định nguyên nhân nghi ngờ và ảnh hưởng | P0 |
| BR-13 | Hạn chế cảnh báo dư thừa | P0 |
| BR-14 | So sánh phương pháp phát hiện bất thường | P0 |
| BR-15 | Mô hình hóa quan hệ Host, Container, Service | P0 |
| BR-16 | Nghiên cứu Server, Cloud, DC | P0 |
| BR-17 | Tự động phát hiện và đăng ký máy chủ | P1 |
| BR-18 | Tích hợp Cloud và triển khai Exporter hàng loạt | P1 |
| BR-19 | Ứng dụng Machine Learning | P1 |
| BR-20 | AI Assistant và Telegram | P2 |

## 7. Danh sách chức năng

| Mã | Nhóm | Chức năng | Mô tả | Ưu tiên |
| --- | --- | --- | --- | --- |
| FC-01 | 7.1 Giám sát hạ tầng | Host Registration | Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape. | P0 |
| FC-02 | 7.1 Giám sát hạ tầng | Multi-Host Monitoring | Thu thập đồng thời từ ít nhất hai Host; phân biệt dữ liệu theo instance và nhãn. | P0 |
| FC-03 | 7.1 Giám sát hạ tầng | CPU Monitoring | Hiển thị mức sử dụng CPU theo thời gian, phục vụ phát hiện quá tải. | P0 |
| FC-04 | 7.1 Giám sát hạ tầng | RAM Monitoring | Theo dõi bộ nhớ sử dụng và khả dụng, nhận biết xu hướng tăng. | P0 |
| FC-05 | 7.1 Giám sát hạ tầng | Disk Monitoring | Theo dõi dung lượng filesystem và phần trăm sử dụng; loại trừ mount không phù hợp. | P0 |
| FC-06 | 7.1 Giám sát hạ tầng | Network Monitoring | Theo dõi tốc độ nhận/gửi dữ liệu và xu hướng lưu lượng theo interface. | P0 |
| FC-07 | 7.1 Giám sát hạ tầng | Uptime Monitoring | Hiển thị thời gian từ khi Host khởi động để nhận biết restart. | P0 |
| FC-08 | 7.1 Giám sát hạ tầng | Host Availability | Theo dõi trạng thái scrape và probe; phân biệt mất Exporter với Host ngừng. | P0 |
| FC-09 | 7.1 Giám sát hạ tầng | Container Monitoring | Thu thập CPU, RAM và trạng thái Container qua nguồn Metrics phù hợp. | P0 |
| FC-10 | 7.1 Giám sát hạ tầng | Service Monitoring | Kiểm tra Endpoint HTTP/API, trạng thái probe và thời gian phản hồi. | P0 |
| FC-11 | 7.1 Giám sát hạ tầng | Data Freshness | Phát hiện mẫu dữ liệu quá cũ hoặc không còn cập nhật; không thay bằng số 0. | P0 |
| FC-12 | 7.1 Giám sát hạ tầng | Host Grouping | Gắn nhãn môi trường, Zone, Rack, Host và Service để lọc và phân tích phụ thuộc. | P0 |
| FC-13 | 7.2 Dashboard | Host Dashboard | Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái. | P0 |
| FC-14 | 7.2 Dashboard | Service Dashboard | Hiển thị trạng thái dịch vụ, thời gian phản hồi và tài nguyên Container. | P0 |
| FC-15 | 7.2 Dashboard | Self-Monitoring Dashboard | Hiển thị tình trạng Prometheus, Grafana, Alertmanager, Target và lỗi thu thập. | P0 |
| FC-16 | 7.2 Dashboard | Historical Metrics | Cho phép chọn khoảng thời gian để xem xu hướng và đối chiếu sự cố. | P0 |
| FC-17 | 7.2 Dashboard | Incident Visualization | Hiển thị Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng. | P0 |
| FC-18 | 7.2 Dashboard | Topology Visualization | Trực quan hóa các nút và cạnh phụ thuộc giữa Host, VM và Service. | P1 |
| FC-19 | 7.3 Cảnh báo | Alert Rules | Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng. | P0 |
| FC-20 | 7.3 Cảnh báo | Alert Severity | Phân loại Warning/Critical theo quy tắc đã thống nhất. | P0 |
| FC-21 | 7.3 Cảnh báo | Alert Notification | Chuyển thông báo tới điểm nhận được cấu hình, ghi nhận kết quả gửi. | P0 |
| FC-22 | 7.3 Cảnh báo | Alert History | Lưu sự kiện firing/resolved, nhãn, thời gian và liên kết Incident để truy vết. | P0 |
| FC-23 | 7.3 Cảnh báo | Recovery Detection | Ghi nhận khi điều kiện cảnh báo kết thúc, đối chiếu phục hồi thực tế. | P0 |
| FC-24 | 7.3 Cảnh báo | Alert Grouping | Gom thông báo theo nhãn và ngữ cảnh, giữ thông tin cảnh báo thành phần. | P0 |
| FC-25 | 7.3 Cảnh báo | Alert Deduplication | Hạn chế gửi lại cùng cảnh báo không đổi theo chính sách đã cấu hình. | P0 |
| FC-26 | 7.3 Cảnh báo | Alert Inhibition | Hạn chế thông báo triệu chứng khi cảnh báo nguyên nhân phù hợp đang hoạt động. | P0 |
| FC-27 | 7.3 Cảnh báo | Alert Stability | Dùng thời gian xác nhận và điều kiện phục hồi phù hợp để giảm dao động. | P0 |
| FC-28 | 7.4 Nghiên cứu nâng cao | Self-Monitoring | Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo. | P0 |
| FC-29 | 7.4 Nghiên cứu nâng cao | Independent Watchdog | Kiểm tra IMS từ môi trường độc lập, gửi cảnh báo qua kênh không phụ thuộc IMS. | P0 |
| FC-30 | 7.4 Nghiên cứu nâng cao | Dependency Management | Lưu quan hệ Host–VM–Container–Service phục vụ phân tích sự cố. | P0 |
| FC-31 | 7.4 Nghiên cứu nâng cao | Alert Correlation | Liên kết cảnh báo theo thời gian, nhãn và quan hệ phụ thuộc; giữ bằng chứng. | P0 |
| FC-32 | 7.4 Nghiên cứu nâng cao | Incident Grouping | Tạo Incident có mã riêng, danh sách cảnh báo và trạng thái vòng đời. | P0 |
| FC-33 | 7.4 Nghiên cứu nâng cao | Root Cause Analysis | Đề xuất nguyên nhân nghi ngờ dựa trên đồ thị và bằng chứng, không khẳng định tuyệt đối. | P0 |
| FC-34 | 7.4 Nghiên cứu nâng cao | Impact Analysis | Xác định ảnh hưởng trực tiếp/gián tiếp; phân biệt nguy cơ và ảnh hưởng xác nhận. | P0 |
| FC-35 | 7.4 Nghiên cứu nâng cao | Historical Baseline | Xây dựng mức tham chiếu từ dữ liệu lịch sử bình thường theo cửa sổ phù hợp. | P0 |
| FC-36 | 7.4 Nghiên cứu nâng cao | Anomaly Detection | Phát hiện điểm hoặc khoảng thời gian lệch baseline; ghi nhận điểm bất thường. | P0 |
| FC-37 | 7.4 Nghiên cứu nâng cao | Predictive Monitoring | Dự báo xu hướng vượt ngưỡng, ví dụ dung lượng Disk; đánh giá sai số. | P1 |
| FC-38 | 7.4 Nghiên cứu nâng cao | Algorithm Comparison | So sánh phương pháp trên cùng dữ liệu có nhãn và điều kiện đo. | P0 |
| FC-39 | 7.4 Nghiên cứu nâng cao | Anomaly Alert Integration | Chuyển kết quả bất thường thành cảnh báo thực nghiệm có nhãn, thời gian và bằng chứng; hạn chế gửi lặp. Cần bổ sung Task tích hợp. | P0 |
| FC-40 | 7.5 Kiểm thử và đánh giá | Fault Simulation | Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab. | P0 |
| FC-41 | 7.5 Kiểm thử và đánh giá | Experiment Tracking | Lưu mã lần thử, kịch bản, cấu hình, mốc thời gian và ground truth. | P0 |
| FC-42 | 7.5 Kiểm thử và đánh giá | KPI Calculation | Tính độ trễ phát hiện, thông báo, phục hồi và tỷ lệ phát hiện. | P0 |
| FC-43 | 7.5 Kiểm thử và đánh giá | Alert Reduction Evaluation | So sánh số thông báo trước/sau và kiểm tra không bỏ sót sự cố quan trọng. | P0 |
| FC-44 | 7.5 Kiểm thử và đánh giá | Correlation Evaluation | Đối chiếu Incident, nguyên nhân và ảnh hưởng với ground truth. | P0 |
| FC-45 | 7.5 Kiểm thử và đánh giá | Experiment Report | Xuất kết quả thực nghiệm và nêu giới hạn, điều kiện tái lập. | P0 |
| FC-46 | 7.6 Mở rộng | Auto Discovery | Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics. | P1 |
| FC-47 | 7.6 Mở rộng | Auto Registration | Kiểm tra Exporter, loại trùng và cập nhật Target hợp lệ vào Prometheus. | P1 |
| FC-48 | 7.6 Mở rộng | Automated Exporter Deployment | Thử tự động cài và cấu hình Exporter bằng công cụ quản trị được cấp quyền. | P1 |
| FC-49 | 7.6 Mở rộng | Cloud Monitoring Integration | Thử giám sát VM Cloud và kiểm soát chi phí, quyền truy cập. | P1 |
| FC-50 | 7.6 Mở rộng | ML-Based Anomaly Detection | Thử Isolation Forest hoặc phương pháp ML phù hợp, so sánh với baseline. | P1 |
| FC-51 | 7.6 Mở rộng | AI Incident Assistant | Tóm tắt bằng chứng sự cố và đề xuất hướng xử lý có kiểm chứng, không tự thực thi. | P2 |
| FC-52 | 7.6 Mở rộng | Telegram Notification | Gửi thông báo cảnh báo và phục hồi qua Telegram nếu được cấu hình. | P2 |

## 8. Định hướng kiến trúc và công nghệ

### 8.1. Monitoring Stack

| Thành phần | Vai trò |
| --- | --- |
| Ubuntu | Môi trường máy chủ |
| Docker Compose | Triển khai Lab |
| Node Exporter | Metrics máy chủ |
| cAdvisor | Metrics Container |
| Blackbox Exporter | Kiểm tra Endpoint |
| Prometheus | Thu thập, lưu, truy vấn và đánh giá luật |
| Grafana | Dashboard |
| Alertmanager | Gom nhóm, định tuyến, gửi thông báo |
| Python | Module nghiên cứu |
| SQLite | Cảnh báo, sự cố và thực nghiệm |
| Watchdog | Giám sát độc lập |

### 8.2. Backend và Dashboard
Backend nhận Webhook (firing/resolved), chuẩn hóa nhãn, lưu cảnh báo vào SQLite, phân tích phụ thuộc, tương quan, nguyên nhân nghi ngờ, ảnh hưởng, dữ liệu lịch sử và KPI. Grafana là giao diện chính; không bắt buộc Frontend riêng.

### 8.3. Luồng hoạt động
`Exporter → Prometheus → Grafana`; `Prometheus → Alertmanager → Webhook Backend → SQLite → kết quả phân tích`. Watchdog độc lập theo dõi Monitoring Stack và gửi thông báo qua đường độc lập.

## 9. Nội dung nghiên cứu và phát triển

- **9.1. Self-Monitoring:** Theo dõi từng thành phần, mất Target, lỗi Prometheus/Alertmanager và đường thông báo. Watchdog độc lập không đồng nghĩa High Availability.
- **9.2. Alert Correlation:** Kết hợp cửa sổ thời gian và đồ thị phụ thuộc để gom Incident và đề xuất nguyên nhân nghi ngờ kèm bằng chứng; kiểm thử lỗi dây chuyền và hai lỗi độc lập đồng thời.
- **9.3. Impact Analysis:** Duyệt đồ thị phụ thuộc (tránh lặp chu trình), phân biệt nguy cơ và ảnh hưởng xác nhận.
- **9.4. Alert Noise Reduction:** Dùng Alertmanager grouping, deduplication, inhibition làm baseline đối chứng với phương pháp theo Topology.
- **9.5. Anomaly Detection:**

| Phương pháp | Mục đích |
| --- | --- |
| Static Threshold | Ngưỡng cơ sở |
| predict_linear | Dự báo tuyến tính |
| Moving Average | Trung bình cửa sổ |
| Rolling Z-score | Độ lệch so với phân bố gần đây |
| MAD | Giảm ảnh hưởng ngoại lệ |
| Seasonal Baseline | Hành vi theo chu kỳ |
| Holt-Winters | Dự báo xu hướng và mùa vụ |
| Isolation Forest | Machine Learning phát hiện ngoại lệ |

- **9.6. Auto Discovery (mở rộng):** Khai báo dải mạng được cấp quyền (`CIDR`) → phát hiện đối tượng → kiểm tra Exporter → xác nhận điều kiện → cập nhật Target → hiển thị Dashboard.

## 10. Yêu cầu phi chức năng

| Mã | Nhóm | Nội dung |
| --- | --- | --- |
| NFR-01 | Hiệu năng | Thu thập và xử lý phù hợp mục tiêu |
| NFR-02 | Mở rộng | Bổ sung máy chủ không đổi toàn bộ kiến trúc |
| NFR-03 | Tin cậy | Phát hiện mất dữ liệu và lỗi Stack |
| NFR-04 | Bảo mật | Chỉ giám sát đối tượng được cấp quyền |
| NFR-05 | Sử dụng | Dashboard rõ ràng |
| NFR-06 | Bảo trì | Cấu hình và mã nguồn rõ ràng |
| NFR-07 | Tái lập | Triển khai và kiểm thử lại được |
| NFR-08 | Nhất quán | Đối chiếu theo thời gian và đối tượng |
| NFR-09 | An toàn | Gây lỗi trong Lab |
| NFR-10 | Kiểm chứng | Xác minh nội dung AI bằng thực nghiệm |

## 11. Kịch bản kiểm thử

| Mã | Kịch bản | Kết quả mong muốn | Ưu tiên |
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

## 12. Chỉ số đánh giá (KPI)

| Nhóm | KPI | Ý nghĩa |
| --- | --- | --- |
| Giám sát | Detection Time | Từ gây lỗi đến phát hiện |
| Giám sát | Notification Time | Từ kích hoạt đến nhận thông báo tại điểm đo |
| Giám sát | End-to-End Alert Time | Từ gây lỗi đến nhận thông báo |
| Giám sát | Recovery Detection Time | Từ phục hồi thực tế đến ghi nhận |
| Giám sát | Detection Rate | Tỷ lệ sự cố phát hiện |
| Giám sát | Data Collection Success Rate | Tỷ lệ thu thập thành công |
| Cảnh báo & tương quan | Alert Reduction Rate | Tỷ lệ giảm thông báo |
| Cảnh báo & tương quan | Correlation Accuracy | Độ chính xác gom sự cố |
| Cảnh báo & tương quan | Root Cause Accuracy | Tỷ lệ đúng nguyên nhân đã biết |
| Cảnh báo & tương quan | Impact Precision | Tỷ lệ dự đoán ảnh hưởng đúng |
| Cảnh báo & tương quan | Impact Recall | Tỷ lệ ảnh hưởng thực tế được phát hiện |
| Anomaly Detection | Precision | Tỷ lệ phát hiện đúng trong số dự đoán |
| Anomaly Detection | Recall | Tỷ lệ bất thường thực tế được phát hiện |
| Anomaly Detection | F1-score | Tổng hợp Precision và Recall |
| Anomaly Detection | False Positive Rate | Tỷ lệ bình thường bị báo sai |
| Anomaly Detection | Detection Delay | Độ trễ phát hiện |
| Anomaly Detection | False Alerts per Day | Số cảnh báo sai mỗi ngày |

## 13. Rủi ro và biện pháp

| Mã | Rủi ro | Biện pháp |
| --- | --- | --- |
| R-01 | Phạm vi quá lớn | Ưu tiên hoàn thành P0 trước P1/P2 |
| R-02 | Chỉ cài công cụ | Phát triển Module nghiên cứu |
| R-03 | Trùng chức năng | Phân định trách nhiệm |
| R-04 | Thiếu dữ liệu | Thu thập sớm, dùng dữ liệu công khai phù hợp |
| R-05 | Thuật toán kém | So sánh cùng dữ liệu |
| R-06 | Cảnh báo thừa hoặc bỏ sót | Kiểm thử độc lập và dây chuyền |
| R-07 | IMS lỗi | Watchdog độc lập |
| R-08 | Thiếu tài nguyên | Tối ưu VM/Container |
| R-09 | Chi phí Cloud | Giới hạn tài nguyên và kiểm soát phí |
| R-10 | AI thiếu chính xác | Kiểm chứng |
| R-11 | Tài liệu quá nhiều | Tinh gọn, cập nhật song song |

## 14. Tiêu chí nghiệm thu

| Mã | Tiêu chí | Loại |
| --- | --- | --- |
| AC-01 | Giám sát ít nhất hai máy chủ và Metrics cơ bản. | Bắt buộc |
| AC-02 | Giám sát Container, Website, API và dịch vụ. | Bắt buộc |
| AC-03 | Có ba nhóm Dashboard. | Bắt buộc |
| AC-04 | Phát hiện, gửi, lưu cảnh báo và phục hồi. | Bắt buộc |
| AC-05 | Watchdog độc lập phát hiện lỗi Stack. | Bắt buộc |
| AC-06 | Tương quan theo phụ thuộc, xác định nguyên nhân nghi ngờ và ảnh hưởng. | Bắt buộc |
| AC-07 | Đánh giá giảm cảnh báo dư thừa. | Bắt buộc |
| AC-08 | So sánh ít nhất hai phương pháp phát hiện bất thường. | Bắt buộc |
| AC-09 | Hoàn thành sáu kịch bản bắt buộc và báo cáo KPI thực nghiệm. | Bắt buộc |
| AC-10 | Mã nguồn, cấu hình, hướng dẫn tái lập, báo cáo và Demo. | Bắt buộc |
| AC-11 | Kết quả bất thường phải được chuyển thành cảnh báo thực nghiệm có thể truy vết; kết quả Incident phải có cách xem trên Grafana hoặc nguồn hiển thị tương thích. | Đề xuất bổ sung |
| AC-12 | Đối với tương quan, cần kiểm thử cả lỗi dây chuyền và hai lỗi độc lập xảy ra đồng thời. | Đề xuất bổ sung |

## 15. Sản phẩm bàn giao

IMS Prototype, Monitoring Stack, Grafana Dashboard, Backend phân tích, Self-Monitoring/Watchdog, Module phát hiện bất thường, kịch bản và dữ liệu thực nghiệm, báo cáo KPI, mã nguồn, hướng dẫn triển khai và sử dụng, slide và Demo.

## Phụ lục – Danh mục tài liệu tham khảo

| Số | Tài liệu | URL | Liên quan |
| --- | --- | --- | --- |
| [1] | Prometheus Authors. Overview – Prometheus Documentation | https://prometheus.io/docs/introduction/overview/ | Cơ sở về metrics, time series và thu thập dữ liệu. |
| [2] | Prometheus Authors. Alerting overview – Prometheus Documentation | https://prometheus.io/docs/alerting/latest/overview/ | Tham khảo cơ chế luật cảnh báo, Alertmanager và thông báo. |
| [3] | OpenTelemetry Authors. Signals – OpenTelemetry Documentation | https://opentelemetry.io/docs/concepts/signals/ | Thuật ngữ metrics, logs và traces. |
| [4] | ISO/IEC. (2023). ISO/IEC 25010:2023 – Systems and software engineering — SQuaRE — Product quality model | https://www.iso.org/standard/78176.html | Khung tham khảo nhóm đặc tính chất lượng phần mềm. |

## Thông tin phê duyệt

| Nội dung | Bộ phận | Ngày đề xuất | Người đề xuất | Ngày duyệt | Người duyệt |
| --- | --- | --- | --- | --- | --- |
| Phạm vi, KPI, ngưỡng cảnh báo BRD v1.0 | N4.7 / IMS | 22/11/2026 | Phạm Tấn Thông | (Chờ duyệt) | (Giảng viên / Mentor) |
