# T35 – Thiết kế chi tiết tương quan cảnh báo (Alert Correlation)

## 1. Mục tiêu

Xây dựng cơ chế tương quan các cảnh báo để nhóm những cảnh báo có liên quan thành một Incident, hỗ trợ người vận hành:

- Xác định nguyên nhân gốc (Root Cause).
- Nhận biết các cảnh báo phát sinh do sự cố ban đầu.
- Xác định dịch vụ đã quan sát bị ảnh hưởng và dịch vụ có nguy cơ bị ảnh hưởng.
- Đánh giá độ tin cậy của kết quả tương quan.
- Hạn chế tạo nhiều Incident riêng lẻ cho cùng một sự cố.

Thiết kế sử dụng dữ liệu cảnh báo từ bảng `alerts` và quan hệ phụ thuộc giữa host, service trong `infra/topology.yml`.

**Nguyên tắc:** Tương quan thể hiện quan hệ có thể giải thích dựa trên topology và thời gian, không khẳng định quan hệ nhân quả đã được chứng minh.

## 2. Phạm vi

Thiết kế bao gồm:

- Phân loại cảnh báo.
- Xác định quan hệ giữa các cảnh báo.
- Nhóm cảnh báo thành Incident.
- Xác định nguyên nhân gốc và cảnh báo phụ thuộc.
- Xác định phạm vi ảnh hưởng.
- Đánh giá độ tin cậy.
- Tạo gợi ý liên hệ giữa các Incident.

Chưa triển khai:
- Debounce – chống chập chờn của cảnh báo.
- Xác định thời điểm gửi thông báo (cửa sổ chờ `W`, giá trị nháp 60 giây, chưa đo).

Hai nội dung này được chuyển sang T80 theo phạm vi triển khai hiện tại.

## 3. Dữ liệu đầu vào

Dữ liệu lấy từ bảng `alerts`.

| Trường | Ý nghĩa |
|---|---|
| id | ID bản ghi cảnh báo |
| fingerprint | Định danh cảnh báo |
| alertname | Tên luật cảnh báo |
| host | Host liên quan |
| service | Service hoặc exporter liên quan |
| status | firing hoặc resolved |
| starts_at | Thời điểm bắt đầu |
| t_notify | Thời điểm nhận thông báo |
| t_resolved | Thời điểm nhận thông báo đã xử lý |
| ends_at | Thời điểm kết thúc |
| last_received_at | Thời điểm nhận bản ghi gần nhất |
| labels | Các nhãn bổ sung |

### 3.1. Quy tắc thời gian

- Thời điểm bắt đầu: ưu tiên `t_notify`, nếu không có thì dùng `starts_at`.
- Thời điểm kết thúc: ưu tiên `t_resolved`, sau đó dùng `ends_at`.
- Chỉ cảnh báo có `status = resolved` và có thời điểm kết thúc mới được xem là đã kết thúc.
- Cảnh báo chưa kết thúc được xem là đang firing.

Thuật toán không đọc giờ hệ thống. Cùng dữ liệu đầu vào và cùng topology sẽ cho kết quả tương quan nhất quán.

## 4. Phân loại cảnh báo

| Loại | Điều kiện trong triển khai | Ý nghĩa |
|---|---|---|
| `service_down` | `EndpointDown` thuộc application service | Service không truy cập được |
| `exporter_down` | `ExporterDown` của node-exporter hoặc cAdvisor trên host hợp lệ | Exporter mất kết nối |
| `host_unreachable` | Node Exporter mất kết nối đồng thời với service_down hoặc cAdvisor down trên cùng host | Có thêm tín hiệu cho thấy host không thể truy cập |
| `resource_saturation` | `HostHighCpu`, `HostHighMemory`, `HostDiskAlmostFull` trên host hợp lệ | Tài nguyên host có dấu hiệu quá tải |
| `stack_health` | Cảnh báo có scope stack hoặc thuộc monitoring host | Sự cố thành phần giám sát |
| `unmapped` | Không khớp các điều kiện phân loại trên | Chưa xác định được loại cảnh báo |

Một cảnh báo Node Exporter đơn lẻ không đủ để kết luận host chết.

## 5. Quy tắc tương quan

### 5.1. R1 – Service phụ thuộc vào service khác

Nếu service C bị down, cảnh báo `service_down` của service phụ thuộc vào C có thể được giải thích bởi sự cố của C.

Ví dụ topology:

`demo-web → demo-app → demo-db`

Khi `demo-db` bị down:
- `demo-app` có thể không truy cập được cơ sở dữ liệu.
- `demo-web` có thể bị ảnh hưởng do phụ thuộc vào `demo-app`.

