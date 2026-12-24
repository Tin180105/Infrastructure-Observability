# Đặc tả dữ liệu và ánh xạ (SRS Mục 2.2 & Mục 3)

Các luồng, trường dữ liệu và quy tắc BRL trong mục 3 là đặc tả kỹ thuật đề xuất để triển khai BRD v1.0; không phải kết quả kiểm thử hoặc phê duyệt của Mentor. Các tham số thời gian, ngưỡng và giới hạn được chốt trước thực nghiệm. Các trường cấu hình do Administrator quản lý; metric, sự kiện và kết quả do hệ thống sinh, chỉ đọc đối với Operator/Viewer.

## FC-01 – Host Registration | P0 | BR-01, BR-08

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| host_id | string | ID duy nhất |
| endpoint | URL | Địa chỉ /metrics |
| labels | map | Nhãn topology |

## FC-02 – Multi-Host Monitoring | P0 | BR-01

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| host_id | string | ID host |
| instance | string | Target scrape |
| up | bool | Kết quả scrape |

## FC-03 – CPU Monitoring | P0 | BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_cpu_seconds_total | counter | Giây CPU theo mode |
| window | duration | Cửa sổ rate |
| cpu_usage | gauge | Phần trăm CPU |

## FC-04 – RAM Monitoring | P0 | BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_memory_MemTotal_bytes | gauge | Tổng RAM |
| node_memory_MemAvailable_bytes | gauge | RAM khả dụng |
| ram_usage | gauge | Phần trăm RAM |

## FC-05 – Disk Monitoring | P0 | BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_filesystem_size_bytes | gauge | Dung lượng mount |
| node_filesystem_avail_bytes | gauge | Dung lượng khả dụng |
| mountpoint | string | Điểm mount |

## FC-06 – Network Monitoring | P0 | BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_network_receive_bytes_total | counter | Byte nhận |
| node_network_transmit_bytes_total | counter | Byte gửi |
| device | string | Interface |

## FC-07 – Uptime Monitoring | P0 | BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_boot_time_seconds | gauge | Thời điểm boot |
| timestamp | datetime | Thời điểm mẫu |
| uptime | gauge | Số giây hoạt động |

## FC-08 – Host Availability | P0 | BR-01, BR-03

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| up | gauge | Trạng thái scrape |
| probe_success | gauge | Kết quả probe |
| host_id | string | Host |

## FC-09 – Container Monitoring | P0 | BR-01

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| container_cpu_usage_seconds_total | counter | CPU container |
| container_memory_working_set_bytes | gauge | RAM container |
| container_id | string | ID container |

## FC-10 – Service Monitoring | P0 | BR-03

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| probe_success | gauge | Thành công probe |
| probe_duration_seconds | gauge | Thời gian probe |
| target | URL | Endpoint |

## FC-11 – Data Freshness | P0 | BR-02, BR-09

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| last_sample_at | datetime | Mốc mẫu cuối |
| freshness_limit | duration | Ngưỡng tuổi mẫu |
| state | enum | Fresh/Stale/No data |

## FC-12 – Host Grouping | P0 | BR-15, BR-16

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| env | string | Môi trường |
| zone | string | Vùng |
| rack | string | Rack |
| host | string | Host |
| service | string | Dịch vụ |
| tier | string | Tầng |

## FC-13 – Host Dashboard | P0 | BR-01, BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| host_id | string | Bộ lọc host |
| time_range | range | Khoảng xem |
| resource_panels | panel | CPU RAM Disk Network Uptime |

## FC-14 – Service Dashboard | P0 | BR-03

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| service | string | Bộ lọc service |
| probe_success | gauge | Trạng thái |
| latency | gauge | Giây phản hồi |
| container_usage | panel | Tài nguyên |

## FC-15 – Self-Monitoring Dashboard | P0 | BR-09

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| component | string | Thành phần stack |
| up | gauge | Scrape |
| health | gauge | Probe |

## FC-16 – Historical Metrics | P0 | BR-02

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| from | datetime | Bắt đầu |
| to | datetime | Kết thúc |
| step | duration | Bước truy vấn |

