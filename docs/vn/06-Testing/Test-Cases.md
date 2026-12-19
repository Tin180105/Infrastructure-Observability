## 5. KIỂM THỬ, TRUY VẾT VÀ NGHIỆM THU

| Mã | Kịch bản | Mục tiêu | Phạm vi |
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

## Tiêu chí nghiệm thu & điều kiện từng chức năng (FC-01 – FC-52)

### FC-01 – Host Registration | P0 | BR-01, BR-08
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator khai báo Host |
| Pre-Condition | Có quyền quản trị và endpoint được cấp phép |
| Post-Condition | Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt. |

e. Tiêu chí nghiệm thu: Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt.

Tiêu chí nghiệm thu: Target hợp lệ xuất hiện trong Prometheus; target lỗi có lý do, không ghi đè cấu hình tốt.

### FC-02 – Multi-Host Monitoring | P0 | BR-01
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ scrape |
| Pre-Condition | Ít nhất hai target đã đăng ký |
| Post-Condition | Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia. |

e. Tiêu chí nghiệm thu: Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia.

Tiêu chí nghiệm thu: Hai Host có dữ liệu độc lập; ngắt một Host không làm mất dữ liệu Host kia.

### FC-03 – CPU Monitoring | P0 | BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu CPU mới hoặc truy vấn dashboard |
| Pre-Condition | Node Exporter có dữ liệu CPU |
| Post-Condition | Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data. |

e. Tiêu chí nghiệm thu: Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data.

Tiêu chí nghiệm thu: Tăng tải CPU Lab làm biểu đồ tăng; không có mẫu hiển thị No data.

### FC-04 – RAM Monitoring | P0 | BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu RAM mới |
| Pre-Condition | Có hai metric cùng host |
| Post-Condition | So sánh với free; mẫu thiếu không quy về 0. |

e. Tiêu chí nghiệm thu: So sánh với free; mẫu thiếu không quy về 0.

Tiêu chí nghiệm thu: So sánh với free; mẫu thiếu không quy về 0.

### FC-05 – Disk Monitoring | P0 | BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu filesystem mới |
| Pre-Condition | Mount thuộc danh sách giám sát |
| Post-Condition | Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính. |

e. Tiêu chí nghiệm thu: Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính.

Tiêu chí nghiệm thu: Tạo file thử trên mount Lab làm mức dùng tăng; mẫu số 0 không tính.

### FC-06 – Network Monitoring | P0 | BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu network mới |
| Pre-Condition | Interface được giám sát |
| Post-Condition | Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ. |

e. Tiêu chí nghiệm thu: Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ.

Tiêu chí nghiệm thu: Tạo lưu lượng thử; không nhầm counter tích lũy với tốc độ.

### FC-07 – Uptime Monitoring | P0 | BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Truy vấn uptime |
| Pre-Condition | Có mẫu boot time mới |
| Post-Condition | Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định. |

e. Tiêu chí nghiệm thu: Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định.

Tiêu chí nghiệm thu: Khởi động lại Host làm uptime giảm; thiếu dữ liệu báo không xác định.

### FC-08 – Host Availability | P0 | BR-01, BR-03
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ kiểm tra |
| Pre-Condition | Có target và probe nếu được cấu hình |
| Post-Condition | Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt. |

e. Tiêu chí nghiệm thu: Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt.

Tiêu chí nghiệm thu: Dừng exporter: báo lỗi thu thập; không tự kết luận Host tắt.

### FC-09 – Container Monitoring | P0 | BR-01
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu cAdvisor mới |
| Pre-Condition | cAdvisor hoạt động và có inventory |
| Post-Condition | Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả. |

e. Tiêu chí nghiệm thu: Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả.

Tiêu chí nghiệm thu: Dừng container thử: mất metric/trạng thái được phân biệt; không báo CPU 0 giả.

### FC-10 – Service Monitoring | P0 | BR-03
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ probe |
| Pre-Condition | Blackbox có module và endpoint hợp lệ |
| Post-Condition | Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị. |

e. Tiêu chí nghiệm thu: Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị.

Tiêu chí nghiệm thu: Endpoint lỗi cho probe thất bại; thời gian phản hồi có đơn vị.