Hệ thống có thể nhóm các cảnh báo này thành một Incident, lấy `demo-db` làm nguyên nhân gốc nếu không có nguyên nhân khác giải thích nó.

### 5.2. R2 – Host không thể truy cập

Khi host H được xác định là `host_unreachable`, cảnh báo sau có thể được giải thích bởi sự cố host:

- Exporter trên cùng host.
- Cảnh báo tài nguyên trên cùng host.
- Service đặt trên host đó bị down.
- Service phụ thuộc vào service đặt trên host đó bị down.

Ví dụ: nếu `host-02` không thể truy cập, sự cố có thể ảnh hưởng `demo-db` và các service phụ thuộc như `demo-app`, `demo-web`.

### 5.3. R3 – Gợi ý liên hệ giữa tài nguyên và service

Nếu có cảnh báo tài nguyên trên host đồng thời với cảnh báo `service_down` của service đặt trên cùng host:

- Hệ thống tạo gợi ý liên hệ giữa hai Incident.
- Không tự động gộp hai Incident.
- Gợi ý được đánh dấu bằng quy tắc `R3`.

Mục đích là tránh kết luận quá mức khi chưa đủ bằng chứng để xác định tài nguyên quá tải là nguyên nhân trực tiếp làm service ngừng hoạt động.

## 6. Nhóm Incident và cửa sổ thời gian

Hệ thống sử dụng `QUIET = 120 giây`.

Các cảnh báo được xem xét nhóm khi đáp ứng điều kiện:
- Có cùng fingerprint hoặc có quan hệ giải thích theo R1/R2.
- Thỏa điều kiện thời gian của thuật toán.

Cửa sổ 120 giây cho phép các cảnh báo liên quan tiếp tục thuộc cùng Incident trong khoảng duy trì sau khi cảnh báo kết thúc.

Các sự kiện được xử lý theo thời điểm bắt đầu và ID cảnh báo. Những nhóm phù hợp được hợp nhất thành một nhóm Incident.

## 7. Xác định nguyên nhân gốc

Sau khi nhóm cảnh báo, hệ thống phân chia thành:

- `roots`: cảnh báo chưa được cảnh báo khác giải thích.
- `explained`: cảnh báo được giải thích bởi một cảnh báo khác theo R1 hoặc R2.

Nếu một cảnh báo có nhiều nguyên nhân có thể giải thích, thuật toán ưu tiên nguyên nhân mà bản thân nó không bị cảnh báo khác giải thích.

### 7.1. Root candidate

- Nếu chỉ có một nguyên nhân gốc phân biệt, hệ thống đặt `root_candidate`.
- Nếu có nhiều nguyên nhân gốc độc lập, `root_candidate` là `null`.
- Không tự ý chọn một nguyên nhân khi dữ liệu chưa đủ căn cứ.

## 8. Đánh giá độ tin cậy

| Điều kiện | Confidence |
|---|---|
| Một nguyên nhân gốc phân biệt và không thuộc trường hợp đặc biệt | high |
| Có nhiều nguyên nhân gốc phân biệt | low |
| Nguyên nhân gốc thuộc loại exporter_down | low |
| Nguyên nhân gốc thuộc loại unmapped | low |

Độ tin cậy phản ánh mức độ rõ ràng của quan hệ tương quan theo các quy tắc hiện có, không phải xác suất thống kê.

## 9. Xác định phạm vi ảnh hưởng

### 9.1. Affected observed

`affected_observed` là các service đã có cảnh báo `service_down` và được giải thích trong Incident.

### 9.2. Affected potential

`affected_potential` là các service có khả năng bị ảnh hưởng theo topology nhưng chưa được quan sát có cảnh báo tương ứng.

Cách xác định:
- Service gốc bị down: xét các service phụ thuộc vào nó.
- Host không thể truy cập: xét application service trên host đó và các service phụ thuộc.
- Host có cảnh báo tài nguyên: xét application service được triển khai trên host.

Các service đã được quan sát hoặc đã là nguyên nhân gốc sẽ không bị lặp trong danh sách tiềm năng.

## 10. Cấu trúc Incident đầu ra

| Trường | Ý nghĩa |
|---|---|
| `incident_id` | ID Incident, lấy ID cảnh báo nhỏ nhất trong nhóm |
| `state` | open hoặc resolved |
| `confidence` | high hoặc low |
| `opened_at` | Thời điểm mở sớm nhất |
| `updated_at` | Thời điểm cập nhật gần nhất |
| `resolved_at` | Thời điểm kết thúc nếu Incident đã resolved |
| `alert_ids` | Danh sách ID cảnh báo |
| `root_candidate` | Nguyên nhân gốc được chọn nếu đủ căn cứ |
| `roots` | Danh sách nguyên nhân gốc |
| `explained` | Danh sách cảnh báo được giải thích |
| `affected_observed` | Service đã quan sát bị ảnh hưởng |
| `affected_potential` | Service có khả năng bị ảnh hưởng |
| `hints` | Gợi ý liên hệ theo R3 |

