# So sánh giám sát Cloud/DC với server thường

## 1. Bảng so sánh giám sát Cloud/DC với server thường

| Tiêu chí | Server thường | Cloud | Data Center (DC) | Ví dụ minh họa bằng lab |
|---|---|---|---|---|
| Đối tượng | Giám sát một máy chủ vật lý hoặc máy ảo cụ thể; thường tập trung vào CPU, RAM, ổ đĩa, mạng và các dịch vụ đang chạy. | Giám sát máy ảo, container, dịch vụ Cloud và các tài nguyên được cấp phát. Có thể theo dõi cả tài nguyên ở cấp máy và cấp dịch vụ. | Giám sát nhiều lớp: máy chủ, thiết bị mạng, lưu trữ, nguồn điện, làm mát và các thành phần hạ tầng trong trung tâm dữ liệu. | Lab gồm 2 VM và 12 target. Node Exporter cùng các thành phần giám sát thu thập metric từ những máy chủ/dịch vụ được cấu hình; cùng bộ công cụ có thể triển khai trên VM Cloud. |
| Topology | Mô hình thường đơn giản: máy chủ kết nối mạng và cung cấp một hoặc một số dịch vụ. Quan hệ giữa các thành phần tương đối dễ xác định. | Topology có thể gồm region, zone, mạng ảo, máy ảo, container, load balancer và dịch vụ Cloud. Quan hệ phụ thuộc nhiều lớp hơn. | Topology thể hiện theo khu vực, phòng máy, rack, máy chủ, switch, thiết bị lưu trữ và kết nối giữa chúng. | Luồng dịch vụ trong lab: `demo-web → demo-app (host-01) → demo-db (host-02)`. Có thể phân loại topology theo các nhãn logic: `zone`, `rack`, `host`, `service`, `tier`. |
| Hạ tầng động | Cấu hình máy chủ thường ổn định; thay đổi tài nguyên hoặc thêm máy thường cần thao tác quản trị trực tiếp. | Tài nguyên có thể tạo, xóa, thay đổi cấu hình hoặc mở rộng nhanh bằng giao diện/API. Đối tượng giám sát thay đổi thường xuyên. | Thiết bị vật lý thay đổi ít hơn, nhưng máy ảo và dịch vụ triển khai bên trên vẫn có thể được tạo hoặc di chuyển. | Sau lệnh `docker compose up -d --force-recreate demo-app`, ID container thay đổi (ID cũ `a986f088…`, ID mới `dd292e53…`). Trên Prometheus, các nhãn `host="host-01"`, `rack="rack-02"`, `service="demo-app"`, `tier="application"`, `zone="zone-a"` vẫn được giữ. |
| Multi-tenant | Thường phục vụ một tổ chức hoặc một nhóm sử dụng. Việc chia sẻ máy chủ giữa nhiều đơn vị phụ thuộc cách triển khai. | Một hạ tầng Cloud có thể phục vụ nhiều khách hàng/tenant. Cần phân tách quyền truy cập, dữ liệu và phạm vi giám sát. | DC có thể đặt hệ thống của nhiều khách hàng hoặc nhiều đơn vị; cần phân vùng quản trị và kiểm soát truy cập. | Lab hiện tập trung kiểm thử chức năng giám sát các target của nhóm, chưa triển khai phân quyền multi-tenant. Khi triển khai thực tế, có thể tách dashboard/tài khoản và quyền xem metric cho từng nhóm. |
| Tầng vật lý | Người quản trị thường trực tiếp quản lý phần cứng máy chủ như CPU, RAM, ổ đĩa, NIC và nguồn. | Khách hàng Cloud thường quản lý hệ điều hành và tài nguyên ảo; phần cứng vật lý bên dưới do nhà cung cấp Cloud quản lý. | Cần quan tâm cả phần cứng và môi trường phòng máy: rack, nguồn điện, UPS, điều hòa, nhiệt độ, độ ẩm và thiết bị mạng. | Node Exporter cung cấp metric của hệ điều hành và tài nguyên máy chủ, không đo trực tiếp UPS, nhiệt độ phòng hay trạng thái điều hòa. Những chỉ số DC cần cảm biến hoặc SNMP/API từ thiết bị chuyên dụng. |
| Thu thập | Có thể cài agent/exporter trên máy chủ hoặc dùng giao thức quản trị để lấy metric. | Có thể kết hợp agent trong VM/container với API và dịch vụ giám sát do nhà cung cấp Cloud cung cấp. | Kết hợp exporter/agent trên máy chủ, SNMP hoặc API của switch, storage, UPS và hệ thống quản lý DC. | Node Exporter xuất metric tại cổng 9100; Prometheus định kỳ scrape endpoint này; Grafana truy vấn Prometheus để tạo biểu đồ CPU, RAM, disk và network. |
| Độ trễ metric | Phụ thuộc chu kỳ thu thập, xử lý và hiển thị. Nếu scrape mỗi 15 giây thì dữ liệu thường được cập nhật theo chu kỳ đó, không phải thời gian thực tuyệt đối. | Ngoài chu kỳ thu thập còn có thể có độ trễ từ API, quá trình tổng hợp và công bố metric của nhà cung cấp. | Phụ thuộc giao thức, chu kỳ polling, số lượng thiết bị và hệ thống trung gian xử lý dữ liệu. | Prometheus được cấu hình `scrape_interval = 15s` và rule cảnh báo có `for: 30s`. Trong lần chạy thử S3 do Ngọc thực hiện, thời gian ghi nhận là 55 giây. Đây là kết quả của một lần chạy thử, không phải độ trễ cố định cho mọi tình huống. |
| Ảnh hưởng | Sự cố máy chủ có thể làm gián đoạn các dịch vụ chạy trên máy đó. Phạm vi ảnh hưởng tùy số dịch vụ và mức độ dự phòng. | Sự cố có thể ảnh hưởng một VM, một dịch vụ hoặc nhiều thành phần phụ thuộc; mức ảnh hưởng phụ thuộc kiến trúc và cơ chế dự phòng. | Sự cố nguồn, mạng, làm mát hoặc lưu trữ có thể ảnh hưởng đồng thời nhiều máy chủ và dịch vụ trong DC. | Khi dừng container `n47-demo-db` trên host-02, hai endpoint `/health` của demo-app (`localhost:8000`) và demo-web (`localhost:8081`) đều trả HTTP 503 với trạng thái `degraded`, `db=down`. Kết quả cho thấy sự cố database ảnh hưởng đến cả hai dịch vụ phụ thuộc. |
| Discovery | Địa chỉ máy chủ/target thường được cấu hình thủ công; khi thêm máy mới cần cập nhật cấu hình hoặc danh sách giám sát. | Có thể dùng service discovery/API để tự phát hiện VM, container và dịch vụ mới; phù hợp với môi trường thay đổi liên tục. | Có thể quản lý danh sách thiết bị bằng cấu hình tập trung, hệ thống quản lý hạ tầng hoặc cơ chế discovery qua mạng/SNMP. | Lab cấu hình thủ công địa chỉ IP và cổng 9100 của Node Exporter trong `prometheus.yml`. Chưa triển khai service discovery tự động; nếu thêm máy mới phải cập nhật target. |