### FC-11 – Data Freshness | P0 | BR-02, BR-09
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến chu kỳ đánh giá |
| Pre-Condition | Có danh sách series kỳ vọng |
| Post-Condition | Ngắt scrape đủ thời gian: trạng thái stale/no data. |

e. Tiêu chí nghiệm thu: Ngắt scrape đủ thời gian: trạng thái stale/no data.

Tiêu chí nghiệm thu: Ngắt scrape đủ thời gian: trạng thái stale/no data.

### FC-12 – Host Grouping | P0 | BR-15, BR-16
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator cập nhật topology |
| Pre-Condition | Có inventory được xác nhận |
| Post-Condition | Lọc rack/host trả đúng đối tượng. |

e. Tiêu chí nghiệm thu: Lọc rack/host trả đúng đối tượng.

Tiêu chí nghiệm thu: Lọc rack/host trả đúng đối tượng.

### FC-13 – Host Dashboard | P0 | BR-01, BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Host Dashboard |
| Pre-Condition | Grafana có datasource Prometheus |
| Post-Condition | Chọn Host-02 không hiện series Host-01. |

e. Tiêu chí nghiệm thu: Chọn Host-02 không hiện series Host-01.

Tiêu chí nghiệm thu: Chọn Host-02 không hiện series Host-01.

### FC-14 – Service Dashboard | P0 | BR-03
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Service Dashboard |
| Pre-Condition | Có probe và cAdvisor |
| Post-Condition | Dừng API: panel probe lỗi dù Host còn chạy. |

e. Tiêu chí nghiệm thu: Dừng API: panel probe lỗi dù Host còn chạy.

Tiêu chí nghiệm thu: Dừng API: panel probe lỗi dù Host còn chạy.

### FC-15 – Self-Monitoring Dashboard | P0 | BR-09
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở Stack Dashboard |
| Pre-Condition | Có dữ liệu tự giám sát |
| Post-Condition | Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp. |

e. Tiêu chí nghiệm thu: Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp.

Tiêu chí nghiệm thu: Dừng Alertmanager: panel/Watchdog phản ánh lỗi phù hợp.

### FC-16 – Historical Metrics | P0 | BR-02
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng chọn thời gian |
| Pre-Condition | Datasource có dữ liệu lịch sử |
| Post-Condition | Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu. |

e. Tiêu chí nghiệm thu: Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu.

Tiêu chí nghiệm thu: Chọn khoảng chứa lỗi thấy biến động; ngoài retention báo thiếu dữ liệu.

### FC-17 – Incident Visualization | P0 | BR-06, BR-12
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Operator mở Incident |
| Pre-Condition | Backend đã lưu kết quả |
| Post-Condition | S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối. |

e. Tiêu chí nghiệm thu: S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối.

Tiêu chí nghiệm thu: S6 hiện Incident và cảnh báo gốc; không khẳng định RCA tuyệt đối.

### FC-18 – Topology Visualization | P1 | BR-15
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Người dùng mở topology |
| Pre-Condition | Có đồ thị đã kiểm tra |
| Post-Condition | Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh. |

e. Tiêu chí nghiệm thu: Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh.

Tiêu chí nghiệm thu: Đồ thị khớp dữ liệu khai báo; không tự suy diễn cạnh.

### FC-19 – Alert Rules | P0 | BR-04
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator cấu hình rule |
| Pre-Condition | Có metric và quyền cấu hình |
| Post-Condition | Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối. |

e. Tiêu chí nghiệm thu: Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối.

Tiêu chí nghiệm thu: Rule hợp lệ kích hoạt theo điều kiện; rule sai bị từ chối.

### FC-20 – Alert Severity | P0 | BR-04
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Rule tạo alert |
| Pre-Condition | Có chính sách severity |
| Post-Condition | Alert có severity đúng cấu hình. |

e. Tiêu chí nghiệm thu: Alert có severity đúng cấu hình.

Tiêu chí nghiệm thu: Alert có severity đúng cấu hình.

### FC-21 – Alert Notification | P0 | BR-04
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alertmanager nhận alert đủ điều kiện |
| Pre-Condition | Có route và receiver |
| Post-Condition | Webhook nhận payload; lỗi gửi không được tính thành công. |

e. Tiêu chí nghiệm thu: Webhook nhận payload; lỗi gửi không được tính thành công.

Tiêu chí nghiệm thu: Webhook nhận payload; lỗi gửi không được tính thành công.

