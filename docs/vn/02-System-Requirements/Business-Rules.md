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

## Quy tắc xử lý & BRL theo chức năng (Mục 3)

### FC-01 – Host Registration | P0 | BR-01, BR-08
Quy tắc xử lý: Kiểm tra định dạng, quyền, trùng ID; kiểm tra scrape trước khi kích hoạt.

BRL-01-01: Không đăng ký ngoài phạm vi được cấp quyền

### FC-02 – Multi-Host Monitoring | P0 | BR-01
Quy tắc xử lý: Scrape theo lịch; tách series theo host.

BRL-02-01: Không trộn series của các host

### FC-03 – CPU Monitoring | P0 | BR-02
Quy tắc xử lý: Tính 100 × (1 − tỷ lệ idle) theo cửa sổ; hiển thị %.

BRL-03-01: Không thay dữ liệu thiếu bằng 0

### FC-04 – RAM Monitoring | P0 | BR-02
Quy tắc xử lý: Tính RAM dùng = total − available; hiển thị bytes và %.

BRL-04-01: Không dùng free thay cho available

### FC-05 – Disk Monitoring | P0 | BR-02
Quy tắc xử lý: Tính % dùng theo mount; loại filesystem giả theo cấu hình.

BRL-05-01: Không cộng phần trăm các mount

### FC-06 – Network Monitoring | P0 | BR-02
Quy tắc xử lý: rate theo interface; đơn vị B/s hoặc bit/s nhất quán.

BRL-06-01: Đơn vị B/s hoặc bit/s phải nhất quán

### FC-07 – Uptime Monitoring | P0 | BR-02
Quy tắc xử lý: Lấy thời gian hiện tại trừ thời điểm boot.

BRL-07-01: Không suy diễn nguyên nhân restart

### FC-08 – Host Availability | P0 | BR-01, BR-03
Quy tắc xử lý: Phân biệt scrape thất bại và probe Host; không suy diễn mất điện.

BRL-08-01: Không kết luận mất điện từ up=0

### FC-09 – Container Monitoring | P0 | BR-01
Quy tắc xử lý: Tính CPU rate, RAM working set; đối chiếu inventory và freshness.

BRL-09-01: Mất metric không đồng nghĩa container dừng

### FC-10 – Service Monitoring | P0 | BR-03
Quy tắc xử lý: Probe HTTP/API theo cấu hình; kiểm tra mã phản hồi và timeout.

BRL-10-01: Không coi HTTP 200 health là toàn bộ ứng dụng khỏe

### FC-11 – Data Freshness | P0 | BR-02, BR-09
Quy tắc xử lý: So tuổi mẫu với ngưỡng freshness cấu hình; đánh dấu stale/no data.

BRL-11-01: Không biến mẫu thiếu thành 0

### FC-12 – Host Grouping | P0 | BR-15, BR-16
Quy tắc xử lý: Chuẩn hóa nhãn và liên kết ID; không dùng rack giả làm bằng chứng vật lý.

BRL-12-01: Rack giả lập không chứng minh vị trí vật lý

### FC-13 – Host Dashboard | P0 | BR-01, BR-02
Quy tắc xử lý: Truy vấn theo bộ lọc; hiển thị trạng thái và đơn vị.

BRL-13-01: Không trộn host khi lọc

### FC-14 – Service Dashboard | P0 | BR-03
Quy tắc xử lý: Hiển thị probe, latency và tài nguyên theo dịch vụ.

BRL-14-01: Không gán metric container khác service

### FC-15 – Self-Monitoring Dashboard | P0 | BR-09
Quy tắc xử lý: Hiển thị sức khỏe Stack và lỗi scrape; khi Grafana chết dùng Watchdog.

BRL-15-01: Không hiển thị trạng thái khỏe khi nguồn mất

### FC-16 – Historical Metrics | P0 | BR-02
Quy tắc xử lý: Kiểm tra from < to; truy vấn range theo retention.

BRL-16-01: Không nội suy dữ liệu thiếu thành số đo thật

### FC-17 – Incident Visualization | P0 | BR-06, BR-12
Quy tắc xử lý: Đọc kết quả Backend; phân biệt suspected và confirmed impact.