## 2. Lab minh họa: Prometheus và các thành phần giám sát

Lab của nhóm triển khai trên 2 máy ảo (VM), với tổng cộng 12 target được cấu hình giám sát. Trên `host-01` triển khai các thành phần giám sát cùng `demo-web` và `demo-app`; `demo-db` chạy trên `host-02`.

Luồng nghiệp vụ đi từ `demo-web` đến `demo-app` trên `host-01`, sau đó `demo-app` kết nối `demo-db` trên `host-02`. Prometheus thu thập metric từ các target; Grafana hiển thị dữ liệu giám sát.

### 2.1. Vai trò các thành phần

- **Node Exporter:** Cung cấp metric hệ điều hành của máy chủ tại cổng TCP 9100. Trong lab, cần kiểm tra cổng 9100 đã được sử dụng hay chưa để tránh triển khai trùng exporter.
- **Prometheus:** Định kỳ scrape metric từ các target đã cấu hình, lưu trữ và cho phép truy vấn dữ liệu; giao diện mặc định ở cổng 9090.
- **Grafana:** Kết nối Prometheus làm nguồn dữ liệu để hiển thị dashboard; giao diện mặc định ở cổng 3000.
- **cAdvisor:** Thu thập thông tin sử dụng tài nguyên của container.
- **Blackbox Exporter:** Kiểm tra khả năng truy cập của các endpoint/dịch vụ thông qua các phép kiểm tra như HTTP.
- **Alertmanager:** Tiếp nhận và xử lý thông báo cảnh báo từ Prometheus.