### FC-22 – Alert History | P0 | BR-05
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Backend nhận webhook |
| Pre-Condition | Payload hợp lệ |
| Post-Condition | Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết. |

e. Tiêu chí nghiệm thu: Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết.

Tiêu chí nghiệm thu: Gửi lại cùng sự kiện không tạo bản ghi trùng; lịch sử firing/resolved còn truy vết.

### FC-23 – Recovery Detection | P0 | BR-05
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Điều kiện rule kết thúc |
| Pre-Condition | Alert đang firing |
| Post-Condition | Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc. |

e. Tiêu chí nghiệm thu: Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc.

Tiêu chí nghiệm thu: Khôi phục dịch vụ: ghi resolved, tính độ trễ nếu đủ mốc.

### FC-24 – Alert Grouping | P0 | BR-13
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alertmanager nhận alert |
| Pre-Condition | Có cấu hình grouping |
| Post-Condition | Các alert cùng nhóm nằm trong một thông báo theo cấu hình. |

e. Tiêu chí nghiệm thu: Các alert cùng nhóm nằm trong một thông báo theo cấu hình.

Tiêu chí nghiệm thu: Các alert cùng nhóm nằm trong một thông báo theo cấu hình.

### FC-25 – Alert Deduplication | P0 | BR-13
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alert không đổi được đánh giá lại |
| Pre-Condition | Có chính sách lặp |
| Post-Condition | Alert không đổi không gửi lại ngoài chính sách. |

e. Tiêu chí nghiệm thu: Alert không đổi không gửi lại ngoài chính sách.

Tiêu chí nghiệm thu: Alert không đổi không gửi lại ngoài chính sách.

### FC-26 – Alert Inhibition | P0 | BR-13
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có alert nguyên nhân và triệu chứng |
| Pre-Condition | Inhibition rule hợp lệ |
| Post-Condition | Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn. |

e. Tiêu chí nghiệm thu: Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn.

Tiêu chí nghiệm thu: Host lỗi hạn chế thông báo phụ thuộc; host khác không bị chặn.

### FC-27 – Alert Stability | P0 | BR-13
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Rule được đánh giá |
| Pre-Condition | Có chu kỳ evaluation |
| Post-Condition | S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing. |

e. Tiêu chí nghiệm thu: S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing.

Tiêu chí nghiệm thu: S4 không firing nếu spike ngắn hơn for; lỗi kéo dài vẫn firing.

### FC-28 – Self-Monitoring | P0 | BR-09
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch self-monitoring |
| Pre-Condition | Có endpoint stack và kiểm tra đường gửi |
| Post-Condition | Dừng từng thành phần: phát hiện đúng phần không khả dụng. |

e. Tiêu chí nghiệm thu: Dừng từng thành phần: phát hiện đúng phần không khả dụng.

Tiêu chí nghiệm thu: Dừng từng thành phần: phát hiện đúng phần không khả dụng.

### FC-29 – Independent Watchdog | P0 | BR-10
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch watchdog |
| Pre-Condition | Watchdog chạy ngoài miền lỗi IMS |
| Post-Condition | Dừng Stack chính vẫn nhận cảnh báo ngoài Stack. |

e. Tiêu chí nghiệm thu: Dừng Stack chính vẫn nhận cảnh báo ngoài Stack.

Tiêu chí nghiệm thu: Dừng Stack chính vẫn nhận cảnh báo ngoài Stack.

### FC-30 – Dependency Management | P0 | BR-15, BR-16
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator nhập topology |
| Pre-Condition | Có inventory hợp lệ |
| Post-Condition | API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host. |

e. Tiêu chí nghiệm thu: API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host.

Tiêu chí nghiệm thu: API phụ thuộc DB; truy vấn được đường phụ thuộc qua hai Host.

### FC-31 – Alert Correlation | P0 | BR-11
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Backend nhận alert hợp lệ |
| Pre-Condition | Có lịch sử và topology |
| Post-Condition | S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ. |

e. Tiêu chí nghiệm thu: S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ.

Tiêu chí nghiệm thu: S6 gom alert liên quan; hai Host độc lập không bị gom chỉ vì cùng giờ.

### FC-32 – Incident Grouping | P0 | BR-11
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có kết quả tương quan |
| Pre-Condition | Alert đã lưu |
| Post-Condition | Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái. |