BRL-17-01: Không khẳng định nguyên nhân chưa kiểm chứng

### FC-18 – Topology Visualization | P1 | BR-15
Quy tắc xử lý: Vẽ đồ thị từ topology; đánh dấu cạnh phụ thuộc.

BRL-18-01: Không tự tạo cạnh chưa khai báo

### FC-19 – Alert Rules | P0 | BR-04
Quy tắc xử lý: Kiểm tra cú pháp rule trước reload; giữ cấu hình cũ nếu lỗi.

BRL-19-01: Ngưỡng phải được thống nhất trước thử nghiệm

### FC-20 – Alert Severity | P0 | BR-04
Quy tắc xử lý: Gán Warning/Critical theo rule đã thống nhất.

BRL-20-01: Không tự nâng severity nếu không có luật

### FC-21 – Alert Notification | P0 | BR-04
Quy tắc xử lý: Route qua Alertmanager; ghi nhận thời điểm nhận webhook và lỗi gửi.

BRL-21-01: Không coi gửi webhook là người dùng đã đọc

### FC-22 – Alert History | P0 | BR-05
Quy tắc xử lý: Lưu sự kiện gốc idempotent và liên kết Incident.

BRL-22-01: Giữ lịch sử firing/resolved

### FC-23 – Recovery Detection | P0 | BR-05
Quy tắc xử lý: Ghi mốc resolved; đối chiếu phục hồi thực tế từ thử nghiệm.

BRL-23-01: Phân biệt resolved với phục hồi đã kiểm chứng

### FC-24 – Alert Grouping | P0 | BR-13
Quy tắc xử lý: Gom thông báo theo nhãn cấu hình; giữ từng alert.

BRL-24-01: Giữ từng alert trong payload

### FC-25 – Alert Deduplication | P0 | BR-13
Quy tắc xử lý: Dùng cơ chế Alertmanager; không xóa bằng chứng gốc.

BRL-25-01: Không xóa cảnh báo gốc

### FC-26 – Alert Inhibition | P0 | BR-13
Quy tắc xử lý: Chỉ inhibit khi nguyên nhân và triệu chứng khớp nhãn.

BRL-26-01: Không chặn host độc lập

### FC-27 – Alert Stability | P0 | BR-13
Quy tắc xử lý: Xác nhận điều kiện duy trì; kiểm tra spike ngắn.

BRL-27-01: Không kéo dài for tùy tiện để giảm alert

### FC-28 – Self-Monitoring | P0 | BR-09
Quy tắc xử lý: Kiểm tra từng thành phần và đường nhận thông báo.

BRL-28-01: Self-monitoring không thay thế watchdog

### FC-29 – Independent Watchdog | P0 | BR-10
Quy tắc xử lý: Probe từ miền lỗi khác; gửi thông báo độc lập, ghi thời điểm.

BRL-29-01: Không phụ thuộc Prometheus/Alertmanager chính

### FC-30 – Dependency Management | P0 | BR-15, BR-16
Quy tắc xử lý: Kiểm tra tham chiếu tồn tại; lưu cạnh có hướng; tránh vòng lặp khi duyệt.

BRL-30-01: Duyệt đồ thị phải có tập visited

### FC-31 – Alert Correlation | P0 | BR-11
Quy tắc xử lý: Tìm alert trong cửa sổ tương quan và đường phụ thuộc; giữ bằng chứng.

BRL-31-01: Không gom chỉ vì cùng thời điểm

### FC-32 – Incident Grouping | P0 | BR-11
Quy tắc xử lý: Tạo/cập nhật Incident; đóng khi điều kiện phục hồi được xác nhận.

BRL-32-01: Không đóng incident chỉ vì một alert resolved

### FC-33 – Root Cause Analysis | P0 | BR-12
Quy tắc xử lý: Xếp ứng viên nguyên nhân theo quan hệ và bằng chứng; nếu thiếu ghi unknown.

BRL-33-01: Không khẳng định lỗi vật lý thiếu bằng chứng

### FC-34 – Impact Analysis | P0 | BR-12
Quy tắc xử lý: Duyệt thành phần phụ thuộc trực tiếp/gián tiếp; đối chiếu probe.

BRL-34-01: Không coi mọi nút phụ thuộc là đã lỗi

