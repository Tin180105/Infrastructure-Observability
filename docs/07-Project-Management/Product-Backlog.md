# Product Backlog & Phạm vi (SRS Mục 1.2, Mục 3, Mục 5.3)

### 1.2. Phạm vi

P0: ít nhất hai Host Linux, giám sát tài nguyên, Container và dịch vụ; ba Dashboard Grafana, cảnh báo, lịch sử, Watchdog độc lập, Topology, tương quan, RCA, ảnh hưởng, giảm nhiễu, phát hiện bất thường và đánh giá. FC-39 là P0 theo BRD nhưng cần bổ sung Task và xác nhận. P1: trực quan hóa Topology, dự báo, tự động phát hiện/đăng ký, triển khai Exporter, tích hợp Cloud và ML nếu đủ nguồn lực. P2: AI Assistant và Telegram (định hướng tương lai). Không xây NOC/DCIM hoàn chỉnh, không giám sát điện/làm mát thực, không bắt buộc Web IMS riêng.

## Danh sách chức năng (FC-01 – FC-52)

| Chức năng | Mô tả | Ưu tiên | BR liên kết |
| --- | --- | --- | --- |
| FC-01 – Host Registration | Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape. | P0 | BR-01, BR-08 |
| FC-02 – Multi-Host Monitoring | Thu thập đồng thời từ ít nhất hai Host; phân biệt dữ liệu theo instance và nhãn. | P0 | BR-01 |
| FC-03 – CPU Monitoring | Hiển thị mức sử dụng CPU theo thời gian, phục vụ phát hiện quá tải. | P0 | BR-02 |
| FC-04 – RAM Monitoring | Theo dõi bộ nhớ sử dụng và khả dụng, nhận biết xu hướng tăng. | P0 | BR-02 |
| FC-05 – Disk Monitoring | Theo dõi dung lượng filesystem và phần trăm sử dụng; loại trừ mount không phù hợp. | P0 | BR-02 |
| FC-06 – Network Monitoring | Theo dõi tốc độ nhận/gửi dữ liệu và xu hướng lưu lượng theo interface. | P0 | BR-02 |
| FC-07 – Uptime Monitoring | Hiển thị thời gian từ khi Host khởi động để nhận biết restart. | P0 | BR-02 |
| FC-08 – Host Availability | Theo dõi trạng thái scrape và probe; phân biệt mất Exporter với Host ngừng. | P0 | BR-01, BR-03 |
| FC-09 – Container Monitoring | Thu thập CPU, RAM và trạng thái Container qua nguồn Metrics phù hợp. | P0 | BR-01 |
| FC-10 – Service Monitoring | Kiểm tra Endpoint HTTP/API, trạng thái probe và thời gian phản hồi. | P0 | BR-03 |
| FC-11 – Data Freshness | Phát hiện mẫu dữ liệu quá cũ hoặc không còn cập nhật; không thay bằng số 0. | P0 | BR-02, BR-09 |
| FC-12 – Host Grouping | Gắn nhãn môi trường, Zone, Rack, Host và Service để lọc và phân tích phụ thuộc. | P0 | BR-15, BR-16 |
| FC-13 – Host Dashboard | Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái. | P0 | BR-01, BR-02 |
| FC-14 – Service Dashboard | Hiển thị trạng thái dịch vụ, thời gian phản hồi và tài nguyên Container. | P0 | BR-03 |
| FC-15 – Self-Monitoring Dashboard | Hiển thị tình trạng Prometheus, Grafana, Alertmanager, Target và lỗi thu thập. | P0 | BR-09 |
| FC-16 – Historical Metrics | Cho phép chọn khoảng thời gian để xem xu hướng và đối chiếu sự cố. | P0 | BR-02 |
| FC-17 – Incident Visualization | Hiển thị Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng. | P0 | BR-06, BR-12 |
| FC-18 – Topology Visualization | Trực quan hóa các nút và cạnh phụ thuộc giữa Host, VM và Service. | P1 | BR-15 |
| FC-19 – Alert Rules | Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng. | P0 | BR-04 |
| FC-20 – Alert Severity | Phân loại Warning/Critical theo quy tắc đã thống nhất. | P0 | BR-04 |
| FC-21 – Alert Notification | Chuyển thông báo tới điểm nhận được cấu hình, ghi nhận kết quả gửi. | P0 | BR-04 |
| FC-22 – Alert History | Lưu sự kiện firing/resolved, nhãn, thời gian và liên kết Incident để truy vết. | P0 | BR-05 |
| FC-23 – Recovery Detection | Ghi nhận khi điều kiện cảnh báo kết thúc, đối chiếu phục hồi thực tế. | P0 | BR-05 |
| FC-24 – Alert Grouping | Gom thông báo theo nhãn và ngữ cảnh, giữ thông tin cảnh báo thành phần. | P0 | BR-13 |
| FC-25 – Alert Deduplication | Hạn chế gửi lại cùng cảnh báo không đổi theo chính sách đã cấu hình. | P0 | BR-13 |
| FC-26 – Alert Inhibition | Hạn chế thông báo triệu chứng khi cảnh báo nguyên nhân phù hợp đang hoạt động. | P0 | BR-13 |
| FC-27 – Alert Stability | Dùng thời gian xác nhận và điều kiện phục hồi phù hợp để giảm dao động. | P0 | BR-13 |
| FC-28 – Self-Monitoring | Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo. | P0 | BR-09 |
| FC-29 – Independent Watchdog | Kiểm tra IMS từ môi trường độc lập, gửi cảnh báo qua kênh không phụ thuộc IMS. | P0 | BR-10 |
| FC-30 – Dependency Management | Lưu quan hệ Host–VM–Container–Service phục vụ phân tích sự cố. | P0 | BR-15, BR-16 |
| FC-31 – Alert Correlation | Liên kết cảnh báo theo thời gian, nhãn và quan hệ phụ thuộc; giữ bằng chứng. | P0 | BR-11 |
| FC-32 – Incident Grouping | Tạo Incident có mã riêng, danh sách cảnh báo và trạng thái vòng đời. | P0 | BR-11 |
| FC-33 – Root Cause Analysis | Đề xuất nguyên nhân nghi ngờ dựa trên đồ thị và bằng chứng, không khẳng định tuyệt đối. | P0 | BR-12 |
| FC-34 – Impact Analysis | Xác định ảnh hưởng trực tiếp/gián tiếp; phân biệt nguy cơ và ảnh hưởng xác nhận. | P0 | BR-12 |
| FC-35 – Historical Baseline | Xây dựng mức tham chiếu từ dữ liệu lịch sử bình thường theo cửa sổ phù hợp. | P0 | BR-14 |
| FC-36 – Anomaly Detection | Phát hiện điểm hoặc khoảng thời gian lệch baseline; ghi nhận điểm bất thường. | P0 | BR-14 |
| FC-37 – Predictive Monitoring | Dự báo xu hướng vượt ngưỡng, ví dụ dung lượng Disk; đánh giá sai số. | P1 | BR-14 |
| FC-38 – Algorithm Comparison | So sánh phương pháp trên cùng dữ liệu có nhãn và điều kiện đo. | P0 | BR-14 |
| FC-39 – Anomaly Alert Integration | Chuyển kết quả bất thường thành cảnh báo thực nghiệm có nhãn, thời gian và bằng chứng; hạn chế gửi lặp. Cần bổ sung Task tích hợp. | P0 | BR-14, BR-04 |
| FC-40 – Fault Simulation | Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab. | P0 | BR-07, BR-08 |
| FC-41 – Experiment Tracking | Lưu mã lần thử, kịch bản, cấu hình, mốc thời gian và ground truth. | P0 | BR-07 |
| FC-42 – KPI Calculation | Tính độ trễ phát hiện, thông báo, phục hồi và tỷ lệ phát hiện. | P0 | BR-07 |
| FC-43 – Alert Reduction Evaluation | So sánh số thông báo trước/sau và kiểm tra không bỏ sót sự cố quan trọng. | P0 | BR-13, BR-07 |
| FC-44 – Correlation Evaluation | Đối chiếu Incident, nguyên nhân và ảnh hưởng với ground truth. | P0 | BR-11, BR-12, BR-07 |
| FC-45 – Experiment Report | Xuất kết quả thực nghiệm và nêu giới hạn, điều kiện tái lập. | P0 | BR-07, BR-08 |
| FC-46 – Auto Discovery | Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics. | P1 | BR-17 |
| FC-47 – Auto Registration | Kiểm tra Exporter, loại trùng và cập nhật Target hợp lệ vào Prometheus. | P1 | BR-17 |
| FC-48 – Automated Exporter Deployment | Thử tự động cài và cấu hình Exporter bằng công cụ quản trị được cấp quyền. | P1 | BR-18 |
| FC-49 – Cloud Monitoring Integration | Thử giám sát VM Cloud và kiểm soát chi phí, quyền truy cập. | P1 | BR-18 |
| FC-50 – ML-Based Anomaly Detection | Thử Isolation Forest hoặc phương pháp ML phù hợp, so sánh với baseline. | P1 | BR-19 |
| FC-51 – AI Incident Assistant | Tóm tắt bằng chứng sự cố và đề xuất hướng xử lý có kiểm chứng, không tự thực thi. | P2 | BR-20 |
| FC-52 – Telegram Notification | Gửi thông báo cảnh báo và phục hồi qua Telegram nếu được cấu hình. | P2 | BR-20 |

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