e. Tiêu chí nghiệm thu: Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái.

Tiêu chí nghiệm thu: Alert đến lại không tạo Incident trùng; giữ lịch sử trạng thái.

### FC-33 – Root Cause Analysis | P0 | BR-12
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Incident được cập nhật |
| Pre-Condition | Có alert và quan hệ phụ thuộc |
| Post-Condition | DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý. |

e. Tiêu chí nghiệm thu: DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý.

Tiêu chí nghiệm thu: DB lỗi có bằng chứng: DB là ứng viên; không khẳng định nguyên nhân vật lý.

### FC-34 – Impact Analysis | P0 | BR-12
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có ứng viên RCA |
| Pre-Condition | Đồ thị có cạnh hợp lệ |
| Post-Condition | Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi. |

e. Tiêu chí nghiệm thu: Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi.

Tiêu chí nghiệm thu: Phân biệt dịch vụ có nguy cơ với dịch vụ xác nhận lỗi.

### FC-35 – Historical Baseline | P0 | BR-14
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Đến lịch xây baseline |
| Pre-Condition | Có dữ liệu lịch sử đủ mẫu |
| Post-Condition | Baseline tái lập; thiếu mẫu báo không đủ dữ liệu. |

e. Tiêu chí nghiệm thu: Baseline tái lập; thiếu mẫu báo không đủ dữ liệu.

Tiêu chí nghiệm thu: Baseline tái lập; thiếu mẫu báo không đủ dữ liệu.

### FC-36 – Anomaly Detection | P0 | BR-14
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có mẫu mới |
| Pre-Condition | Baseline hợp lệ |
| Post-Condition | Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố. |

e. Tiêu chí nghiệm thu: Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố.

Tiêu chí nghiệm thu: Phát hiện mẫu bất thường có nhãn; không đồng nhất bất thường với sự cố.

### FC-37 – Predictive Monitoring | P1 | BR-14
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Chạy thử dự báo |
| Pre-Condition | Có chuỗi phù hợp |
| Post-Condition | Xuất dự báo và sai số trên dữ liệu giữ lại. |

e. Tiêu chí nghiệm thu: Xuất dự báo và sai số trên dữ liệu giữ lại.

Tiêu chí nghiệm thu: Xuất dự báo và sai số trên dữ liệu giữ lại.

### FC-38 – Algorithm Comparison | P0 | BR-14
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm chạy thực nghiệm |
| Pre-Condition | Có ít nhất hai phương pháp và dữ liệu nhãn |
| Post-Condition | Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng. |

e. Tiêu chí nghiệm thu: Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng.

Tiêu chí nghiệm thu: Có bảng precision/recall/F1/delay/false alerts; không dùng test để chọn ngưỡng.

### FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | FC-36 phát hiện bất thường |
| Pre-Condition | Có đường tích hợp cảnh báo thử nghiệm |
| Post-Condition | Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp. |

e. Tiêu chí nghiệm thu: Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp.

Tiêu chí nghiệm thu: Một bất thường tạo cảnh báo truy vết được; cần chốt Task tích hợp.

### FC-40 – Fault Simulation | P0 | BR-07, BR-08
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Tester bắt đầu thử nghiệm |
| Pre-Condition | Lab được cấp phép và có cleanup |
| Post-Condition | S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục. |

e. Tiêu chí nghiệm thu: S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục.

Tiêu chí nghiệm thu: S1–S4,S6,S8 có script/kịch bản và xác nhận khôi phục.

### FC-41 – Experiment Tracking | P0 | BR-07
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Bắt đầu lần thử |
| Pre-Condition | Có kịch bản đã chốt |
| Post-Condition | Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu. |

e. Tiêu chí nghiệm thu: Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu.

Tiêu chí nghiệm thu: Mỗi lần chạy có mã riêng; thiếu mốc được đánh dấu.

### FC-42 – KPI Calculation | P0 | BR-07
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Kết thúc lần thử |
| Pre-Condition | Có mốc thời gian cùng chuẩn |
| Post-Condition | Đối chiếu phép tính thủ công; phân biệt webhook với người nhận. |

e. Tiêu chí nghiệm thu: Đối chiếu phép tính thủ công; phân biệt webhook với người nhận.