Incident được sắp xếp theo thời điểm mở mới nhất trước.

## 11. Thiết kế kiểm thử

Kiểm thử triển khai tại `backend/tests/test_correlation.py`.

| Nhóm kiểm thử | Nội dung |
|---|---|
| S3 – dữ liệu thực | Kiểm tra cảnh báo demo-app và demo-web được nhóm thành một Incident |
| S6 – mô phỏng | Mô phỏng demo-db down qua webhook, kiểm tra R1 |
| S9 – mô phỏng | Mô phỏng host-02 mất kết nối, kiểm tra R2 và host_unreachable |
| Exporter đơn lẻ | Node Exporter down đơn lẻ không được kết luận là host chết |
| R3 | Hai Incident độc lập có gợi ý liên hệ nhưng không bị gộp |
| Nhiều nguyên nhân | Không chọn root_candidate tùy tiện |
| Firing lại | Kiểm tra fingerprint và cửa sổ duy trì 120 giây |
| Topology lỗi | Kiểm tra xử lý lỗi topology |
| Không có cảnh báo | Trả về danh sách Incident rỗng |

**Kết quả kiểm thử đã chạy:**
- `test_correlation.py`: 14 passed.
- Toàn bộ `backend/tests/`: 29 passed.
- Có một `DeprecationWarning` từ OpenTelemetry, không ảnh hưởng kết quả.

Lưu ý: S3 sử dụng dữ liệu thực đã ghi nhận. S6 và S9 là tình huống mô phỏng, được gửi qua webhook; chưa phải kết quả chạy trực tiếp các kịch bản đó trên lab.

## 12. Vị trí triển khai trong repository

| Thành phần | Đường dẫn |
|---|---|
| Thuật toán tương quan | `backend/app/correlation/engine.py` |
| Topology | `infra/topology.yml` |
| Kiểm thử | `backend/tests/test_correlation.py` |
| API danh sách Incident | `GET /incidents` |
| API chi tiết Incident | `GET /incidents/{incident_id}` |
| Thiết kế tổng thể | `docs/design.md` |

## 13. Giới hạn và hướng phát triển

- Tương quan dựa trên topology và thời gian, không chứng minh quan hệ nhân quả.
- Kết quả phụ thuộc vào độ chính xác của nhãn host, service và topology.
- Một exporter mất kết nối đơn lẻ không đủ để kết luận host chết.
- Debounce và thời điểm gửi thông báo chưa được triển khai, chuyển sang T80.
- Có thể mở rộng bằng cách bổ sung dữ liệu kiểm thử thực tế và đánh giá độ chính xác của kết quả tương quan.

## 14. So sánh với `inhibit` + `group_by` của Alertmanager

Mục này phục vụ RQ2 trong [T38](./T38-research-questions.md). Đường cơ sở `inhibit` làm ở T78, số đo làm ở T80; bảng dưới là so sánh thiết kế, **chưa phải kết quả đo**.

| Tiêu chí | `inhibit` + `group_by` | Bộ tương quan |
|---|---|---|
| Nguồn quan hệ | Viết tay từng cặp matcher trong `alertmanager.yml` | Một file topology, suy ra bằng R1 và R2 |
| Phụ thuộc xuyên host | Không dùng được `equal: [host]`, phải viết cặp riêng | R1 theo đồ thị phụ thuộc |
| Quan hệ bắc cầu web → app → db | Liệt kê từng cặp | Tự tính |
| Nguyên nhân gốc đến sau triệu chứng | Dự kiến không thu hồi được thông báo đã gửi, cần kiểm ở T78/T80 | Tính lại nguyên nhân gốc khi có cảnh báo mới |
| Cảnh báo bị ẩn | Backend không nhận được nên không đếm được | Giữ lại trong `explained` |
| Nguyên nhân gốc, phạm vi ảnh hưởng | Không có | Có |
| Chi phí | Có sẵn, không viết code | Thêm code; topology sai thì kết quả sai |

Kỳ vọng: với S6, `inhibit` viết kỹ có thể giảm số cảnh báo gần bằng bộ tương quan. Khác biệt dự kiến nằm ở S9 và ở thông tin nguyên nhân gốc, phạm vi ảnh hưởng.