### 2.2. Tài liệu triển khai lab

Tham khảo hướng dẫn triển khai và cấu hình tại README của repository Infrastructure-Observability:

https://github.com/Tin180105/Infrastructure-Observability#readme

### 2.3. Metric có thể quan sát

| Nhóm metric | Ví dụ truy vấn PromQL | Ý nghĩa |
|---|---|---|
| CPU | `100 * (1 - avg by (instance, host) (rate(node_cpu_seconds_total{job="node",mode="idle"}[5m])))` | Phần trăm CPU đang sử dụng, được tính từ tỷ lệ thời gian CPU không ở trạng thái idle; có thể nhóm theo instance và host. |
| RAM | `node_memory_MemAvailable_bytes` | Lượng RAM còn khả dụng; có thể kết hợp `node_memory_MemTotal_bytes` để tính phần trăm sử dụng. |
| Disk | `node_filesystem_avail_bytes` | Dung lượng còn trống của từng filesystem; cần loại bỏ filesystem ảo nếu muốn dashboard gọn. |
| Network | `rate(node_network_receive_bytes_total[5m])` | Tốc độ dữ liệu nhận qua giao diện mạng; có thể xem thêm chiều gửi bằng `node_network_transmit_bytes_total`. |
| Uptime | `time() - node_boot_time_seconds` | Thời gian máy đã hoạt động kể từ lần khởi động gần nhất. |

### 2.4. Kịch bản kiểm thử minh họa từ kết quả chạy lab

#### Kịch bản 1 – Kiểm tra trạng thái phụ thuộc cơ sở dữ liệu

Nhóm dừng container `n47-demo-db` trên host-02, sau đó gọi hai endpoint:

```bash
docker stop n47-demo-db

curl -i http://localhost:8000/health
curl -i http://localhost:8081/health
```

Cả hai endpoint đều trả HTTP 503 với nội dung:

```json
{
  "status": "degraded",
  "db": "down"
}
```

Kết quả cho thấy khi database ngừng hoạt động, trạng thái health của cả demo-app và demo-web đều bị ảnh hưởng. Sau kiểm thử, cần khởi động lại container database.

#### Kịch bản 2 – Kiểm tra cảnh báo khi demo-app dừng

Nhóm thực hiện:

```bash
docker compose stop demo-app
```

Sau đó truy vấn Prometheus để theo dõi cảnh báo `EndpointDown` với `service="demo-app"` chuyển sang trạng thái `firing`.

Ảnh chụp kết quả ghi nhận thời gian 38 giây từ lúc dừng đến khi hoàn tất bước kiểm tra. Sau đó nhóm chạy lệnh để khôi phục dịch vụ:

```bash
docker compose start demo-app
```

Đây là thời gian của lần chạy thử được ghi nhận, không phải độ trễ cố định trong mọi điều kiện.

