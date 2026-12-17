# Product Backlog & Quản lý Rủi ro — IMS (N4.7)

## 1. Product Backlog (FC-01..52 & S1..11)

| ID | Phân nhóm | Hạng mục | Mô tả | Ưu tiên | Ghi chú phạm vi |
| --- | --- | --- | --- | --- | --- |
| FC-01 | 7.1 Giám sát hạ tầng | Host Registration | Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape. | P0 | Cơ sở |
| FC-02 | 7.1 Giám sát hạ tầng | Multi-Host Monitoring | Thu thập đồng thời từ ít nhất hai Host; phân biệt dữ liệu theo instance và nhãn. | P0 | Cơ sở |
| FC-03 | 7.1 Giám sát hạ tầng | CPU Monitoring | Hiển thị mức sử dụng CPU theo thời gian, phục vụ phát hiện quá tải. | P0 | Cơ sở |
| FC-04 | 7.1 Giám sát hạ tầng | RAM Monitoring | Theo dõi bộ nhớ sử dụng và khả dụng, nhận biết xu hướng tăng. | P0 | Cơ sở |
| FC-05 | 7.1 Giám sát hạ tầng | Disk Monitoring | Theo dõi dung lượng filesystem và phần trăm sử dụng; loại trừ mount không phù hợp. | P0 | Cơ sở |
| FC-06 | 7.1 Giám sát hạ tầng | Network Monitoring | Theo dõi tốc độ nhận/gửi dữ liệu và xu hướng lưu lượng theo interface. | P0 | Cơ sở |
| FC-07 | 7.1 Giám sát hạ tầng | Uptime Monitoring | Hiển thị thời gian từ khi Host khởi động để nhận biết restart. | P0 | Cơ sở |
| FC-08 | 7.1 Giám sát hạ tầng | Host Availability | Theo dõi trạng thái scrape và probe; phân biệt mất Exporter với Host ngừng. | P0 | Cơ sở |
| FC-09 | 7.1 Giám sát hạ tầng | Container Monitoring | Thu thập CPU, RAM và trạng thái Container qua nguồn Metrics phù hợp. | P0 | Cơ sở |
| FC-10 | 7.1 Giám sát hạ tầng | Service Monitoring | Kiểm tra Endpoint HTTP/API, trạng thái probe và thời gian phản hồi. | P0 | Cơ sở |
| FC-11 | 7.1 Giám sát hạ tầng | Data Freshness | Phát hiện mẫu dữ liệu quá cũ hoặc không còn cập nhật; không thay bằng số 0. | P0 | Cơ sở |
| FC-12 | 7.1 Giám sát hạ tầng | Host Grouping | Gắn nhãn môi trường, Zone, Rack, Host và Service để lọc và phân tích phụ thuộc. | P0 | Cơ sở |
| FC-13 | 7.2 Dashboard | Host Dashboard | Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái. | P0 | Cơ sở |
| FC-14 | 7.2 Dashboard | Service Dashboard | Hiển thị trạng thái dịch vụ, thời gian phản hồi và tài nguyên Container. | P0 | Cơ sở |
| FC-15 | 7.2 Dashboard | Self-Monitoring Dashboard | Hiển thị tình trạng Prometheus, Grafana, Alertmanager, Target và lỗi thu thập. | P0 | Cơ sở |
| FC-16 | 7.2 Dashboard | Historical Metrics | Cho phép chọn khoảng thời gian để xem xu hướng và đối chiếu sự cố. | P0 | Cơ sở |
| FC-17 | 7.2 Dashboard | Incident Visualization | Hiển thị Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng. | P0 | Cơ sở |
| FC-18 | 7.2 Dashboard | Topology Visualization | Trực quan hóa các nút và cạnh phụ thuộc giữa Host, VM và Service. | P1 | Mở rộng |
| FC-19 | 7.3 Cảnh báo | Alert Rules | Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng. | P0 | Cơ sở |
| FC-20 | 7.3 Cảnh báo | Alert Severity | Phân loại Warning/Critical theo quy tắc đã thống nhất. | P0 | Cơ sở |
| FC-21 | 7.3 Cảnh báo | Alert Notification | Chuyển thông báo tới điểm nhận được cấu hình, ghi nhận kết quả gửi. | P0 | Cơ sở |
| FC-22 | 7.3 Cảnh báo | Alert History | Lưu sự kiện firing/resolved, nhãn, thời gian và liên kết Incident để truy vết. | P0 | Cơ sở |
| FC-23 | 7.3 Cảnh báo | Recovery Detection | Ghi nhận khi điều kiện cảnh báo kết thúc, đối chiếu phục hồi thực tế. | P0 | Cơ sở |
| FC-24 | 7.3 Cảnh báo | Alert Grouping | Gom thông báo theo nhãn và ngữ cảnh, giữ thông tin cảnh báo thành phần. | P0 | Cơ sở |
| FC-25 | 7.3 Cảnh báo | Alert Deduplication | Hạn chế gửi lại cùng cảnh báo không đổi theo chính sách đã cấu hình. | P0 | Cơ sở |
| FC-26 | 7.3 Cảnh báo | Alert Inhibition | Hạn chế thông báo triệu chứng khi cảnh báo nguyên nhân phù hợp đang hoạt động. | P0 | Cơ sở |
| FC-27 | 7.3 Cảnh báo | Alert Stability | Dùng thời gian xác nhận và điều kiện phục hồi phù hợp để giảm dao động. | P0 | Cơ sở |
| FC-28 | 7.4 Nghiên cứu nâng cao | Self-Monitoring | Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo. | P0 | Cơ sở |
| FC-29 | 7.4 Nghiên cứu nâng cao | Independent Watchdog | Kiểm tra IMS từ môi trường độc lập, gửi cảnh báo qua kênh không phụ thuộc IMS. | P0 | Cơ sở |
| FC-30 | 7.4 Nghiên cứu nâng cao | Dependency Management | Lưu quan hệ Host–VM–Container–Service phục vụ phân tích sự cố. | P0 | Cơ sở |
| FC-31 | 7.4 Nghiên cứu nâng cao | Alert Correlation | Liên kết cảnh báo theo thời gian, nhãn và quan hệ phụ thuộc; giữ bằng chứng. | P0 | Cơ sở |
| FC-32 | 7.4 Nghiên cứu nâng cao | Incident Grouping | Tạo Incident có mã riêng, danh sách cảnh báo và trạng thái vòng đời. | P0 | Cơ sở |
| FC-33 | 7.4 Nghiên cứu nâng cao | Root Cause Analysis | Đề xuất nguyên nhân nghi ngờ dựa trên đồ thị và bằng chứng, không khẳng định tuyệt đối. | P0 | Cơ sở |
| FC-34 | 7.4 Nghiên cứu nâng cao | Impact Analysis | Xác định ảnh hưởng trực tiếp/gián tiếp; phân biệt nguy cơ và ảnh hưởng xác nhận. | P0 | Cơ sở |
| FC-35 | 7.4 Nghiên cứu nâng cao | Historical Baseline | Xây dựng mức tham chiếu từ dữ liệu lịch sử bình thường theo cửa sổ phù hợp. | P0 | Cơ sở |
| FC-36 | 7.4 Nghiên cứu nâng cao | Anomaly Detection | Phát hiện điểm hoặc khoảng thời gian lệch baseline; ghi nhận điểm bất thường. | P0 | Cơ sở |
| FC-37 | 7.4 Nghiên cứu nâng cao | Predictive Monitoring | Dự báo xu hướng vượt ngưỡng, ví dụ dung lượng Disk; đánh giá sai số. | P1 | Mở rộng |
| FC-38 | 7.4 Nghiên cứu nâng cao | Algorithm Comparison | So sánh phương pháp trên cùng dữ liệu có nhãn và điều kiện đo. | P0 | Cơ sở |
| FC-39 | 7.4 Nghiên cứu nâng cao | Anomaly Alert Integration | Chuyển kết quả bất thường thành cảnh báo thực nghiệm có nhãn, thời gian và bằng chứng; hạn chế gửi lặp. Cần bổ sung Task tích hợp. | P0 | Cơ sở |
| FC-40 | 7.5 Kiểm thử và đánh giá | Fault Simulation | Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab. | P0 | Cơ sở |
| FC-41 | 7.5 Kiểm thử và đánh giá | Experiment Tracking | Lưu mã lần thử, kịch bản, cấu hình, mốc thời gian và ground truth. | P0 | Cơ sở |
| FC-42 | 7.5 Kiểm thử và đánh giá | KPI Calculation | Tính độ trễ phát hiện, thông báo, phục hồi và tỷ lệ phát hiện. | P0 | Cơ sở |
| FC-43 | 7.5 Kiểm thử và đánh giá | Alert Reduction Evaluation | So sánh số thông báo trước/sau và kiểm tra không bỏ sót sự cố quan trọng. | P0 | Cơ sở |
| FC-44 | 7.5 Kiểm thử và đánh giá | Correlation Evaluation | Đối chiếu Incident, nguyên nhân và ảnh hưởng với ground truth. | P0 | Cơ sở |
| FC-45 | 7.5 Kiểm thử và đánh giá | Experiment Report | Xuất kết quả thực nghiệm và nêu giới hạn, điều kiện tái lập. | P0 | Cơ sở |
| FC-46 | 7.6 Mở rộng | Auto Discovery | Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics. | P1 | Mở rộng |
| FC-47 | 7.6 Mở rộng | Auto Registration | Kiểm tra Exporter, loại trùng và cập nhật Target hợp lệ vào Prometheus. | P1 | Mở rộng |
| FC-48 | 7.6 Mở rộng | Automated Exporter Deployment | Thử tự động cài và cấu hình Exporter bằng công cụ quản trị được cấp quyền. | P1 | Mở rộng |
| FC-49 | 7.6 Mở rộng | Cloud Monitoring Integration | Thử giám sát VM Cloud và kiểm soát chi phí, quyền truy cập. | P1 | Mở rộng |
| FC-50 | 7.6 Mở rộng | ML-Based Anomaly Detection | Thử Isolation Forest hoặc phương pháp ML phù hợp, so sánh với baseline. | P1 | Mở rộng |
| FC-51 | 7.6 Mở rộng | AI Incident Assistant | Tóm tắt bằng chứng sự cố và đề xuất hướng xử lý có kiểm chứng, không tự thực thi. | P2 | Tương lai |
| FC-52 | 7.6 Mở rộng | Telegram Notification | Gửi thông báo cảnh báo và phục hồi qua Telegram nếu được cấu hình. | P2 | Tương lai |
| S1 | Kịch bản kiểm thử | CPU quá tải | Phát hiện và cảnh báo | P0 | Bắt buộc |
| S2 | Kịch bản kiểm thử | Disk gần đầy | Cảnh báo dung lượng | P0 | Bắt buộc |
| S3 | Kịch bản kiểm thử | Dịch vụ ngừng | Phát hiện Endpoint lỗi | P0 | Bắt buộc |
| S4 | Kịch bản kiểm thử | CPU tăng ngắn hạn | Hạn chế cảnh báo thừa | P0 | Bắt buộc |
| S5 | Kịch bản kiểm thử | Rò rỉ bộ nhớ | Phát hiện xu hướng RAM | P1 | Mở rộng |
| S6 | Kịch bản kiểm thử | Sự cố dây chuyền | Tương quan và ảnh hưởng | P0 | Bắt buộc |
| S7 | Kịch bản kiểm thử | Chập chờn | Hạn chế cảnh báo lặp | P1 | Mở rộng |
| S8 | Kịch bản kiểm thử | Stack lỗi | Watchdog cảnh báo | P0 | Bắt buộc |
| S9 | Kịch bản kiểm thử | Máy chủ ngừng | Phân tích dịch vụ phụ thuộc | P1 | Mở rộng |
| S10 | Kịch bản kiểm thử | Bất thường dưới ngưỡng | So sánh phương pháp | P1 | Đề xuất |
| S11 | Kịch bản kiểm thử | Máy chủ mới | Kiểm tra Auto Discovery | P1 | Mở rộng |

## 2. Sổ đăng ký Rủi ro (BRD Mục 13)

| Mã rủi ro | Rủi ro | Biện pháp giảm thiểu |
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