Tiêu chí nghiệm thu: Đối chiếu phép tính thủ công; phân biệt webhook với người nhận.

### FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Có hai lượt thử so sánh |
| Pre-Condition | Cùng kịch bản và cửa sổ |
| Post-Condition | Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A. |

e. Tiêu chí nghiệm thu: Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A.

Tiêu chí nghiệm thu: Có số trước/sau và tỷ lệ giảm; mẫu số 0 ghi N/A.

### FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Kết thúc thử correlation |
| Pre-Condition | Có ground truth độc lập |
| Post-Condition | Có kết quả đúng/sai và precision/recall ảnh hưởng. |

e. Tiêu chí nghiệm thu: Có kết quả đúng/sai và precision/recall ảnh hưởng.

Tiêu chí nghiệm thu: Có kết quả đúng/sai và precision/recall ảnh hưởng.

### FC-45 – Experiment Report | P0 | BR-07, BR-08
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Tester yêu cầu xuất kết quả |
| Pre-Condition | Có dữ liệu thực nghiệm |
| Post-Condition | Người khác tái lập được phép đo từ bằng chứng. |

e. Tiêu chí nghiệm thu: Người khác tái lập được phép đo từ bằng chứng.

Tiêu chí nghiệm thu: Người khác tái lập được phép đo từ bằng chứng.

### FC-46 – Auto Discovery | P1 | BR-17
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator chạy discovery |
| Pre-Condition | Có allowlist và quyền |
| Post-Condition | Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công. |

e. Tiêu chí nghiệm thu: Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công.

Tiêu chí nghiệm thu: Không quét ngoài dải; phát hiện không đồng nghĩa scrape thành công.

### FC-47 – Auto Registration | P1 | BR-17
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Ứng viên được xác nhận |
| Pre-Condition | FC-46 có kết quả và quyền |
| Post-Condition | Target hợp lệ được thêm; lỗi không phá cấu hình. |

e. Tiêu chí nghiệm thu: Target hợp lệ được thêm; lỗi không phá cấu hình.

Tiêu chí nghiệm thu: Target hợp lệ được thêm; lỗi không phá cấu hình.

### FC-48 – Automated Exporter Deployment | P1 | BR-18
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Administrator yêu cầu triển khai |
| Pre-Condition | Có quyền quản trị host |
| Post-Condition | Cài exporter trên Host thử và xác minh scrape. |

e. Tiêu chí nghiệm thu: Cài exporter trên Host thử và xác minh scrape.

Tiêu chí nghiệm thu: Cài exporter trên Host thử và xác minh scrape.

### FC-49 – Cloud Monitoring Integration | P1 | BR-18
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm quyết định thử Cloud |
| Pre-Condition | Có tài khoản và ngân sách được duyệt |
| Post-Condition | Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật. |

e. Tiêu chí nghiệm thu: Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật.

Tiêu chí nghiệm thu: Có dữ liệu VM Cloud nếu triển khai; không tuyên bố DC thật.

### FC-50 – ML-Based Anomaly Detection | P1 | BR-19
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Nhóm thử ML |
| Pre-Condition | Có dữ liệu và phương pháp baseline |
| Post-Condition | Báo cáo cùng KPI FC-38. |

e. Tiêu chí nghiệm thu: Báo cáo cùng KPI FC-38.

Tiêu chí nghiệm thu: Báo cáo cùng KPI FC-38.

### FC-51 – AI Incident Assistant | P2 | BR-20
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Operator yêu cầu hỗ trợ |
| Pre-Condition | Có incident và quyền đọc |
| Post-Condition | Đề xuất được người vận hành kiểm chứng. |

e. Tiêu chí nghiệm thu: Đề xuất được người vận hành kiểm chứng.

Tiêu chí nghiệm thu: Đề xuất được người vận hành kiểm chứng.

### FC-52 – Telegram Notification | P2 | BR-20
| Thuộc tính | Đặc tả |
| --- | --- |
| Trigger | Alert đủ điều kiện gửi Telegram |
| Pre-Condition | Có bot và kênh được cấp quyền |
| Post-Condition | Thông báo thử đến đúng kênh; không lộ token. |

e. Tiêu chí nghiệm thu: Thông báo thử đến đúng kênh; không lộ token.

Tiêu chí nghiệm thu: Thông báo thử đến đúng kênh; không lộ token.
