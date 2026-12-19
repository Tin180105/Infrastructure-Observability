## 3.1. Giám sát hạ tầng

### 3.1.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Giám sát hạ tầng – Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape. |
| Tác nhân | Administrator, Prometheus |
| Trigger | Cấu hình hoặc chu kỳ scrape |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

3.1.2. Luồng màn hình


![3.1.2-luong-man-hinh](../04-UI-UX/Wireframe/3.1.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

3.1.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

### FC-01 – Host Registration | P0 | BR-01, BR-08

Khai báo địa chỉ Endpoint và nhãn máy chủ được cấp quyền; kiểm tra khả năng scrape.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator khai báo Host |
| Pre-Condition | Có quyền quản trị và endpoint được cấp phép |
| Post-Condition | Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt. |

b. Flowchart – Luồng xử lý chính


![FC-01-flowchart](./Business-Process/flowcharts/FC-01-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-01-activity](./Activity-Diagram/FC-01-activity.png)




e. Tiêu chí nghiệm thu: Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt.

Tiêu chí nghiệm thu: Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt.

### FC-02 – Multi-Host Monitoring | P0 | BR-01

Thu thập đồng thời từ ít nhất hai Host; phân biệt dữ liệu theo instance và nhãn.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ scrape |
| Pre-Condition | Ít nhất hai target đã đăng ký |
| Post-Condition | Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia. |

b. Flowchart – Luồng xử lý chính


![FC-02-flowchart](./Business-Process/flowcharts/FC-02-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-02-activity](./Activity-Diagram/FC-02-activity.png)




e. Tiêu chí nghiệm thu: Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia.

Tiêu chí nghiệm thu: Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia.

### FC-03 – CPU Monitoring | P0 | BR-02

Hiển thị mức sử dụng CPU theo thời gian, phục vụ phát hiện quá tải.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu CPU mới hoặc truy vấn dashboard |
| Pre-Condition | Node Exporter có dữ liệu CPU |
| Post-Condition | Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data. |

b. Flowchart – Luồng xử lý chính


![FC-03-flowchart](./Business-Process/flowcharts/FC-03-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-03-activity](./Activity-Diagram/FC-03-activity.png)




e. Tiêu chí nghiệm thu: Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data.

Tiêu chí nghiệm thu: Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data.

### FC-04 – RAM Monitoring | P0 | BR-02

Theo dõi bộ nhớ sử dụng và khả dụng, nhận biết xu hướng tăng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu RAM mới |
| Pre-Condition | Có hai metric cùng host |
| Post-Condition | So sánh với free; mẫu thiếu không quy về 0. |

b. Flowchart – Luồng xử lý chính


![FC-04-flowchart](./Business-Process/flowcharts/FC-04-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-04-activity](./Activity-Diagram/FC-04-activity.png)




e. Tiêu chí nghiệm thu: So sánh với free; mẫu thiếu không quy về 0.

Tiêu chí nghiệm thu: So sánh với free; mẫu thiếu không quy về 0.

### FC-05 – Disk Monitoring | P0 | BR-02

Theo dõi dung lượng filesystem và phần trăm sử dụng; loại trừ mount không phù hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu filesystem mới |
| Pre-Condition | Mount thuộc danh sách giám sát |
| Post-Condition | Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính. |

b. Flowchart – Luồng xử lý chính


![FC-05-flowchart](./Business-Process/flowcharts/FC-05-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-05-activity](./Activity-Diagram/FC-05-activity.png)




e. Tiêu chí nghiệm thu: Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính.

Tiêu chí nghiệm thu: Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính.

### FC-06 – Network Monitoring | P0 | BR-02

Theo dõi tốc độ nhận/gửi dữ liệu và xu hướng lưu lượng theo interface.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu network mới |
| Pre-Condition | Interface được giám sát |
| Post-Condition | Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ. |

b. Flowchart – Luồng xử lý chính


![FC-06-flowchart](./Business-Process/flowcharts/FC-06-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-06-activity](./Activity-Diagram/FC-06-activity.png)




e. Tiêu chí nghiệm thu: Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ.

Tiêu chí nghiệm thu: Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ.

### FC-07 – Uptime Monitoring | P0 | BR-02

Hiển thị thời gian từ khi Host khởi động để nhận biết restart.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Truy vấn uptime |
| Pre-Condition | Có mẫu boot time mới |
| Post-Condition | Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định. |

b. Flowchart – Luồng xử lý chính


![FC-07-flowchart](./Business-Process/flowcharts/FC-07-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-07-activity](./Activity-Diagram/FC-07-activity.png)




e. Tiêu chí nghiệm thu: Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định.

Tiêu chí nghiệm thu: Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định.

### FC-08 – Host Availability | P0 | BR-01, BR-03

Theo dõi trạng thái scrape và probe; phân biệt mất Exporter với Host ngừng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ kiểm tra |
| Pre-Condition | Có target và probe nếu được cấu hình |
| Post-Condition | Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt. |

b. Flowchart – Luồng xử lý chính


![FC-08-flowchart](./Business-Process/flowcharts/FC-08-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-08-activity](./Activity-Diagram/FC-08-activity.png)




e. Tiêu chí nghiệm thu: Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt.

Tiêu chí nghiệm thu: Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt.

### FC-09 – Container Monitoring | P0 | BR-01

Thu thập CPU, RAM và trạng thái Container qua nguồn Metrics phù hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu cAdvisor mới |
| Pre-Condition | cAdvisor hoạt động và có inventory |
| Post-Condition | Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả. |

b. Flowchart – Luồng xử lý chính


![FC-09-flowchart](./Business-Process/flowcharts/FC-09-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-09-activity](./Activity-Diagram/FC-09-activity.png)




e. Tiêu chí nghiệm thu: Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả.

Tiêu chí nghiệm thu: Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả.

### FC-10 – Service Monitoring | P0 | BR-03

Kiểm tra Endpoint HTTP/API, trạng thái probe và thời gian phản hồi.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ probe |
| Pre-Condition | Blackbox có module và endpoint hợp lệ |
| Post-Condition | Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị. |

b. Flowchart – Luồng xử lý chính


![FC-10-flowchart](./Business-Process/flowcharts/FC-10-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-10-activity](./Activity-Diagram/FC-10-activity.png)




e. Tiêu chí nghiệm thu: Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị.

Tiêu chí nghiệm thu: Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị.

### FC-11 – Data Freshness | P0 | BR-02, BR-09

Phát hiện mẫu dữ liệu quá cũ hoặc không còn cập nhật; không thay bằng số 0.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ đánh giá |
| Pre-Condition | Có danh sách series kỳ vọng |
| Post-Condition | Ngắt scrape đủ thời gian: trạng thái stale/no data. |

b. Flowchart – Luồng xử lý chính


![FC-11-flowchart](./Business-Process/flowcharts/FC-11-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-11-activity](./Activity-Diagram/FC-11-activity.png)




e. Tiêu chí nghiệm thu: Ngắt scrape đủ thời gian: trạng thái stale/no data.

Tiêu chí nghiệm thu: Ngắt scrape đủ thời gian: trạng thái stale/no data.

### FC-12 – Host Grouping | P0 | BR-15, BR-16

Gắn nhãn môi trường, Zone, Rack, Host và Service để lọc và phân tích phụ thuộc.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator cập nhật topology |
| Pre-Condition | Có inventory được xác nhận |
| Post-Condition | Lọc rack/host trả đúng đối tượng. |

b. Flowchart – Luồng xử lý chính


![FC-12-flowchart](./Business-Process/flowcharts/FC-12-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-12-activity](./Activity-Diagram/FC-12-activity.png)




e. Tiêu chí nghiệm thu: Lọc rack/host trả đúng đối tượng.

Tiêu chí nghiệm thu: Lọc rack/host trả đúng đối tượng.






## 3.2. Dashboard

### 3.2.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Dashboard – Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái. |
| Tác nhân | Operator, Viewer, Grafana |
| Trigger | Mở Dashboard hoặc refresh |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

3.2.2. Luồng màn hình


![3.2.2-luong-man-hinh](../04-UI-UX/Wireframe/3.2.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

3.2.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

### FC-13 – Host Dashboard | P0 | BR-01, BR-02

Hiển thị tổng quan Host, bộ lọc máy chủ, CPU/RAM/Disk/Network/Uptime và trạng thái.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Host Dashboard |
| Pre-Condition | Grafana có datasource Prometheus |
| Post-Condition | Chọn Host-02 không hiện series Host-01. |

b. Flowchart – Luồng xử lý chính


![FC-13-flowchart](./Business-Process/flowcharts/FC-13-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-13-activity](./Activity-Diagram/FC-13-activity.png)




e. Tiêu chí nghiệm thu: Chọn Host-02 không hiện series Host-01.

Tiêu chí nghiệm thu: Chọn Host-02 không hiện series Host-01.

### FC-14 – Service Dashboard | P0 | BR-03

Hiển thị trạng thái dịch vụ, thời gian phản hồi và tài nguyên Container.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Service Dashboard |
| Pre-Condition | Có probe và cAdvisor |
| Post-Condition | Dừng API: panel probe lỗi dù Host còn chạy. |

b. Flowchart – Luồng xử lý chính


![FC-14-flowchart](./Business-Process/flowcharts/FC-14-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-14-activity](./Activity-Diagram/FC-14-activity.png)




e. Tiêu chí nghiệm thu: Dừng API: panel probe lỗi dù Host còn chạy.

Tiêu chí nghiệm thu: Dừng API: panel probe lỗi dù Host còn chạy.

### FC-15 – Self-Monitoring Dashboard | P0 | BR-09

Hiển thị tình trạng Prometheus, Grafana, Alertmanager, Target và lỗi thu thập.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Stack Dashboard |
| Pre-Condition | Có dữ liệu tự giám sát |
| Post-Condition | Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp. |

b. Flowchart – Luồng xử lý chính


![FC-15-flowchart](./Business-Process/flowcharts/FC-15-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-15-activity](./Activity-Diagram/FC-15-activity.png)




e. Tiêu chí nghiệm thu: Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp.

Tiêu chí nghiệm thu: Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp.

### FC-16 – Historical Metrics | P0 | BR-02

Cho phép chọn khoảng thời gian để xem xu hướng và đối chiếu sự cố.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng chọn thời gian |
| Pre-Condition | Datasource có dữ liệu lịch sử |
| Post-Condition | Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu. |

b. Flowchart – Luồng xử lý chính


![FC-16-flowchart](./Business-Process/flowcharts/FC-16-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-16-activity](./Activity-Diagram/FC-16-activity.png)




e. Tiêu chí nghiệm thu: Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu.

Tiêu chí nghiệm thu: Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu.

### FC-17 – Incident Visualization | P0 | BR-06, BR-12

Hiển thị Incident, cảnh báo liên quan, nguyên nhân nghi ngờ và phạm vi ảnh hưởng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Operator mở Incident |
| Pre-Condition | Backend đã lưu kết quả |
| Post-Condition | S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối. |

b. Flowchart – Luồng xử lý chính


![FC-17-flowchart](./Business-Process/flowcharts/FC-17-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-17-activity](./Activity-Diagram/FC-17-activity.png)




e. Tiêu chí nghiệm thu: S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối.

Tiêu chí nghiệm thu: S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối.

### FC-18 – Topology Visualization | P1 | BR-15

Trực quan hóa các nút và cạnh phụ thuộc giữa Host, VM và Service.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở topology |
| Pre-Condition | Có đồ thị đã kiểm tra |
| Post-Condition | Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh. |

b. Flowchart – Luồng xử lý chính


![FC-18-flowchart](./Business-Process/flowcharts/FC-18-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-18-activity](./Activity-Diagram/FC-18-activity.png)




e. Tiêu chí nghiệm thu: Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh.

Tiêu chí nghiệm thu: Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh.






## 3.3. Cảnh báo

### 3.3.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Cảnh báo – Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng. |
| Tác nhân | Administrator, Alertmanager, Operator |
| Trigger | Rule evaluation / webhook |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

3.3.2. Luồng màn hình


![3.3.2-luong-man-hinh](../04-UI-UX/Wireframe/3.3.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

3.3.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

### FC-19 – Alert Rules | P0 | BR-04

Cấu hình biểu thức, ngưỡng và thời gian xác nhận; kiểm thử trước khi áp dụng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator cấu hình rule |
| Pre-Condition | Có metric và quyền cấu hình |
| Post-Condition | Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối. |

b. Flowchart – Luồng xử lý chính


![FC-19-flowchart](./Business-Process/flowcharts/FC-19-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-19-activity](./Activity-Diagram/FC-19-activity.png)




e. Tiêu chí nghiệm thu: Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối.

Tiêu chí nghiệm thu: Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối.

### FC-20 – Alert Severity | P0 | BR-04

Phân loại Warning/Critical theo quy tắc đã thống nhất.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Rule tạo alert |
| Pre-Condition | Có chính sách severity |
| Post-Condition | Alert có severity đúng cấu hình. |

b. Flowchart – Luồng xử lý chính


![FC-20-flowchart](./Business-Process/flowcharts/FC-20-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-20-activity](./Activity-Diagram/FC-20-activity.png)




e. Tiêu chí nghiệm thu: Alert có severity đúng cấu hình.

Tiêu chí nghiệm thu: Alert có severity đúng cấu hình.

### FC-21 – Alert Notification | P0 | BR-04

Chuyển thông báo tới điểm nhận được cấu hình, ghi nhận kết quả gửi.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alertmanager nhận alert đủ điều kiện |
| Pre-Condition | Có route và receiver |
| Post-Condition | Webhook nhận payload; lỗi gửi không được tính thành công. |

b. Flowchart – Luồng xử lý chính


![FC-21-flowchart](./Business-Process/flowcharts/FC-21-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-21-activity](./Activity-Diagram/FC-21-activity.png)




e. Tiêu chí nghiệm thu: Webhook nhận payload; lỗi gửi không được tính thành công.

Tiêu chí nghiệm thu: Webhook nhận payload; lỗi gửi không được tính thành công.

### FC-22 – Alert History | P0 | BR-05

Lưu sự kiện firing/resolved, nhãn, thời gian và liên kết Incident để truy vết.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Backend nhận webhook |
| Pre-Condition | Payload hợp lệ |
| Post-Condition | Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết. |

b. Flowchart – Luồng xử lý chính


![FC-22-flowchart](./Business-Process/flowcharts/FC-22-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-22-activity](./Activity-Diagram/FC-22-activity.png)




e. Tiêu chí nghiệm thu: Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết.

Tiêu chí nghiệm thu: Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết.

### FC-23 – Recovery Detection | P0 | BR-05

Ghi nhận khi điều kiện cảnh báo kết thúc, đối chiếu phục hồi thực tế.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Điều kiện rule kết thúc |
| Pre-Condition | Alert đang firing |
| Post-Condition | Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc. |

b. Flowchart – Luồng xử lý chính


![FC-23-flowchart](./Business-Process/flowcharts/FC-23-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-23-activity](./Activity-Diagram/FC-23-activity.png)




e. Tiêu chí nghiệm thu: Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc.

Tiêu chí nghiệm thu: Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc.

### FC-24 – Alert Grouping | P0 | BR-13

Gom thông báo theo nhãn và ngữ cảnh, giữ thông tin cảnh báo thành phần.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alertmanager nhận alert |
| Pre-Condition | Có cấu hình grouping |
| Post-Condition | Các alert cùng nhóm nằm trong một thông báo theo cấu hình. |

b. Flowchart – Luồng xử lý chính


![FC-24-flowchart](./Business-Process/flowcharts/FC-24-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-24-activity](./Activity-Diagram/FC-24-activity.png)




e. Tiêu chí nghiệm thu: Các alert cùng nhóm nằm trong một thông báo theo cấu hình.

Tiêu chí nghiệm thu: Các alert cùng nhóm nằm trong một thông báo theo cấu hình.

### FC-25 – Alert Deduplication | P0 | BR-13

Hạn chế gửi lại cùng cảnh báo không đổi theo chính sách đã cấu hình.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alert không đổi được đánh giá lại |
| Pre-Condition | Có chính sách lặp |
| Post-Condition | Alert không đổi không gửi lại ngoài chính sách. |

b. Flowchart – Luồng xử lý chính


![FC-25-flowchart](./Business-Process/flowcharts/FC-25-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-25-activity](./Activity-Diagram/FC-25-activity.png)




e. Tiêu chí nghiệm thu: Alert không đổi không gửi lại ngoài chính sách.

Tiêu chí nghiệm thu: Alert không đổi không gửi lại ngoài chính sách.

### FC-26 – Alert Inhibition | P0 | BR-13

Hạn chế thông báo triệu chứng khi cảnh báo nguyên nhân phù hợp đang hoạt động.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có alert nguyên nhân và triệu chứng |
| Pre-Condition | Inhibition rule hợp lệ |
| Post-Condition | Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn. |

b. Flowchart – Luồng xử lý chính


![FC-26-flowchart](./Business-Process/flowcharts/FC-26-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-26-activity](./Activity-Diagram/FC-26-activity.png)




e. Tiêu chí nghiệm thu: Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn.

Tiêu chí nghiệm thu: Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn.

### FC-27 – Alert Stability | P0 | BR-13

Dùng thời gian xác nhận và điều kiện phục hồi phù hợp để giảm dao động.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Rule được đánh giá |
| Pre-Condition | Có chu kỳ evaluation |
| Post-Condition | S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing. |

b. Flowchart – Luồng xử lý chính


![FC-27-flowchart](./Business-Process/flowcharts/FC-27-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-27-activity](./Activity-Diagram/FC-27-activity.png)




e. Tiêu chí nghiệm thu: S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing.

Tiêu chí nghiệm thu: S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing.






## 3.4. Nghiên cứu nâng cao

### 3.4.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Nghiên cứu nâng cao – Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo. |
| Tác nhân | Backend, Watchdog, Operator, Administrator |
| Trigger | Webhook, lịch phân tích hoặc probe độc lập |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

3.4.2. Luồng màn hình


![3.4.2-luong-man-hinh](../04-UI-UX/Wireframe/3.4.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

3.4.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

### FC-28 – Self-Monitoring | P0 | BR-09

Theo dõi từng thành phần Stack, trạng thái scrape và đường gửi thông báo.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch self-monitoring |
| Pre-Condition | Có endpoint stack và kiểm tra đường gửi |
| Post-Condition | Dừng từng thành phần: phát hiện đúng phần không khả dụng. |

b. Flowchart – Luồng xử lý chính


![FC-28-flowchart](./Business-Process/flowcharts/FC-28-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-28-activity](./Activity-Diagram/FC-28-activity.png)




e. Tiêu chí nghiệm thu: Dừng từng thành phần: phát hiện đúng phần không khả dụng.

Tiêu chí nghiệm thu: Dừng từng thành phần: phát hiện đúng phần không khả dụng.

### FC-29 – Independent Watchdog | P0 | BR-10

Kiểm tra IMS từ môi trường độc lập, gửi cảnh báo qua kênh không phụ thuộc IMS.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch watchdog |
| Pre-Condition | Watchdog chạy ngoài miền lỗi IMS |
| Post-Condition | Dừng Stack chính vẫn nhận cảnh báo ngoài Stack. |

b. Flowchart – Luồng xử lý chính


![FC-29-flowchart](./Business-Process/flowcharts/FC-29-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-29-activity](./Activity-Diagram/FC-29-activity.png)




e. Tiêu chí nghiệm thu: Dừng Stack chính vẫn nhận cảnh báo ngoài Stack.

Tiêu chí nghiệm thu: Dừng Stack chính vẫn nhận cảnh báo ngoài Stack.

### FC-30 – Dependency Management | P0 | BR-15, BR-16

Lưu quan hệ Host–VM–Container–Service phục vụ phân tích sự cố.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator nhập topology |
| Pre-Condition | Có inventory hợp lệ |
| Post-Condition | API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host. |

b. Flowchart – Luồng xử lý chính


![FC-30-flowchart](./Business-Process/flowcharts/FC-30-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-30-activity](./Activity-Diagram/FC-30-activity.png)




e. Tiêu chí nghiệm thu: API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host.

Tiêu chí nghiệm thu: API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host.

### FC-31 – Alert Correlation | P0 | BR-11

Liên kết cảnh báo theo thời gian, nhãn và quan hệ phụ thuộc; giữ bằng chứng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Backend nhận alert hợp lệ |
| Pre-Condition | Có lịch sử và topology |
| Post-Condition | S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ. |

b. Flowchart – Luồng xử lý chính


![FC-31-flowchart](./Business-Process/flowcharts/FC-31-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-31-activity](./Activity-Diagram/FC-31-activity.png)




e. Tiêu chí nghiệm thu: S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ.

Tiêu chí nghiệm thu: S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ.

### FC-32 – Incident Grouping | P0 | BR-11

Tạo Incident có mã riêng, danh sách cảnh báo và trạng thái vòng đời.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có kết quả tương quan |
| Pre-Condition | Alert đã lưu |
| Post-Condition | Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái. |

b. Flowchart – Luồng xử lý chính


![FC-32-flowchart](./Business-Process/flowcharts/FC-32-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-32-activity](./Activity-Diagram/FC-32-activity.png)




e. Tiêu chí nghiệm thu: Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái.

Tiêu chí nghiệm thu: Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái.

### FC-33 – Root Cause Analysis | P0 | BR-12

Đề xuất nguyên nhân nghi ngờ dựa trên đồ thị và bằng chứng, không khẳng định tuyệt đối.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Incident được cập nhật |
| Pre-Condition | Có alert và quan hệ phụ thuộc |
| Post-Condition | DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý. |

b. Flowchart – Luồng xử lý chính


![FC-33-flowchart](./Business-Process/flowcharts/FC-33-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-33-activity](./Activity-Diagram/FC-33-activity.png)




e. Tiêu chí nghiệm thu: DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý.

Tiêu chí nghiệm thu: DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý.

### FC-34 – Impact Analysis | P0 | BR-12

Xác định ảnh hưởng trực tiếp/gián tiếp; phân biệt nguy cơ và ảnh hưởng xác nhận.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có ứng viên RCA |
| Pre-Condition | Đồ thị có cạnh hợp lệ |
| Post-Condition | Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi. |

b. Flowchart – Luồng xử lý chính


![FC-34-flowchart](./Business-Process/flowcharts/FC-34-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-34-activity](./Activity-Diagram/FC-34-activity.png)




e. Tiêu chí nghiệm thu: Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi.

Tiêu chí nghiệm thu: Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi.

### FC-35 – Historical Baseline | P0 | BR-14

Xây dựng mức tham chiếu từ dữ liệu lịch sử bình thường theo cửa sổ phù hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch xây baseline |
| Pre-Condition | Có dữ liệu lịch sử đủ mẫu |
| Post-Condition | Baseline tái lập; thiếu mẫu báo không đủ dữ liệu. |

b. Flowchart – Luồng xử lý chính


![FC-35-flowchart](./Business-Process/flowcharts/FC-35-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-35-activity](./Activity-Diagram/FC-35-activity.png)




e. Tiêu chí nghiệm thu: Baseline tái lập; thiếu mẫu báo không đủ dữ liệu.

Tiêu chí nghiệm thu: Baseline tái lập; thiếu mẫu báo không đủ dữ liệu.

### FC-36 – Anomaly Detection | P0 | BR-14

Phát hiện điểm hoặc khoảng thời gian lệch baseline; ghi nhận điểm bất thường.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu mới |
| Pre-Condition | Baseline hợp lệ |
| Post-Condition | Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố. |

b. Flowchart – Luồng xử lý chính


![FC-36-flowchart](./Business-Process/flowcharts/FC-36-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-36-activity](./Activity-Diagram/FC-36-activity.png)




e. Tiêu chí nghiệm thu: Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố.

Tiêu chí nghiệm thu: Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố.

### FC-37 – Predictive Monitoring | P1 | BR-14

Dự báo xu hướng vượt ngưỡng, ví dụ dung lượng Disk; đánh giá sai số.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Chạy thử dự báo |
| Pre-Condition | Có chuỗi phù hợp |
| Post-Condition | Xuất dự báo và sai số trên dữ liệu giữ lại. |

b. Flowchart – Luồng xử lý chính


![FC-37-flowchart](./Business-Process/flowcharts/FC-37-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-37-activity](./Activity-Diagram/FC-37-activity.png)




e. Tiêu chí nghiệm thu: Xuất dự báo và sai số trên dữ liệu giữ lại.

Tiêu chí nghiệm thu: Xuất dự báo và sai số trên dữ liệu giữ lại.

### FC-38 – Algorithm Comparison | P0 | BR-14

So sánh phương pháp trên cùng dữ liệu có nhãn và điều kiện đo.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm chạy thực nghiệm |
| Pre-Condition | Có ít nhất hai phương pháp và dữ liệu nhãn |
| Post-Condition | Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng. |

b. Flowchart – Luồng xử lý chính


![FC-38-flowchart](./Business-Process/flowcharts/FC-38-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-38-activity](./Activity-Diagram/FC-38-activity.png)




e. Tiêu chí nghiệm thu: Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng.

Tiêu chí nghiệm thu: Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng.

### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04

Chuyển kết quả bất thường thành cảnh báo thực nghiệm có nhãn, thời gian và bằng chứng; hạn chế gửi lặp. Cần bổ sung Task tích hợp.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | FC-36 phát hiện bất thường |
| Pre-Condition | Có đường tích hợp cảnh báo thử nghiệm |
| Post-Condition | Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp. |

b. Flowchart – Luồng xử lý chính


![FC-39-flowchart](./Business-Process/flowcharts/FC-39-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-39-activity](./Activity-Diagram/FC-39-activity.png)




e. Tiêu chí nghiệm thu: Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp.

Tiêu chí nghiệm thu: Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp.






## 3.5. Kiểm thử và đánh giá

### 3.5.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Kiểm thử và đánh giá – Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab. |
| Tác nhân | Nhóm kiểm thử, Administrator |
| Trigger | Chạy kịch bản được phép |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

3.5.2. Luồng màn hình


![3.5.2-luong-man-hinh](../04-UI-UX/Wireframe/3.5.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

3.5.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

### FC-40 – Fault Simulation | P0 | BR-07, BR-08

Tạo lỗi có kiểm soát và có cơ chế khôi phục trong Lab.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Tester bắt đầu thử nghiệm |
| Pre-Condition | Lab được cấp phép và có cleanup |
| Post-Condition | S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục. |

b. Flowchart – Luồng xử lý chính


![FC-40-flowchart](./Business-Process/flowcharts/FC-40-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-40-activity](./Activity-Diagram/FC-40-activity.png)




e. Tiêu chí nghiệm thu: S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục.

Tiêu chí nghiệm thu: S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục.

### FC-41 – Experiment Tracking | P0 | BR-07

Lưu mã lần thử, kịch bản, cấu hình, mốc thời gian và ground truth.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Bắt đầu lần thử |
| Pre-Condition | Có kịch bản đã chốt |
| Post-Condition | Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu. |

b. Flowchart – Luồng xử lý chính


![FC-41-flowchart](./Business-Process/flowcharts/FC-41-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-41-activity](./Activity-Diagram/FC-41-activity.png)




e. Tiêu chí nghiệm thu: Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu.

Tiêu chí nghiệm thu: Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu.

### FC-42 – KPI Calculation | P0 | BR-07

Tính độ trễ phát hiện, thông báo, phục hồi và tỷ lệ phát hiện.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Kết thúc lần thử |
| Pre-Condition | Có mốc thời gian cùng chuẩn |
| Post-Condition | Đối chiếu phép tính thủ công; phân biệt webhook với người nhận. |

b. Flowchart – Luồng xử lý chính


![FC-42-flowchart](./Business-Process/flowcharts/FC-42-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-42-activity](./Activity-Diagram/FC-42-activity.png)




e. Tiêu chí nghiệm thu: Đối chiếu phép tính thủ công; phân biệt webhook với người nhận.

Tiêu chí nghiệm thu: Đối chiếu phép tính thủ công; phân biệt webhook với người nhận.

### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07

So sánh số thông báo trước/sau và kiểm tra không bỏ sót sự cố quan trọng.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có hai lượt thử so sánh |
| Pre-Condition | Cùng kịch bản và cửa sổ |
| Post-Condition | Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A. |

b. Flowchart – Luồng xử lý chính


![FC-43-flowchart](./Business-Process/flowcharts/FC-43-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-43-activity](./Activity-Diagram/FC-43-activity.png)




e. Tiêu chí nghiệm thu: Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A.

Tiêu chí nghiệm thu: Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A.

### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07

Đối chiếu Incident, nguyên nhân và ảnh hưởng với ground truth.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Kết thúc thử correlation |
| Pre-Condition | Có ground truth độc lập |
| Post-Condition | Có kết quả đúng/sai và precision/recall ảnh hưởng. |

b. Flowchart – Luồng xử lý chính


![FC-44-flowchart](./Business-Process/flowcharts/FC-44-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-44-activity](./Activity-Diagram/FC-44-activity.png)




e. Tiêu chí nghiệm thu: Có kết quả đúng/sai và precision/recall ảnh hưởng.

Tiêu chí nghiệm thu: Có kết quả đúng/sai và precision/recall ảnh hưởng.

### FC-45 – Experiment Report | P0 | BR-07, BR-08

Xuất kết quả thực nghiệm và nêu giới hạn, điều kiện tái lập.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Tester yêu cầu xuất kết quả |
| Pre-Condition | Có dữ liệu thực nghiệm |
| Post-Condition | Người khác tái lập được phép đo từ bằng chứng. |

b. Flowchart – Luồng xử lý chính


![FC-45-flowchart](./Business-Process/flowcharts/FC-45-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-45-activity](./Activity-Diagram/FC-45-activity.png)




e. Tiêu chí nghiệm thu: Người khác tái lập được phép đo từ bằng chứng.

Tiêu chí nghiệm thu: Người khác tái lập được phép đo từ bằng chứng.






## 3.6. Mở rộng

### 3.6.1. Thông tin chung chức năng

| Thuộc tính | Đặc tả |
| --- | --- |
| Mục đích | Mở rộng – Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics. |
| Tác nhân | Administrator, Operator |
| Trigger | Kích hoạt mở rộng đã duyệt |
| Pre-Condition | Môi trường Lab và nguồn dữ liệu liên quan sẵn sàng; quyền phù hợp. |
| Post-Condition | Kết quả từng FC được ghi nhận/hiển thị; lỗi được phân biệt với trạng thái thành công. |

3.6.2. Luồng màn hình


![3.6.2-luong-man-hinh](../04-UI-UX/Wireframe/3.6.2-luong-man-hinh.png)

Đây là luồng thao tác đề xuất; các tiến trình tự động không có màn hình riêng.

3.6.3. Mô tả chi tiết các thành phần trên màn hình / cấu hình

### FC-46 – Auto Discovery | P1 | BR-17

Phát hiện Endpoint trong dải mạng được cấp quyền; không đồng nghĩa đã thu thập được Metrics.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator chạy discovery |
| Pre-Condition | Có allowlist và quyền |
| Post-Condition | Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công. |

b. Flowchart – Luồng xử lý chính


![FC-46-flowchart](./Business-Process/flowcharts/FC-46-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-46-activity](./Activity-Diagram/FC-46-activity.png)




e. Tiêu chí nghiệm thu: Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công.

Tiêu chí nghiệm thu: Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công.

### FC-47 – Auto Registration | P1 | BR-17

Kiểm tra Exporter, loại trùng và cập nhật Target hợp lệ vào Prometheus.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Ứng viên được xác nhận |
| Pre-Condition | FC-46 có kết quả và quyền |
| Post-Condition | Target hợp lệ được thêm; lỗi không phá cấu hình. |

b. Flowchart – Luồng xử lý chính


![FC-47-flowchart](./Business-Process/flowcharts/FC-47-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-47-activity](./Activity-Diagram/FC-47-activity.png)




e. Tiêu chí nghiệm thu: Target hợp lệ được thêm; lỗi không phá cấu hình.

Tiêu chí nghiệm thu: Target hợp lệ được thêm; lỗi không phá cấu hình.

### FC-48 – Automated Exporter Deployment | P1 | BR-18

Thử tự động cài và cấu hình Exporter bằng công cụ quản trị được cấp quyền.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator yêu cầu triển khai |
| Pre-Condition | Có quyền quản trị host |
| Post-Condition | Cài exporter trên Host thử và xác minh scrape. |

b. Flowchart – Luồng xử lý chính


![FC-48-flowchart](./Business-Process/flowcharts/FC-48-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-48-activity](./Activity-Diagram/FC-48-activity.png)




e. Tiêu chí nghiệm thu: Cài exporter trên Host thử và xác minh scrape.

Tiêu chí nghiệm thu: Cài exporter trên Host thử và xác minh scrape.

### FC-49 – Cloud Monitoring Integration | P1 | BR-18

Thử giám sát VM Cloud và kiểm soát chi phí, quyền truy cập.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm quyết định thử Cloud |
| Pre-Condition | Có tài khoản và ngân sách được duyệt |
| Post-Condition | Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật. |

b. Flowchart – Luồng xử lý chính


![FC-49-flowchart](./Business-Process/flowcharts/FC-49-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-49-activity](./Activity-Diagram/FC-49-activity.png)




e. Tiêu chí nghiệm thu: Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật.

Tiêu chí nghiệm thu: Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật.

### FC-50 – ML-Based Anomaly Detection | P1 | BR-19

Thử Isolation Forest hoặc phương pháp ML phù hợp, so sánh với baseline.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm thử ML |
| Pre-Condition | Có dữ liệu và phương pháp baseline |
| Post-Condition | Báo cáo cùng KPI FC-38. |

b. Flowchart – Luồng xử lý chính


![FC-50-flowchart](./Business-Process/flowcharts/FC-50-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-50-activity](./Activity-Diagram/FC-50-activity.png)




e. Tiêu chí nghiệm thu: Báo cáo cùng KPI FC-38.

Tiêu chí nghiệm thu: Báo cáo cùng KPI FC-38.

### FC-51 – AI Incident Assistant | P2 | BR-20

Tóm tắt bằng chứng sự cố và đề xuất hướng xử lý có kiểm chứng, không tự thực thi.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Operator yêu cầu hỗ trợ |
| Pre-Condition | Có incident và quyền đọc |
| Post-Condition | Đề xuất được người vận hành kiểm chứng. |

b. Flowchart – Luồng xử lý chính


![FC-51-flowchart](./Business-Process/flowcharts/FC-51-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-51-activity](./Activity-Diagram/FC-51-activity.png)




e. Tiêu chí nghiệm thu: Đề xuất được người vận hành kiểm chứng.

Tiêu chí nghiệm thu: Đề xuất được người vận hành kiểm chứng.

### FC-52 – Telegram Notification | P2 | BR-20

Gửi thông báo cảnh báo và phục hồi qua Telegram nếu được cấu hình.

a. Thông tin chung và điều kiện

| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alert đủ điều kiện gửi Telegram |
| Pre-Condition | Có bot và kênh được cấp quyền |
| Post-Condition | Thông báo thử đến đúng kênh; không lộ token. |

b. Flowchart – Luồng xử lý chính


![FC-52-flowchart](./Business-Process/flowcharts/FC-52-flowchart.png)

c. Activity Diagram – Luồng thay thế và ngoại lệ


![FC-52-activity](./Activity-Diagram/FC-52-activity.png)




e. Tiêu chí nghiệm thu: Thông báo thử đến đúng kênh; không lộ token.

Tiêu chí nghiệm thu: Thông báo thử đến đúng kênh; không lộ token.