## FC-17 – Incident Visualization | P0 | BR-06, BR-12

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| alert_ids | list | Cảnh báo gốc |
| root_candidate | string | Nguyên nhân nghi ngờ |
| impact | list | Phạm vi |

## FC-18 – Topology Visualization | P1 | BR-15

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| nodes | list | Nút |
| edges | list | Cạnh có hướng |
| selected_node | string | Nút chọn |

## FC-19 – Alert Rules | P0 | BR-04

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| expression | string | PromQL |
| threshold | number | Ngưỡng |
| for | duration | Thời gian xác nhận |
| rule_id | string | Mã rule |

## FC-20 – Alert Severity | P0 | BR-04

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| rule_id | string | Mã luật |
| severity | enum | Warning/Critical |
| labels | map | Nhãn |

## FC-21 – Alert Notification | P0 | BR-04

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| receiver | string | Điểm nhận |
| payload | object | Dữ liệu alert |
| t_notify | datetime | Mốc nhận webhook |

## FC-22 – Alert History | P0 | BR-05

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| fingerprint | string | Định danh alert |
| status | enum | Firing/Resolved |
| startsAt | datetime | Bắt đầu |
| endsAt | datetime | Kết thúc |

## FC-23 – Recovery Detection | P0 | BR-05

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| status | enum | Trạng thái |
| t_restore | datetime | Mốc phục hồi thực tế |
| t_resolved | datetime | Mốc resolved |

## FC-24 – Alert Grouping | P0 | BR-13

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| group_by | list | Nhãn nhóm |
| group_wait | duration | Thời gian chờ |
| group_interval | duration | Khoảng gửi nhóm |

## FC-25 – Alert Deduplication | P0 | BR-13

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| fingerprint | string | Định danh |
| repeat_interval | duration | Khoảng lặp |
| receiver | string | Điểm nhận |

## FC-26 – Alert Inhibition | P0 | BR-13

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| source_matchers | list | Điều kiện nguồn |
| target_matchers | list | Điều kiện đích |
| equal | list | Nhãn phải bằng nhau |

## FC-27 – Alert Stability | P0 | BR-13

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| for | duration | Thời gian duy trì |
| expression | string | Điều kiện |
| recovery_policy | string | Chính sách phục hồi |

## FC-28 – Self-Monitoring | P0 | BR-09

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| component | string | Thành phần |
| up | gauge | Scrape |
| health_probe | gauge | Probe |
| notification_test | object | Kiểm tra đường gửi |

## FC-29 – Independent Watchdog | P0 | BR-10

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| health_url | URL | Endpoint IMS |
| timeout | duration | Giới hạn chờ |
| receiver | string | Kênh độc lập |
| failure_count | integer | Số lần lỗi |

## FC-30 – Dependency Management | P0 | BR-15, BR-16

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| node_id | string | ID nút |
| type | enum | Host/VM/Container/Service |
| depends_on | list | Phụ thuộc |
| hosted_on | string | Vị trí |

## FC-31 – Alert Correlation | P0 | BR-11

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| alert_id | string | ID alert |
| labels | map | Nhãn |
| timestamp | datetime | Mốc alert |
| correlation_window | duration | Cửa sổ |
| graph | object | Đồ thị |

## FC-32 – Incident Grouping | P0 | BR-11

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| alert_ids | list | Thành viên |
| state | enum | Open/Resolved |
| updated_at | datetime | Mốc cập nhật |

## FC-33 – Root Cause Analysis | P0 | BR-12

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| graph | object | Đồ thị |
| probe_evidence | list | Bằng chứng |
| root_candidate | string | Ứng viên |

## FC-34 – Impact Analysis | P0 | BR-12

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| root_candidate | string | Ứng viên |
| reverse_edges | list | Cạnh ngược |
| observed_status | map | Trạng thái quan sát |
| impact | list | Kết quả |

## FC-35 – Historical Baseline | P0 | BR-14

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| series | list | Chuỗi lịch sử |
| training_window | range | Khoảng huấn luyện |
| baseline | object | Tham số |
| version | string | Phiên bản |

