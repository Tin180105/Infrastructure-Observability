# Kế hoạch Kiểm thử (Test Plan) — IMS (N4.7)

> Chuyển thể từ BRD v1.0 (Mục 9, 11, 12, 13, 14).

## 1. Mục tiêu & Phạm vi kiểm thử

Kiểm chứng luồng hoạt động end-to-end của IMS từ thu thập metric, phát hiện sự cố, gửi cảnh báo, Watchdog độc lập, tương quan Incident, giảm cảnh báo dư thừa, phát hiện bất thường đến phục hồi và tính toán các chỉ số KPI trong môi trường Lab cô lập (`NFR-09`).

- **Phạm vi bắt buộc (6 kịch bản):** `S1` (CPU quá tải), `S2` (Disk gần đầy), `S3` (Dịch vụ ngừng), `S4` (CPU tăng ngắn hạn), `S6` (Sự cố dây chuyền), `S8` (Stack lỗi).
- **Phạm vi mở rộng & đề xuất:** `S5`, `S7`, `S9`, `S10`, `S11`.

## 2. Danh mục kịch bản kiểm thử (S1 – S11)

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

## 3. Phương pháp kiểm thử theo Module nghiên cứu (BRD Mục 9)

- **Self-Monitoring & Watchdog (9.1):** Dừng từng Container Prometheus, Alertmanager, Grafana; ngắt kết nối Target; làm lỗi Webhook. Ghi thời điểm lỗi, thời điểm Watchdog phát hiện, thời điểm nhận thông báo và kiểm tra phục hồi sau khi khởi động lại.
- **Alert Correlation (9.2):** Kiểm thử cả lỗi dây chuyền (`Database → API → Website`) và hai lỗi độc lập xảy ra đồng thời (không được gom nhầm).
- **Impact Analysis (9.3):** Duyệt đồ thị phụ thuộc, phân biệt thành phần có nguy cơ và thành phần đã xác nhận ảnh hưởng qua probe/metrics; kiểm tra tránh lặp chu trình.
- **Alert Noise Reduction (9.4):** Dùng Alertmanager (`grouping`, `deduplication`, `inhibition`) làm baseline đối chứng với phương pháp theo Topology trên cùng kịch bản và dữ liệu.
- **Anomaly Detection (9.5):** Tách dữ liệu theo thời gian thành tập baseline và tập kiểm thử; chạy ít nhất 2 phương pháp cùng tập có nhãn; đo Precision, Recall, F1, FPR, Detection Delay.

## 4. Chỉ số đánh giá (KPI)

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

## 5. Rủi ro kiểm thử & Biện pháp kiểm soát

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

## 6. Tiêu chí nghiệm thu kiểm thử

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
