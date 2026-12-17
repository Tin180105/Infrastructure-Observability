# Yêu cầu chức năng (Functional Requirements) — IMS

> Nguồn: BRD v1.0 (Mục 6 Yêu cầu nghiệp vụ & Mục 7 Danh sách chức năng).

## 1. Yêu cầu nghiệp vụ (BR-01 – BR-20)

| Mã BR | Yêu cầu nghiệp vụ | Ưu tiên |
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

## 2. Danh mục chức năng (FC-01 – FC-52)

| Mã FC | Nhóm chức năng | Tên chức năng | Mô tả chi tiết | Ưu tiên |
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
