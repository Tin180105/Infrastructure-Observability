## BẢNG GHI NHẬN THAY ĐỔI TÀI LIỆU

A* – Tạo mới; M – Sửa đổi; D – Xóa bỏ.

| Ngày | Vị trí | Loại | Nguồn gốc | Bản cũ | Mô tả | Bản mới | Người sửa |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 02/12/2026 | Toàn bộ | A* | BRD v1.1 | — | Đặc tả ban đầu | v1.0 | Pham Tan Thong |
| 03/12/2026 | Mục 3 | A* | SRS v1.0 | — | Đặc tả ban đầu | v1.0 | Pham Tan Thong |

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