### FC-35 – Historical Baseline | P0 | BR-14
Quy tắc xử lý: Chọn dữ liệu bình thường; tách train/test theo thời gian; lưu tham số.

BRL-35-01: Không dùng tập test để huấn luyện

### FC-36 – Anomaly Detection | P0 | BR-14
Quy tắc xử lý: Tính điểm lệch bằng phương pháp chọn; ghi điểm và thời gian.

BRL-36-01: Bất thường không đồng nghĩa sự cố

### FC-37 – Predictive Monitoring | P1 | BR-14
Quy tắc xử lý: Thử predict_linear hoặc phương pháp phù hợp; đánh giá sai số.

BRL-37-01: predict_linear không phải phát hiện bất thường

### FC-38 – Algorithm Comparison | P0 | BR-14
Quy tắc xử lý: So sánh ít nhất hai phương pháp cùng dữ liệu và quy tắc đánh giá.

BRL-38-01: Không chỉnh ngưỡng dựa trên test

### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04
Quy tắc xử lý: Chuyển kết quả thành cảnh báo thực nghiệm; gắn ID và hạn chế lặp.

BRL-39-01: Phân biệt alert thực nghiệm với rule ngưỡng

### FC-40 – Fault Simulation | P0 | BR-07, BR-08
Quy tắc xử lý: Chỉ chạy lỗi được phép trong Lab; có timeout và khôi phục.

BRL-40-01: Không tạo lỗi trên production

### FC-41 – Experiment Tracking | P0 | BR-07
Quy tắc xử lý: Lưu ground truth, phiên bản và các mốc đo UTC.

BRL-41-01: Không sửa mốc để làm đẹp KPI

### FC-42 – KPI Calculation | P0 | BR-07
Quy tắc xử lý: Tính chênh lệch mốc hợp lệ; không thay thiếu bằng 0.

BRL-42-01: Không thay thiếu bằng 0

### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07
Quy tắc xử lý: So cùng kịch bản, cùng cửa sổ; kiểm tra sự cố bị bỏ sót.

BRL-43-01: Giảm thông báo không được che sự cố quan trọng

### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07
Quy tắc xử lý: Đối chiếu nhóm, nguyên nhân, tập ảnh hưởng với nhãn thật.

BRL-44-01: Không dùng dự đoán làm ground truth

### FC-45 – Experiment Report | P0 | BR-07, BR-08
Quy tắc xử lý: Xuất CSV/báo cáo kèm cấu hình, giới hạn, lần chạy thất bại.

BRL-45-01: Không loại lần thất bại mà không giải thích

### FC-46 – Auto Discovery | P1 | BR-17
Quy tắc xử lý: Chỉ phát hiện trong allowlist; giới hạn tốc độ.

BRL-46-01: Không quét ngoài mạng được phép

### FC-47 – Auto Registration | P1 | BR-17
Quy tắc xử lý: Xác minh exporter, loại trùng, xác nhận quyền trước cập nhật.

BRL-47-01: Discovery không đồng nghĩa đăng ký thành công

### FC-48 – Automated Exporter Deployment | P1 | BR-18
Quy tắc xử lý: Dùng công cụ quản trị được phép; không lưu secret trong repo.

BRL-48-01: Không lưu credential trong repo

### FC-49 – Cloud Monitoring Integration | P1 | BR-18
Quy tắc xử lý: Giới hạn chi phí, bảo vệ endpoint, thu hồi tài nguyên sau thử.

BRL-49-01: Không công khai exporter tùy tiện

### FC-50 – ML-Based Anomaly Detection | P1 | BR-19
Quy tắc xử lý: Thử Isolation Forest; tách train/test và so baseline.

BRL-50-01: Không dùng test để fit scaler/model

### FC-51 – AI Incident Assistant | P2 | BR-20
Quy tắc xử lý: Tóm tắt bằng chứng, nêu thiếu dữ liệu; không tự thực thi.

BRL-51-01: Không tự thực thi thao tác khắc phục

### FC-52 – Telegram Notification | P2 | BR-20
Quy tắc xử lý: Gửi firing/resolved qua kênh Telegram cấu hình; ghi lỗi.

BRL-52-01: Không lộ token trong log
