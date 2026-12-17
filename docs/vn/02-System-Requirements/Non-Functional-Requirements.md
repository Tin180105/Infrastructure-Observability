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