## FC-36 – Anomaly Detection | P0 | BR-14

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| metric_value | number | Mẫu mới |
| baseline | object | Đường cơ sở |
| score | number | Điểm lệch |
| score_threshold | number | Ngưỡng |

## FC-37 – Predictive Monitoring | P1 | BR-14

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| historical_series | list | Chuỗi lịch sử |
| horizon | duration | Chân trời |
| forecast | number | Dự báo |
| error | number | Sai số |

## FC-38 – Algorithm Comparison | P0 | BR-14

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| method | string | Phương pháp |
| dataset | string | Bộ dữ liệu |
| split | range | Phân chia |
| ground_truth | list | Nhãn thật |

## FC-39 – Anomaly Alert Integration | P0 | BR-14, BR-04

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| anomaly_id | string | Mã bất thường |
| score | number | Điểm |
| metric | string | Metric |
| evidence | object | Bằng chứng |

## FC-40 – Fault Simulation | P0 | BR-07, BR-08

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| scenario_id | string | Mã kịch bản |
| target | string | Đối tượng |
| timeout | duration | Giới hạn |
| cleanup | string | Khôi phục |

## FC-41 – Experiment Tracking | P0 | BR-07

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| run_id | string | Mã lần thử |
| scenario_id | string | Kịch bản |
| config_version | string | Phiên bản |
| timestamps | map | Mốc thời gian |
| ground_truth | object | Nhãn thật |

## FC-42 – KPI Calculation | P0 | BR-07

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| t_inject | datetime | Tiêm lỗi |
| t_firing | datetime | Firing |
| t_notify | datetime | Nhận thông báo |
| t_restore | datetime | Khôi phục |
| t_resolved | datetime | Resolved |

## FC-43 – Alert Reduction Evaluation | P0 | BR-13, BR-07

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| baseline_count | integer | Số thông báo gốc |
| proposed_count | integer | Số sau xử lý |
| missed_incidents | integer | Sự cố bỏ sót |

## FC-44 – Correlation Evaluation | P0 | BR-11, BR-12, BR-07

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| predicted_incidents | list | Nhóm dự đoán |
| ground_truth | list | Nhãn thật |
| predicted_impact | list | Ảnh hưởng dự đoán |

## FC-45 – Experiment Report | P0 | BR-07, BR-08

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| run_ids | list | Lần thử |
| kpi | object | Chỉ số |
| versions | map | Phiên bản |
| report | document | Báo cáo |

## FC-46 – Auto Discovery | P1 | BR-17

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| cidr | string | Dải được phép |
| endpoint | URL | Endpoint |
| scan_rate | number | Giới hạn tốc độ |

## FC-47 – Auto Registration | P1 | BR-17

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| candidate | object | Ứng viên |
| host_id | string | ID |
| labels | map | Nhãn |

## FC-48 – Automated Exporter Deployment | P1 | BR-18

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| inventory | list | Host |
| credential_ref | secret_ref | Tham chiếu bí mật |
| exporter_version | string | Phiên bản |

## FC-49 – Cloud Monitoring Integration | P1 | BR-18

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| cloud_vm | string | VM |
| budget | number | Giới hạn phí |
| access | config | Quyền truy cập |
| metrics | list | Metric |

## FC-50 – ML-Based Anomaly Detection | P1 | BR-19

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| features | list | Đặc trưng |
| model_version | string | Phiên bản |
| train_test | range | Phân chia |
| score | number | Điểm |

## FC-51 – AI Incident Assistant | P2 | BR-20

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| incident_id | string | Mã sự cố |
| evidence | list | Bằng chứng |
| summary | text | Tóm tắt |
| recommendation | text | Gợi ý |

## FC-52 – Telegram Notification | P2 | BR-20

| Tên dữ liệu | Kiểu / Control | Mô tả và mapping |
| --- | --- | --- |
| bot_token | secret | Bí mật bot |
| chat_id | string | Kênh nhận |
| alert | object | Cảnh báo |
| send_status | enum | Kết quả gửi |

## Bảng webhook_events – Lịch sử tiếp nhận webhook

Mỗi lần Alertmanager gửi webhook được lưu thành một bản ghi. `id` là khóa chính.