#### Kịch bản 3 – Kiểm tra hạ tầng động khi tạo lại container

Nhóm ghi nhận ID của container `n47-demo-app` bằng `docker inspect`, thực hiện:

```bash
docker compose up -d --force-recreate demo-app
```

Sau đó kiểm tra ID lần nữa.

Kết quả cho thấy ID container thay đổi (ID cũ bắt đầu bằng `a986f088…`, ID mới bắt đầu bằng `dd292e53…`), trong khi dữ liệu Prometheus vẫn thể hiện các nhãn phân loại ổn định như:

- `host="host-01"`
- `rack="rack-02"`
- `service="demo-app"`
- `tier="application"`
- `zone="zone-a"`

Điều này minh họa việc định danh container có thể thay đổi nhưng nhãn dịch vụ phục vụ giám sát vẫn được duy trì.

### 2.5. Kết quả kiểm thử và giới hạn của lab

- Prometheus thu thập metric từ các target đã cấu hình trên 2 VM; Grafana hiển thị dữ liệu phục vụ theo dõi.
- Khi dừng `n47-demo-db`, hai endpoint `/health` của demo-app và demo-web cùng trả HTTP 503 với trạng thái `degraded`, `db=down`.
- Khi dừng demo-app, cảnh báo `EndpointDown` với `service="demo-app"` chuyển sang `firing` sau 38 giây trong lần kiểm thử được ghi nhận; khi tạo lại container, ID thay đổi nhưng nhãn host/rack/service/tier/zone vẫn được giữ.
- Với cấu hình hiện tại, hệ thống có thể thu thập metric từ các target được khai báo trên 2 VM. Lab chưa kết nối API Cloud nên chưa giám sát được toàn bộ dịch vụ Cloud.
- Lab không có thiết bị DC thật nên không đo được nhiệt độ phòng, UPS, nguồn điện, switch hoặc hệ thống làm mát. Muốn giám sát các thành phần này cần cảm biến, SNMP hoặc API phù hợp.
- Lab có 2 VM và 12 target, phù hợp để minh họa giám sát nhiều máy chủ và dịch vụ trong cùng hệ thống. Tuy nhiên, lab chưa triển khai phân quyền multi-tenant hoặc service discovery tự động; các nội dung này được trình bày ở mức so sánh kiến trúc.

## 3. Nhận xét

Qua bảng so sánh có thể thấy giám sát server thường tập trung vào trạng thái và tài nguyên của từng máy chủ; giám sát Cloud cần theo dõi thêm tài nguyên ảo, dịch vụ và khả năng thay đổi linh hoạt; trong khi giám sát DC có phạm vi rộng hơn, bao gồm cả thiết bị CNTT và hạ tầng vật lý.

Các kịch bản kiểm thử trong lab cho thấy quan hệ phụ thuộc giữa web–app–database, khả năng phát hiện dịch vụ dừng, sự thay đổi ID khi tạo lại container và ảnh hưởng của chu kỳ scrape/for đến thời điểm cảnh báo.

## 4. Tài liệu tham khảo

1. Prometheus Documentation: https://prometheus.io/docs/
2. Prometheus Node Exporter: https://github.com/prometheus/node_exporter
3. Grafana Documentation: https://grafana.com/docs/grafana/latest/
4. Microsoft Azure Monitor overview: https://learn.microsoft.com/en-us/azure/azure-monitor/fundamentals/monitor-azure-monitor
5. Google Cloud Monitoring overview: https://docs.cloud.google.com/monitoring/docs/monitoring-overview
6. Schneider Electric – Data Center Infrastructure Management (DCIM): https://www.se.com/vn/en/work/software/data-center-infrastructure-management-dcim/
7. cAdvisor: https://github.com/google/cadvisor
8. Blackbox Exporter: https://github.com/prometheus/blackbox_exporter
9. Alertmanager: https://prometheus.io/docs/alerting/latest/alertmanager/
