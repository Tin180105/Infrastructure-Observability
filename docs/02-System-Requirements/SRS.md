# SOFTWARE REQUIREMENTS SPECIFICATION (SRS) — IMS (N4.7)

> Chuyển thể từ BRD v1.0 (22/11/2026) | Trạng thái: Draft

## 1. Tổng quan hệ thống & Vai trò người dùng

IMS cung cấp giải pháp giám sát hạ tầng đa máy chủ, Container và dịch vụ dựa trên Monitoring Stack mã nguồn mở (Prometheus, Grafana, Alertmanager, Node Exporter, cAdvisor, Blackbox Exporter) kết hợp Backend Python/SQLite cho các bài toán nghiên cứu: Self-Monitoring, Watchdog độc lập, Alert Correlation, RCA, Impact Analysis, Alert Noise Reduction và Anomaly Detection.

| Mã | Đối tượng | Vai trò | Đơn vị / Nhóm | Trách nhiệm |
| --- | --- | --- | --- | --- |
| SH-01 | Mentor | Định hướng, góp ý phạm vi và phương pháp | VNPT / Doanh nghiệp | Phê duyệt phạm vi, KPI, ngưỡng cảnh báo |
| SH-02 | Giảng viên | Theo dõi và đánh giá | UTH / Khoa CNTT | Nghiệm thu kết quả, báo cáo đề tài 18 tuần |
| SH-03 | Administrator | Cấu hình hệ thống | Vận hành Lab | Khai báo Target, luật cảnh báo, dải mạng hợp lệ |
| SH-04 | Operator | Theo dõi, tiếp nhận và phân tích cảnh báo | Vận hành / NOC Lab | Theo dõi Dashboard, xử lý Incident, RCA, Impact Analysis |
| SH-05 | Viewer | Xem tình trạng hạ tầng | Quan sát | Xem Dashboard tình trạng hạ tầng (read-only) |
| SH-06 | Nhóm phát triển | Nghiên cứu, triển khai, kiểm thử | Nhóm N4.7 (tác giả BRD: Phạm Tấn Thông) | Triển khai Monitoring Stack, Backend, R&D và thực nghiệm |

## 2. Yêu cầu chức năng hệ thống (FC-01 – FC-52)

| Mã | Nhóm | Tên chức năng | Mô tả yêu cầu | Ưu tiên |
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

## 3. Yêu cầu phi chức năng (NFR-01 – NFR-10)

| Mã | Nhóm | Yêu cầu |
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

## 4. Yêu cầu kiến trúc & Luồng dữ liệu

| Thành phần | Vai trò kỹ thuật |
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

- **Luồng 1 (Metrics):** `Exporter (Node Exporter, cAdvisor, Blackbox) → Prometheus (scrape & rule evaluation) → Grafana (3 nhóm Dashboard)`.
- **Luồng 2 (Alerting & Correlation):** `Prometheus → Alertmanager (grouping/dedup/inhibition) → Webhook Backend (Python/FastAPI) → SQLite → Incident / RCA / Impact Analysis`.
- **Luồng 3 (Watchdog):** Watchdog độc lập nằm ngoài miền lỗi IMS kiểm tra Stack và gửi thông báo qua kênh riêng.

## 5. Phương pháp nghiên cứu & Đối chiếu KPI

| Phương pháp Anomaly Detection | Mục đích |
| --- | --- |
| Static Threshold | Ngưỡng cơ sở |
| predict_linear | Dự báo tuyến tính |
| Moving Average | Trung bình cửa sổ |
| Rolling Z-score | Độ lệch so với phân bố gần đây |
| MAD | Giảm ảnh hưởng ngoại lệ |
| Seasonal Baseline | Hành vi theo chu kỳ |
| Holt-Winters | Dự báo xu hướng và mùa vụ |
| Isolation Forest | Machine Learning phát hiện ngoại lệ |

| Nhóm KPI | Chỉ số | Ý nghĩa |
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