| Cột | Kiểu dữ liệu SQLite | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | Mã sự kiện webhook |
| received_at | TEXT | NOT NULL | Thời điểm nhận webhook, UTC ISO 8601 |
| status | TEXT | NOT NULL | Trạng thái chung của nhóm cảnh báo: firing hoặc resolved |
| receiver | TEXT | NULL | Tên receiver của Alertmanager |
| group_key | TEXT | NULL | Khóa nhóm cảnh báo |
| alert_count | INTEGER | NOT NULL | Số lượng cảnh báo trong payload |
| payload | TEXT | NOT NULL | Nội dung JSON gốc nhận từ Alertmanager |

## Bảng webhook_alerts – Chi tiết cảnh báo trong webhook

Mỗi cảnh báo trong một webhook được lưu thành một bản ghi. `event_id` liên kết cảnh báo với sự kiện webhook tương ứng.

| Cột | Kiểu dữ liệu SQLite | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | Mã bản ghi cảnh báo |
| event_id | INTEGER | NOT NULL, FOREIGN KEY | Tham chiếu `webhook_events.id`, xóa sự kiện thì xóa các cảnh báo liên quan |
| received_at | TEXT | NOT NULL | Thời điểm nhận webhook, sao chép từ `webhook_events` |
| fingerprint | TEXT | NOT NULL | Định danh duy nhất của cảnh báo |
| alertname | TEXT | NULL | Tên cảnh báo |
| status | TEXT | NOT NULL | Trạng thái riêng của cảnh báo: firing hoặc resolved |
| starts_at | TEXT | NOT NULL | Thời điểm bắt đầu cảnh báo theo Alertmanager |
| ends_at | TEXT | NULL | Thời điểm kết thúc cảnh báo |
| labels | TEXT | NOT NULL | Các nhãn cảnh báo được lưu dưới dạng JSON |

**Chỉ mục:** `ix_webhook_alerts_episode` trên các cột `(fingerprint, starts_at, status, received_at)` để hỗ trợ truy vấn và đối chiếu các lần xuất hiện của cảnh báo.

## Bảng alerts – Các đợt cảnh báo (T55)

Mỗi đợt cảnh báo, xác định bằng cặp `(fingerprint, starts_at)`, là một bản ghi. Bảng được dựng từ `webhook_alerts` mỗi khi nhận webhook và dựng lại khi backend khởi động. Đây là đầu vào của `GET /alerts` và bộ tương quan `GET /incidents`.

| Cột | Kiểu dữ liệu SQLite | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | Mã đợt cảnh báo |
| fingerprint | TEXT | NOT NULL | Định danh cảnh báo của Alertmanager |
| starts_at | TEXT | NOT NULL | Thời điểm bắt đầu theo Alertmanager, dùng làm `t_firing` |
| alertname | TEXT | NULL | Tên luật cảnh báo |
| severity | TEXT | NULL | Mức độ, lấy từ nhãn `severity` |
| status | TEXT | NOT NULL, CHECK firing/resolved | Trạng thái mới nhất của đợt |
| env, zone, rack, host, service, tier | TEXT | NULL | Sáu nhãn topology (sáu cột riêng); thiếu nhãn thì NULL |
| instance | TEXT | NULL | Nhãn `instance` của target |
| ends_at | TEXT | NULL | Thời điểm kết thúc; NULL khi còn firing |
| t_notify | TEXT | NULL | Lần đầu backend nhận bản firing |
| t_resolved | TEXT | NULL | Lần đầu backend nhận bản resolved sau bản firing cuối |
| last_received_at | TEXT | NOT NULL | Lần gần nhất nhận webhook của đợt |
| labels | TEXT | NOT NULL | Toàn bộ nhãn, dạng JSON |

**Ràng buộc:** `UNIQUE (fingerprint, starts_at)`.

**Chỉ mục:** `ix_alerts_status` trên `(status, starts_at)`.

**Lưu ý:** Incident được tính mỗi lần gọi API từ bảng `alerts` và `infra/topology.yml`, chưa có bảng `incidents` trong SQLite.
