# Yêu cầu phi chức năng (NFR) & Chỉ số đánh giá (KPI)

> Nguồn: BRD v1.0 (Mục 10, Mục 12, Phụ lục ISO/IEC 25010:2023).

## 1. Yêu cầu phi chức năng (NFR-01 – NFR-10)

| Mã | Nhóm (theo ISO/IEC 25010) | Nội dung yêu cầu |
|---|---|---|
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

## 2. Chỉ số đánh giá (KPI)

> Giá trị mục tiêu cụ thể của từng KPI không đặt trước khi chưa đo thực nghiệm; chờ xác nhận của Giảng viên/Mentor.

### 2.1. Giám sát
| KPI | Ý nghĩa |
|---|---|
| Detection Time | Từ gây lỗi đến phát hiện |
| Notification Time | Từ kích hoạt đến nhận thông báo tại điểm đo |
| End-to-End Alert Time | Từ gây lỗi đến nhận thông báo |
| Recovery Detection Time | Từ phục hồi thực tế đến ghi nhận |
| Detection Rate | Tỷ lệ sự cố phát hiện |
| Data Collection Success Rate | Tỷ lệ thu thập thành công |

### 2.2. Cảnh báo và tương quan
| KPI | Ý nghĩa |
|---|---|
| Alert Reduction Rate | Tỷ lệ giảm thông báo |
| Correlation Accuracy | Độ chính xác gom sự cố |
| Root Cause Accuracy | Tỷ lệ đúng nguyên nhân đã biết |
| Impact Precision | Tỷ lệ dự đoán ảnh hưởng đúng |
| Impact Recall | Tỷ lệ ảnh hưởng thực tế được phát hiện |

### 2.3. Anomaly Detection
| KPI | Ý nghĩa |
|---|---|
| Precision | Tỷ lệ phát hiện đúng trong số dự đoán |
| Recall | Tỷ lệ bất thường thực tế được phát hiện |
| F1-score | Tổng hợp Precision và Recall |
| False Positive Rate | Tỷ lệ bình thường bị báo sai |
| Detection Delay | Độ trễ phát hiện |
| False Alerts per Day | Số cảnh báo sai mỗi ngày |
