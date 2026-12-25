# T36 – Đặc tả kịch bản kiểm thử (S1, S3, S4, S5, S7)

> Cập nhật 25/12/2026: đặc tả viết ở tuần 6. Backend nay đã nhận webhook (T45) và gom sự cố bản 1 (T56), nên các câu "cần backend ở tuần 7" và "khi Backend hoàn thiện" bên dưới là trạng thái cũ. Riêng chống chập chờn (`flap_count`, trạng thái `flapping` ở S7) vẫn chưa làm (T80).

## 1. S1 – CPU tăng cao

### 1. Mục tiêu
* Kiểm tra khả năng phát hiện tình trạng CPU sử dụng cao trên máy chủ thông qua Prometheus và Node Exporter.
* Đánh giá thời gian phát hiện cảnh báo `HostHighCpu` khi CPU vượt ngưỡng quy định.

### 2. Gây lỗi (Fault Injection)
Lệnh gây lỗi (thực hiện trên `VM1`):

    stress-ng --cpu $(nproc) --cpu-load 90 --timeout 240s

* Sử dụng công cụ `stress-ng` trên Ubuntu VM để tạo tải CPU.
* Thiết lập mức tải mục tiêu 90%, nhằm đưa CPU sử dụng vượt ngưỡng cảnh báo 80%.
* Duy trì tải trong 240 giây để bảo đảm điều kiện kích hoạt cảnh báo `for: 2m`.
* Thực hiện trên môi trường VM thử nghiệm, không gây tải trên máy chủ thật.

### 3. Ground Truth
* Theo dõi CPU thực tế bằng `top` hoặc `htop`, xác nhận mức sử dụng CPU vượt 80%.
* Đối chiếu số liệu CPU được thu thập bởi Node Exporter trên Prometheus.
* Ghi nhận thời điểm bắt đầu và kết thúc chạy `stress-ng` theo định dạng UTC ISO 8601.

![Hình 1.1](images/S1-1.png)
*Hình 1.1: Terminal chạy stress-ng trên VM1, ghi nhận thời điểm bắt đầu và kết thúc quá trình tạo tải.*

### 4. Kỳ vọng (Expected Result)
Bảng cảnh báo kỳ vọng:

| Tên luật cảnh báo | Host / Service | Trạng thái kỳ vọng |
| :--- | :--- | :--- |
| `HostHighCpu` | `host-01` (`node-exporter`) | `FIRING` sau khi điều kiện được duy trì đủ `2m` |

Kỳ vọng hệ thống:
* Prometheus ghi nhận CPU sử dụng vượt ngưỡng 80%.
* Luật `HostHighCpu` chuyển sang trạng thái `FIRING` sau khi điều kiện cảnh báo được duy trì đủ 2 phút. Thời điểm chuyển trạng thái thực tế có thể chênh lệch nhẹ do chu kỳ thu thập và đánh giá dữ liệu.
* Alertmanager tiếp nhận cảnh báo và gửi webhook đến Backend.
* (Kỳ vọng khi Backend hoàn thiện) Backend tiếp nhận webhook và tạo incident tương ứng; không gộp với các incident độc lập khác.

### 5. Cách đo (Measurement)

| Mốc | Định nghĩa & Cách đo | Nguồn ghi |
| :--- | :--- | :--- |
| `t_inject` | Thời điểm bắt đầu chạy `stress-ng` tạo tải CPU (UTC ISO 8601, mili giây, kèm `run_id`). | Script `scenarios/sN_*.sh` hoặc công cụ T68 |
| `t_firing` | Thời điểm Prometheus chuyển `HostHighCpu` từ `pending` sang `firing` sau `for: 2m`. | Trường `alerts.startsAt` trong webhook (sai số tối đa 1 chu kỳ evaluation 15 s) |
| `t_notify` | Thời điểm backend nhận webhook `firing` đầu tiên, đã gồm `group_wait` 10 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend `/webhook` (T45), đồng hồ `host-01` |
| `t_resolved` | Thời điểm backend nhận webhook `status = resolved` (`send_resolved: true`), đã gồm cửa sổ `rate` 1 phút của CPU và `group_interval` 30 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend (T45) |
| `t_clear` | Thời điểm dừng `stress-ng` (hết `--timeout 240s` hoặc chạy `sudo pkill -x stress-ng`). | Script kịch bản |

Công thức: `MTTD = t_firing − t_inject`. Nếu không có `FIRING` (S4), `MTTD` không áp dụng. `t_notify` là lúc Backend nhận webhook `firing`; `t_resolved` là lúc Backend nhận webhook `resolved` (hai mốc này hiện chỉ ghi phương pháp đo, bổ sung số liệu khi Backend hỗ trợ ở tuần 7). `t_clear` là thời điểm dịch vụ/tài nguyên thực tế phục hồi, không chỉ là lúc chạy lệnh khôi phục.

Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Các mốc `t_notify` và `t_resolved` sẽ được bổ sung khi Backend hỗ trợ ghi nhận đầy đủ.

![Hình 1.2](images/S1-2.png)
*Hình 1.2: Prometheus hiển thị cảnh báo HostHighCpu chuyển sang trạng thái FIRING sau khi CPU vượt ngưỡng 80% và duy trì đủ thời gian quy định.*

### 6. Khôi phục (Recovery)
* **Phương án 1 – Để tiến trình tự động kết thúc:** Lệnh tạo tải ở bước Fault Injection được thiết lập `--timeout 240s`, do đó `stress-ng` sẽ tự động kết thúc sau 240 giây. Ghi nhận thời điểm tiến trình thực sự dừng làm `t_clear`.
* **Phương án 2 – Chủ động dừng tiến trình trước thời hạn (thực hiện trên `VM1`):**

      sudo pkill -x stress-ng

  Nếu chủ động dừng tiến trình, ghi nhận thời điểm tiến trình thực sự kết thúc làm `t_clear`; không sử dụng mốc kết thúc tự động dự kiến.
* **Kiểm tra sau khôi phục:**
  * Kiểm tra CPU trở về mức bình thường, dưới ngưỡng 80%.
  * Xác nhận cảnh báo `HostHighCpu` trên Prometheus chuyển về trạng thái `Inactive` sau khi điều kiện cảnh báo không còn thỏa mãn.
  * (Kỳ vọng khi Backend hoàn thiện) Kiểm tra Backend cập nhật trạng thái incident tương ứng sau khi nhận được thông tin cảnh báo đã được giải quyết.

![Hình 1.3](images/S1-3.png)
*Hình 1.3: Prometheus hiển thị cảnh báo HostHighCpu trở về trạng thái Inactive sau khi dừng tiến trình tạo tải và CPU trở lại bình thường.*

---

## 2. S3 – Service bị dừng

### 1. Mục tiêu
* Kiểm tra khả năng phát hiện dịch vụ không hoạt động thông qua Blackbox Exporter và luật cảnh báo `EndpointDown`.
* Đánh giá thời gian phát hiện sự cố dịch vụ và quan sát ảnh hưởng dây chuyền đến các dịch vụ phụ thuộc.

### 2. Gây lỗi (Fault Injection)
Lệnh gây lỗi (thực hiện trên `VM1`):

    sudo docker stop n47-demo-app

* Chọn dịch vụ `demo-app` (container `n47-demo-app`) trên `host-01`.
* Dừng container `n47-demo-app` trong thời gian kiểm thử.
* Giữ nguyên các dịch vụ khác, bao gồm `demo-web` và `demo-db`, để quan sát ảnh hưởng khi dịch vụ API chính không hoạt động.

### 3. Ground Truth
* Kiểm tra trạng thái container `n47-demo-app` bằng Docker và xác nhận container chuyển sang trạng thái `Exited`.
* Kiểm tra endpoint `http://localhost:8000/health` của `demo-app`, xác nhận dịch vụ không phản hồi và kết quả kết nối là `HTTP 000`.
* Kiểm tra endpoint `http://localhost:8081/health` của `demo-web`, xác nhận dịch vụ trả về `HTTP 502 Bad Gateway` do không thể kết nối đến API của `demo-app`.
* Ghi nhận thời điểm dừng container và kết quả kiểm tra endpoint theo chuẩn UTC ISO 8601.

![Hình 2.1](images/S3-1.png)
*Hình 2.1: Terminal thực hiện lệnh dừng container n47-demo-app trên VM1, xác nhận trạng thái container Exited và kết quả kiểm tra HTTP 000 của demo-app, HTTP 502 của demo-web.*

### 4. Kỳ vọng (Expected Result)
Bảng cảnh báo kỳ vọng:

| Tên luật cảnh báo | Host / Service | Trạng thái kỳ vọng |
| :--- | :--- | :--- |
| `EndpointDown` | `demo-app` – `host-01` | `FIRING` sau khi điều kiện được duy trì đủ `30s` |
| `EndpointDown` | `demo-web` – dịch vụ phụ thuộc `demo-app` | `FIRING` sau khi điều kiện được duy trì đủ `30s` |

Kỳ vọng ở tầng Backend: nếu chức năng tương quan được triển khai, gom cảnh báo `demo-app` và `demo-web` vào một incident, xác định `demo-app` là nguyên nhân gốc và `demo-web` là dịch vụ bị ảnh hưởng. Đây là kỳ vọng thiết kế, chưa được xác nhận do Backend chưa có mã tương quan.

### 5. Cách đo (Measurement)

| Mốc | Định nghĩa & Cách đo | Nguồn ghi |
| :--- | :--- | :--- |
| `t_inject` | Thời điểm script bắt đầu gây lỗi, ghi ngay trước lệnh gây lỗi (UTC ISO 8601, mili giây, kèm `run_id`). | Script `scenarios/sN_*.sh` hoặc công cụ T68 |
| `t_firing` | Thời điểm Prometheus chuyển cảnh báo kỳ vọng đầu tiên từ `pending` sang `firing` (đã giữ đủ `for`). | Trường `alerts.startsAt` trong webhook (sai số tối đa 1 chu kỳ evaluation 15 s) |
| `t_notify` | Thời điểm backend nhận webhook `firing` đầu tiên của cảnh báo đó, đã gồm `group_wait` 10 s (cần backend ở tuần 7 nên hiện chỉ ghi cách đo). | Backend `/webhook` (T45), đồng hồ `host-01` |
| `t_resolved` | Thời điểm backend nhận webhook `status = resolved` của cảnh báo đó (`send_resolved: true`), đã gồm cửa sổ hết điều kiện và `group_interval` 30 s (cần backend ở tuần 7 nên hiện chỉ ghi cách đo). | Backend (T45) |
| `t_clear` | Thời điểm script gỡ lỗi (khởi động lại container) để làm mốc bắt đầu tính thời gian phục hồi. | Script kịch bản |

Công thức: `MTTD = t_firing − t_inject`. `t_notify` là lúc Backend nhận webhook `firing`; `t_resolved` là lúc Backend nhận webhook `resolved` (hai mốc này hiện chỉ ghi phương pháp đo, bổ sung số liệu khi Backend hỗ trợ ở tuần 7). `t_clear` là thời điểm dịch vụ/tài nguyên thực tế phục hồi, không chỉ là lúc chạy lệnh khôi phục.

Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Các mốc `t_notify` và `t_resolved` sẽ được bổ sung khi Backend hỗ trợ ghi nhận đầy đủ.

![Hình 2.2](images/S3-2.png)
*Hình 2.2: Prometheus phát hiện và kích hoạt cảnh báo EndpointDown cho cả demo-app và demo-web khi các endpoint không truy cập được.*

### 6. Khôi phục (Recovery)
Lệnh khôi phục (thực hiện trên `VM1`):

    sudo docker start n47-demo-app

Kiểm tra sau khôi phục:

    sudo docker ps -a | grep n47-demo-app
    curl -i http://localhost:8000/health

* Xác nhận container `n47-demo-app` chuyển sang trạng thái `Up`.
* Kiểm tra endpoint `/health` của `demo-app` trả về `HTTP 200` và nội dung phản hồi dự kiến `{"status":"ok","db":"up"}`.
* Kiểm tra Blackbox Exporter ghi nhận `probe_success = 1` đối với các endpoint đã khôi phục.
* Xác nhận cảnh báo `EndpointDown` trên Prometheus chuyển về trạng thái `Inactive` sau khi các endpoint hoạt động bình thường trở lại.
* (Kỳ vọng khi Backend hoàn thiện) Kiểm tra Backend cập nhật trạng thái và đóng incident sau khi các điều kiện đóng incident được đáp ứng.

![Hình 2.3](images/S3-3.png)
*Hình 2.3: Prometheus hiển thị trạng thái các cảnh báo EndpointDown đã trở về bình thường sau khi khởi động lại demo-app và khôi phục các endpoint.*

---

## 3. S4 – CPU tăng đột biến trong thời gian ngắn

### 1. Mục tiêu
* Kiểm tra khả năng hạn chế cảnh báo giả khi CPU tăng đột biến trong thời gian ngắn (dưới 2 phút).
* Đánh giá tác dụng của thuộc tính `for: 2m` trong luật cảnh báo `HostHighCpu`.

### 2. Gây lỗi (Fault Injection)
Lệnh gây lỗi (thực hiện trên `VM1`):

    stress-ng --cpu $(nproc) --cpu-load 90 --timeout 75s

* Sử dụng công cụ `stress-ng` để tạo tải CPU trên `host-01`, đưa mức sử dụng CPU vượt ngưỡng 80%.
* Chỉ duy trì tải trong 75 giây, ngắn hơn thời gian yêu cầu `for: 2m`.
* Sau khi hết thời gian, `stress-ng` tự động dừng và hệ thống tiếp tục theo dõi CPU.

### 3. Ground Truth
* Theo dõi CPU thực tế bằng `top` hoặc `htop`, xác nhận mức sử dụng CPU vượt 80%.
* Đối chiếu biểu đồ CPU trên Prometheus để xác nhận có thời điểm CPU tăng cao trong quá trình thử nghiệm.
* Ghi nhận thời điểm bắt đầu và kết thúc chạy `stress-ng` theo định dạng UTC ISO 8601.
* Xác nhận thời gian duy trì tải thực tế ngắn hơn 2 phút.

![Hình 3.1](images/S4-1.png)
*Hình 3.1: Terminal chạy stress-ng trên VM1 để tạo tải CPU trong thời gian ngắn, với thời điểm bắt đầu và kết thúc được ghi nhận.*

### 4. Kỳ vọng (Expected Result)
Cảnh báo kỳ vọng: Không có.

### 5. Cách đo (Measurement)

| Mốc | Định nghĩa & Cách đo (theo T38) | Nguồn ghi |
| :--- | :--- | :--- |
| `t_inject` | Thời điểm bắt đầu chạy `stress-ng` tạo tải CPU ngắn 75 s (UTC ISO 8601, mili giây, kèm `run_id`). | Script `scenarios/sN_*.sh` hoặc công cụ T68 |
| `t_firing` | Thời điểm cảnh báo chuyển từ `pending` sang `firing` nếu xảy ra (dùng đếm đợt `firing` sai cho `M6`; kỳ vọng không xảy ra vì tải ngắn hơn `for: 2m`). | Trường `alerts.startsAt` trong webhook |
| `t_notify` | Thời điểm backend nhận webhook `firing` đầu tiên nếu phát sinh cảnh báo sai, đã gồm `group_wait` 10 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend `/webhook` (T45), đồng hồ `host-01` |
| `t_resolved` | Thời điểm backend nhận webhook `status = resolved` (`send_resolved: true`) nếu phát sinh cảnh báo sai, đã gồm `group_interval` 30 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend (T45) |
| `t_clear` | Thời điểm dừng `stress-ng` (hết `--timeout 75s` hoặc chạy `sudo pkill -x stress-ng`). | Script kịch bản |

MTTD: Không tính trong kịch bản này vì không có cảnh báo chuyển sang `FIRING`.

Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Kịch bản này tập trung đánh giá khả năng hạn chế cảnh báo giả thông qua thuộc tính `for: 2m`, không nhằm đo MTTD.

![Hình 3.2](images/S4-2.png)
*Hình 3.2: **Ảnh sai, cần chụp lại.** Ảnh này là HostHighMemory của S5 (trùng Hình 4.2, chụp sau lượt S4 hơn một giờ). Hiện chưa có minh chứng HostHighCpu ở trạng thái PENDING cho S4.*

### 6. Khôi phục (Recovery)
* **Phương án 1 – Để tiến trình tự động kết thúc:** Lệnh tạo tải ở bước Fault Injection được thiết lập `--timeout 75s`, do đó `stress-ng` tự động dừng sau khoảng 75 giây.
* **Phương án 2 – Chủ động dừng tiến trình trước thời hạn (thực hiện trên `VM1`):**

      sudo pkill -x stress-ng

* **Kiểm tra sau khôi phục:**
  * Kiểm tra CPU trở về mức bình thường, dưới ngưỡng 80%.
  * Xác nhận cảnh báo `HostHighCpu` đang ở trạng thái `PENDING` tự động chuyển về `Inactive`.
  * Kiểm tra không còn tiến trình `stress-ng` chạy ngoài dự kiến.

![Hình 3.3](images/S4-3.png)
*Hình 3.3: Prometheus hiển thị cảnh báo HostHighCpu trở về trạng thái Inactive sau khi tải CPU kết thúc và mức sử dụng CPU trở lại bình thường.*

---

## 4. S5 – Rò rỉ bộ nhớ RAM (`HostHighMemory`)

### 1. Mục tiêu
* Kiểm tra khả năng phát hiện tình trạng sử dụng bộ nhớ RAM tăng cao trên máy chủ thông qua Prometheus và Node Exporter.
* Đánh giá khả năng kích hoạt cảnh báo `HostHighMemory` khi mức sử dụng RAM vượt ngưỡng cấu hình 85% và duy trì đủ thời gian `for: 2m`.

### 2. Gây lỗi (Fault Injection)
Lệnh gây lỗi (thực hiện trên `VM1`):

    python3 -c 'import time; a = b"x" * (2550 * 1024 * 1024); time.sleep(260)'

### 3. Ground Truth
* Ghi nhận mức sử dụng RAM trước khi gây lỗi bằng lệnh `free -h`.
* Theo dõi mức sử dụng RAM trong quá trình thử nghiệm bằng `free -h` và `top`.
* Đối chiếu số liệu bộ nhớ trên Prometheus, xác nhận mức sử dụng RAM vượt ngưỡng cảnh báo 85%.
* Ghi lại thời điểm bắt đầu và kết thúc quá trình tạo tải RAM theo định dạng UTC ISO 8601.

![Hình 4.1](images/S5-1.png)
*Hình 4.1: Terminal mô phỏng áp lực sử dụng RAM trên VM1, thể hiện kết quả kiểm tra bằng free -h và top trước và trong quá trình thử nghiệm.*

### 4. Kỳ vọng (Expected Result)
Bảng cảnh báo kỳ vọng:

| Tên luật cảnh báo | Host / Service | Trạng thái kỳ vọng |
| :--- | :--- | :--- |
| `HostHighMemory` | `host-01` (`node-exporter`) | `FIRING` sau khi điều kiện được duy trì đủ `2m` |

Kỳ vọng hệ thống:
* Prometheus ghi nhận mức sử dụng RAM vượt ngưỡng cấu hình 85%.
* Luật `HostHighMemory` chuyển sang trạng thái `FIRING` sau khi điều kiện cảnh báo được duy trì đủ 2 phút.
* Alertmanager tiếp nhận cảnh báo và gửi webhook đến Backend.
* (Kỳ vọng khi Backend hoàn thiện) Backend tiếp nhận sự kiện cảnh báo `HostHighMemory` và ghi nhận đúng máy chủ `host-01` xảy ra tình trạng sử dụng RAM cao.

### 5. Cách đo (Measurement)

| Mốc | Định nghĩa & Cách đo | Nguồn ghi |
| :--- | :--- | :--- |
| `t_inject` | Thời điểm bắt đầu chạy lệnh tạo áp lực RAM trên `VM1` (UTC ISO 8601, mili giây, kèm `run_id`). | Script `scenarios/sN_*.sh` hoặc công cụ T68 |
| `t_firing` | Thời điểm Prometheus chuyển `HostHighMemory` từ `pending` sang `firing` sau `for: 2m`. | Trường `alerts.startsAt` trong webhook (sai số tối đa 1 chu kỳ evaluation 15 s) |
| `t_notify` | Thời điểm backend nhận webhook `firing` đầu tiên, đã gồm `group_wait` 10 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend `/webhook` (T45), đồng hồ `host-01` |
| `t_resolved` | Thời điểm backend nhận webhook `status = resolved` (`send_resolved: true`) sau khi RAM giảm dưới 85%, đã gồm `group_interval` 30 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend (T45) |
| `t_clear` | Thời điểm dừng tiến trình chiếm RAM, khởi động lại dịch vụ nếu bị ảnh hưởng và xác nhận RAM khả dụng hồi phục. | Script kịch bản |

Công thức: `MTTD = t_firing − t_inject`. `t_notify` là lúc Backend nhận webhook `firing`; `t_resolved` là lúc Backend nhận webhook `resolved` (hai mốc này hiện chỉ ghi phương pháp đo, bổ sung số liệu khi Backend hỗ trợ ở tuần 7). `t_clear` là thời điểm dịch vụ/tài nguyên thực tế phục hồi, không chỉ là lúc chạy lệnh khôi phục.

Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Các mốc `t_notify` và `t_resolved` sẽ được bổ sung khi Backend hỗ trợ ghi nhận đầy đủ.

![Hình 4.2](images/S5-2.png)
*Hình 4.2: Prometheus hiển thị cảnh báo HostHighMemory ở trạng thái PENDING (91.7%) khi mức sử dụng RAM vượt ngưỡng 85% với điều kiện for: 2m. Đây là bằng chứng vượt ngưỡng ở lần chạy thử; ảnh trạng thái FIRING sẽ được bổ sung ở đợt đo chính thức (ít nhất 5 lần mỗi kịch bản theo T38).*

### 6. Khôi phục (Recovery)
* **Phương án 1 – Để tiến trình tự động kết thúc:** Lệnh tạo tải ở bước Fault Injection được thiết lập `time.sleep(260)`, do đó tiến trình `python3` tự động kết thúc sau 260 giây và giải phóng bộ nhớ được sử dụng.
* **Phương án 2 – Chủ động dừng tiến trình (thực hiện trên `VM1`):**

      sudo pkill -f "2550 \* 1024"
      sudo docker restart n47-demo-app
      free -h
      top

* **Kiểm tra sau khôi phục:**
  * Xác nhận tiến trình `python3` tạo áp lực RAM đã kết thúc.
  * Kiểm tra mức RAM khả dụng (`available`) tăng trở lại và mức sử dụng RAM trở về bình thường.
  * Đối chiếu số liệu trên Prometheus, xác nhận điều kiện cảnh báo không còn thỏa mãn và `HostHighMemory` chuyển về trạng thái `Inactive`.
  * (Kỳ vọng khi Backend hoàn thiện) Kiểm tra Backend cập nhật trạng thái incident sau khi nhận được thông tin cảnh báo đã được giải quyết.

![Hình 4.3](images/S5-3.jpg)
*Hình 4.3: Terminal và Prometheus xác nhận bộ nhớ RAM đã phục hồi, cảnh báo HostHighMemory trở về trạng thái Inactive.*

---

## 5. S7 – Service chập chờn (Flapping)

### 1. Mục tiêu
* Kiểm tra khả năng phát hiện tình trạng chập chờn khi một dịch vụ liên tục chuyển đổi giữa trạng thái hoạt động và ngừng hoạt động (ít nhất 4 chu kỳ trong vòng 10 phút).
* Đánh giá khả năng gom nhóm cảnh báo và hạn chế gửi thông báo lặp của bộ tương quan cảnh báo.

### 2. Gây lỗi (Fault Injection)
Lệnh gây lỗi lặp 4 chu kỳ (thực hiện trên `VM1`):

    for i in 1 2 3 4; do
        sudo docker stop n47-demo-app && sleep 60
        sudo docker start n47-demo-app && sleep 45
    done

* Chọn dịch vụ `demo-app` (container `n47-demo-app`) trên `host-01`.
* Thực hiện 4 chu kỳ dừng và khởi động lại container liên tiếp trong thời gian dưới 10 phút.
* Mỗi lần dừng container duy trì 60 giây để điều kiện cảnh báo `EndpointDown` với `for: 30s` được thỏa mãn.
* Sau mỗi lần khởi động lại, chờ 45 giây để dịch vụ phục hồi và cảnh báo có thời gian chuyển về trạng thái `RESOLVED` trước khi bắt đầu chu kỳ tiếp theo.

### 3. Ground Truth
* Ghi nhận thời điểm dừng và khởi động lại container `n47-demo-app` qua 4 chu kỳ. Khoảng thời gian chạy thử được ghi nhận từ `2026-12-11T16:06:31Z` đến `2026-12-11T16:13:00Z`.
* Sau chu kỳ cuối, duy trì dịch vụ hoạt động ổn định đến `2026-12-11T16:15:55Z`.
* Kiểm tra trạng thái container bằng Docker và đối chiếu các lần cảnh báo chuyển đổi giữa `FIRING` và `RESOLVED` trên Prometheus.

![Hình 5.1](images/S7-1.png)
*Hình 5.1: Mô phỏng dịch vụ demo-app chập chờn liên tục 4 chu kỳ trong khoảng thời gian dưới 10 phút.*

### 4. Kỳ vọng (Expected Result)
Bảng cảnh báo kỳ vọng:

| Tên luật cảnh báo | Host / Service | Trạng thái kỳ vọng |
| :--- | :--- | :--- |
| `EndpointDown` | `demo-app` – `host-01` | 4 đợt `FIRING`, xen kẽ với các lần `RESOLVED` |

Kỳ vọng hệ thống khi Backend hoàn thiện:
* Chu kỳ đầu tiên tạo một incident mới với `flap_count = 0`.
* Nếu cảnh báo `FIRING` trở lại trong vòng 120 giây sau khi `RESOLVED`, các chu kỳ tiếp theo tiếp tục được gom vào incident cũ. Sau 3 lần tái kích hoạt, `flap_count` đạt 3.
* Khi đạt 3 lần chập chờn trong vòng 10 phút, incident chuyển sang trạng thái `flapping`.
* Backend gửi một thông báo thể hiện dịch vụ đang chập chờn, sau đó hạn chế gửi các thông báo cập nhật lặp cho cùng incident.
* Incident chỉ chuyển sang trạng thái `closed` khi tất cả cảnh báo thành viên đã `RESOLVED` liên tục trong 120 giây.
* Các giá trị 120 giây và 3 lần chập chờn trong 10 phút là tham số khởi đầu của T35, cần được kiểm chứng khi tích hợp Backend.

### 5. Cách đo (Measurement)

| Mốc | Định nghĩa & Cách đo (theo T38) | Nguồn ghi |
| :--- | :--- | :--- |
| `t_inject` | Thời điểm chạy `sudo docker stop n47-demo-app` ở chu kỳ đầu tiên (UTC ISO 8601, mili giây, kèm `run_id`). | Script `scenarios/sN_*.sh` hoặc công cụ T68 |
| `t_firing` | Thời điểm Prometheus chuyển `EndpointDown` từ `pending` sang `firing` ở từng chu kỳ. | Trường `alerts.startsAt` trong webhook (ghi riêng từng chu kỳ) |
| `t_notify` | Thời điểm backend nhận webhook `firing` đầu tiên của từng pha, đã gồm `group_wait` 10 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend `/webhook` (T45), đồng hồ `host-01` |
| `t_resolved` | Thời điểm backend nhận webhook `status = resolved` (`send_resolved: true`) ở từng chu kỳ và chu kỳ cuối (cần backend ở tuần 7 nên giờ chỉ ghi cách đo). | Backend (T45) |
| `t_clear` | Thời điểm chạy `sudo docker start n47-demo-app` ở chu kỳ thứ 4 và giữ ổn định trên 120 s. | Script kịch bản |

Công thức: `MTTD = t_firing − t_inject` (tính riêng cho từng chu kỳ).

Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Các giá trị `flap_count`, Incident Count, Notification Count và trạng thái `flapping` sẽ được xác minh đầy đủ khi Backend hỗ trợ.

![Hình 5.2](images/s7-2.png)
*Hình 5.2: Trạng thái cảnh báo EndpointDown được kích hoạt lặp lại ở chu kỳ chập chờn thứ 4.*

### 6. Khôi phục (Recovery)
Lệnh khôi phục (thực hiện trên `VM1`):

    sudo docker start n47-demo-app

Kiểm tra sau khôi phục:
* Kiểm tra container `n47-demo-app` đã hoạt động trở lại.
* Kiểm tra endpoint `/health` trả về `HTTP 200`.
* Duy trì dịch vụ ổn định liên tục trên 120 giây và không tiếp tục gây lỗi.
* Xác nhận cảnh báo `EndpointDown` trên Prometheus chuyển về trạng thái `Inactive`.
* Khi Backend hoàn thiện, kiểm tra incident chuyển sang trạng thái `closed` sau khi tất cả cảnh báo thành viên đã `RESOLVED` liên tục trong 120 giây.

![Hình 5.3](images/s7-3.png)
*Hình 5.3: Trạng thái cảnh báo EndpointDown trở về bình thường sau khi dịch vụ được khôi phục và duy trì hoạt động ổn định. Incident được kỳ vọng chuyển sang closed sau khi đáp ứng điều kiện ổn định liên tục 120 giây.*

# T36 – Đặc tả và hướng dẫn kiểm thử các kịch bản S2, S6, S8, S9

## 6. Kịch bản S2 – Disk gần đầy

### 6.1. Mục tiêu

Kiểm tra khả năng phát hiện tình trạng dung lượng ổ đĩa sắp hết thông qua Node Exporter và Prometheus.

Kịch bản sử dụng một filesystem thử nghiệm riêng, không cố tình làm đầy phân vùng hệ điều hành hoặc phân vùng chứa dữ liệu thật.

### 6.2. Cách gây lỗi

Thực hiện trên Host-01.

**Bước 1:** Kiểm tra dung lượng hiện tại:

```bash
df -h
```

**Bước 2:** Tạo một file đĩa thử nghiệm dung lượng 512 MB:

```bash
sudo truncate -s 512M /tmp/s2-disk.img
```

**Bước 3:** Tạo thiết bị loop:

```bash
sudo losetup --find --show /tmp/s2-disk.img
```

Ghi lại thiết bị được trả về, ví dụ `/dev/loop0`.

**Bước 4:** Tạo filesystem và mount:

```bash
sudo mkfs.ext4 /dev/loop0
sudo mkdir -p /mnt/s2-test
sudo mount /dev/loop0 /mnt/s2-test
```

**Bước 5:** Tạo dữ liệu để làm đầy filesystem thử nghiệm:

```bash
sudo fallocate -l 460M /mnt/s2-test/fill.dat
```

**Bước 6:** Kiểm tra dung lượng:

```bash
df -h /mnt/s2-test
```

Mục tiêu là đưa mức sử dụng filesystem vượt ngưỡng cảnh báo 85%.

**Lưu ý:** Node Exporter chạy trong container có thể không nhìn thấy filesystem mới mount trên Host-01. Cần kiểm tra metric `node_filesystem_size_bytes` và `node_filesystem_avail_bytes` trước khi đánh giá. Nếu không thấy mountpoint `/mnt/s2-test`, phải điều chỉnh cấu hình mount của Node Exporter hoặc chọn filesystem thử nghiệm mà exporter có thể quan sát được.

### 6.3. Ground truth

Ground truth là trạng thái dung lượng filesystem thực tế trên máy chủ.

Bằng chứng cần thu thập:

- Kết quả `df -h /mnt/s2-test`.
- Mức sử dụng filesystem vượt 85%.
- Metric Node Exporter phản ánh đúng dung lượng đã sử dụng.
- Thời điểm bắt đầu gây lỗi.

### 6.4. Kết quả kỳ vọng

- Node Exporter thu thập được thông tin dung lượng filesystem.
- Prometheus nhận được metric và đánh giá điều kiện cảnh báo.
- Nếu rule `HostDiskAlmostFull` được cấu hình ngưỡng 85% với `for: 2m`, cảnh báo chuyển sang FIRING khi điều kiện được duy trì đủ thời gian.
- Grafana hiển thị mức sử dụng filesystem tăng.
- Alertmanager nhận được cảnh báo nếu cấu hình rule và kết nối hoạt động đúng.

![Hình 6.1. Filesystem /mnt/s2-test đạt mức sử dụng 100% và giảm còn 1% sau khi giải phóng dung lượng.](images/s02-01.jpg)

*Hình 6.1. Kết quả kiểm thử S2 trên Host-01: filesystem /mnt/s2-test đạt mức sử dụng 100% khi bắt đầu kiểm thử và giảm còn 1% sau khi giải phóng dung lượng.*

![Hình 6.2. Prometheus phát hiện cảnh báo HostDiskAlmostFull ở trạng thái FIRING.](images/s02-02.jpg)

*Hình 6.2. Prometheus phát hiện cảnh báo HostDiskAlmostFull ở trạng thái FIRING khi filesystem /mnt/s2-test đạt mức sử dụng 100%.*

**Lưu ý:** "Active Since" trong Hình 6.2 là 17:24:59Z, sớm hơn `t_inject` 17:28:23Z trong Hình 6.1. Lượt này chỉ chứng minh luật có FIRING, không dùng để tính thời gian phát hiện.

### 6.5. Cách đo

Ghi nhận:

- Thời điểm filesystem vượt ngưỡng 85%.
- Thời điểm Prometheus chuyển alert sang FIRING.
- Thời điểm Alertmanager nhận cảnh báo.
- Thời điểm filesystem được khôi phục.

Tính MTTD và độ trễ cảnh báo theo quy ước trong [T38](../docs/T38-research-questions.md).

### 6.6. Khôi phục

Xóa file dữ liệu thử nghiệm:

```bash
sudo rm -f /mnt/s2-test/fill.dat
```

Unmount filesystem:

```bash
sudo umount /mnt/s2-test
```

Giải phóng thiết bị loop:

```bash
sudo losetup -d /dev/loop0
```

Xóa file đĩa thử nghiệm:

```bash
sudo rm -f /tmp/s2-disk.img
```

![Hình 6.3. Thực hiện tháo filesystem, giải phóng thiết bị loop và xóa tệp kiểm thử.](images/s02-03.jpg)

*Hình 6.3. Thực hiện tháo filesystem, giải phóng thiết bị loop và xóa tệp kiểm thử*

Kiểm tra lại:

```bash
df -h
```

Kết quả mong muốn: dung lượng filesystem trở về trạng thái bình thường và cảnh báo chuyển sang RESOLVED.

![Hình 6.4. Prometheus ghi nhận cảnh báo HostDiskAlmostFull trở về INACTIVE.](images/s02-04.jpg)

*Hình 6.4. Prometheus ghi nhận cảnh báo HostDiskAlmostFull trở về INACTIVE*

## 7. Kịch bản S6 – Lỗi dây chuyền

### 7.1. Mục tiêu

Kiểm tra ảnh hưởng của sự cố tại một thành phần backend đến các thành phần phụ thuộc trong hệ thống.

Trong kịch bản này, `demo-db` (PostgreSQL) trên Host-02 là thành phần được chủ động gây lỗi.

Luồng phụ thuộc cần kiểm tra:

`demo-web → demo-app → demo-db`

### 7.2. Cách gây lỗi

**Bước 1:** Trên Host-02, tại thư mục gốc repo, kiểm tra trạng thái các service:

```bash
docker compose --project-directory . -f infra/host2/docker-compose.host2.yml ps
```

Phải chỉ rõ file compose của Host-02: `docker compose` không kèm `-f` sẽ đọc file của Host-01 và báo `no such service: demo-db`.

**Bước 2:** Trên Host-02, dừng database:

```bash
docker stop n47-demo-db
```

![Hình 7.1. Container n47-demo-db đã dừng trên Host-02.](images/s06-01.jpg)

*Hình 7.1. Container n47-demo-db đã dừng trên Host-02*

**Bước 3:** Trên Host-01, kiểm tra endpoint của ứng dụng:

```bash
curl -i http://localhost:8000/health    # demo-app: 503, "db":"down"
curl -i http://localhost:8081/health    # demo-web: 503
```

**Bước 4:** Kiểm tra log:

```bash
docker compose logs --tail=100 demo-app
```

Nếu `demo-web` cũng được triển khai bằng Docker Compose trên Host-01, kiểm tra thêm:

```bash
docker compose logs --tail=100 demo-web
```

### 7.3. Ground truth

Ground truth gồm:

- Container PostgreSQL đã dừng.
- Kết nối từ `demo-app` đến `demo-db` thất bại.
- Log `demo-app` ghi nhận lỗi kết nối database.
- Endpoint ứng dụng phản ánh trạng thái database không hoạt động.

Có thể dùng kết quả HTTP 503 và nội dung JSON trạng thái degraded nếu ứng dụng đã được lập trình theo hành vi này. Không mặc định rằng mọi endpoint đều phải trả về 503; cần đối chiếu với thiết kế thực tế.

### 7.4. Kết quả kỳ vọng

- Node Exporter/cAdvisor phản ánh trạng thái tài nguyên và container theo cấu hình hiện có.
- Blackbox Exporter phát hiện endpoint không truy cập được nếu endpoint thực sự ngừng phản hồi.
- Prometheus phát hiện các điều kiện alert đã được khai báo.

![Hình 7.2. Prometheus ghi nhận EndpointDown ở trạng thái PENDING.](images/s06-02.jpg)

*Hình 7.2. Prometheus ghi nhận EndpointDown ở trạng thái PENDING*

![Hình 7.3. Prometheus ghi nhận EndpointDown ở trạng thái FIRING.](images/s06-03.jpg)

*Hình 7.3. Prometheus ghi nhận EndpointDown ở trạng thái FIRING*

![Hình 7.4. ExporterDown ở trạng thái PENDING đối với alertmanager:9093, trong khi EndpointDown đang INACTIVE.](images/s06-04.jpg)

*Hình 7.4. ExporterDown ở trạng thái PENDING đối với alertmanager:9093, trong khi EndpointDown đang INACTIVE. Ảnh chụp sau khi S6 đã khôi phục, thuộc kịch bản S8 (dừng Alertmanager), không phải kết quả của S6.*

Alertmanager nhận được cảnh báo nếu cấu hình kết nối hoạt động đúng.

Người kiểm thử xác định được mối quan hệ giữa lỗi database và biểu hiện bất thường ở tầng ứng dụng.

**Điểm cần đánh giá:** Hệ thống có phát hiện được lỗi gốc tại database hay chỉ phát hiện các biểu hiện ở tầng ứng dụng?

### 7.5. Cách đo

Ghi nhận:

- `t0`: Thời điểm dừng `demo-db`.
- `t1`: Thời điểm xác nhận database không còn hoạt động.
- `t2`: Thời điểm ứng dụng xuất hiện lỗi.
- `t3`: Thời điểm Prometheus phát hiện cảnh báo.
- `t4`: Thời điểm database được khởi động lại.
- `t5`: Thời điểm ứng dụng hoạt động bình thường trở lại.

Đánh giá thêm:

- Có phát hiện được lỗi database không?
- Có phát hiện được ảnh hưởng đến `demo-app` và `demo-web` không?
- Có cảnh báo trùng lặp không?
- Hệ thống có phân biệt được nguyên nhân gốc và triệu chứng không?

### 7.6. Khôi phục

Trên Host-02, sử dụng lệnh thực tế đã chạy để khởi động lại database:

```bash
docker start n47-demo-db
```

![Hình 7.5. Khởi động lại container n47-demo-db trên Host-02.](images/s06-05.jpg)

*Hình 7.5. Khởi động lại container n47-demo-db trên Host-02*

 Khởi động lại container `n47-demo-db` trên Host-02 và ghi nhận thời điểm kết thúc kịch bản S6 (`t_clear`).

Kiểm tra (trên Host-02):

```bash
docker compose --project-directory . -f infra/host2/docker-compose.host2.yml ps
```

Trên Host-01, kiểm tra lại endpoint và log ứng dụng.

![Hình 7.6. Prometheus ghi nhận các cảnh báo trở về INACTIVE sau khi khôi phục.](images/s06-06.jpg)

*Hình 7.6. Prometheus ghi nhận các cảnh báo trở về INACTIVE sau khi khôi phục*

Kết quả mong muốn:

- PostgreSQL hoạt động trở lại.
- `demo-app` kết nối được database.
- `demo-web` hoạt động bình thường.
- Các cảnh báo chuyển sang RESOLVED khi điều kiện cảnh báo không còn tồn tại.

## 8. Kịch bản S8 – Lỗi monitoring stack

### 8.1. Mục tiêu

Kiểm tra khả năng nhận biết sự cố xảy ra trong chính hệ thống giám sát.

Đây là kịch bản quan trọng vì khi Prometheus hoặc Alertmanager gặp lỗi, hệ thống có thể mất khả năng thu thập metric hoặc gửi cảnh báo.

Cần sử dụng một cơ chế kiểm tra độc lập từ Host-02 để quan sát Host-01. Không dùng chính Prometheus trên Host-01 làm bằng chứng duy nhất khi Prometheus bị dừng.

### 8.2. Cách gây lỗi

Thử nghiệm theo hai tình huống riêng biệt.

**Tình huống A: Prometheus dừng hoạt động**

**Bước 1:** Trên Host-01, xác định tên service:

```bash
docker compose ps --services
```

**Bước 2:** Dừng Prometheus:

```bash
docker compose stop prometheus
```

Thay `prometheus` bằng tên service thực tế nếu khác.

**Bước 3:** Trên Host-02, xem Watchdog:

```bash
curl -s localhost:9099/status
docker logs --tail 20 n47-watchdog
```

Không kiểm bằng `curl http://IP_HOST_01:9090` từ Host-02: cổng trên Host-01 chỉ mở ở `127.0.0.1`, nên lệnh đó luôn thất bại, kể cả khi Prometheus đang chạy tốt.

**Tình huống B: Alertmanager dừng hoạt động**

Khởi động lại Prometheus trước, sau đó trên Host-01 chạy:

```bash
docker compose stop alertmanager
```

Trên Host-02 xem Watchdog như Bước 3.

Không dừng đồng thời cả Prometheus và Alertmanager trong lần thử đầu tiên, vì sẽ khó xác định thành phần nào gây ra kết quả quan sát.

### 8.3. Ground truth

**Đối với Prometheus:**

- Container Prometheus ở trạng thái stopped.
- Trên Host-01, `curl localhost:9090/-/ready` không phản hồi.

**Đối với Alertmanager:**

- Container Alertmanager ở trạng thái stopped.
- Trên Host-01, `curl localhost:9093/-/ready` không phản hồi.

Bằng chứng gồm kết quả `docker compose ps`, log container và `localhost:9099/status` trên Host-02.

### 8.4. Kết quả kỳ vọng

**Khi Prometheus dừng:**

- Watchdog trên Host-02 ghi `STACK_DOWN`, "Prometheus ngừng gửi Watchdog".
- Grafana có thể không hiển thị được dữ liệu mới.
- Không kỳ vọng Prometheus tự phát cảnh báo về việc chính nó đã dừng.

**Khi Alertmanager dừng:**

- Watchdog trên Host-02 ghi `STACK_DOWN`, "không nhận Watchdog trong ... giây".
- Prometheus có thể vẫn thu thập metric và đánh giá rule.
- Việc chuyển tiếp cảnh báo đến Alertmanager không hoạt động trong thời gian Alertmanager dừng.

**Lưu ý:** Watchdog (T57) chỉ ghi log trên Host-02, chưa gửi về backend và chưa gửi tin nhắn cho người trực. Kết quả một lượt chạy ngày 23/12: `docs/evidence/t57-s8.txt`, `t57-watchdog.json`.

### 8.5. Cách đo

Ghi nhận:

- `t0`: Thời điểm dừng thành phần monitoring.
- `t1`: Thời điểm xác nhận endpoint không truy cập được.
- `t2`: Thời điểm watchdog độc lập phát hiện lỗi.
- `t3`: Thời điểm backend nhận cảnh báo nếu đã tích hợp.
- `t4`: Thời điểm thành phần monitoring được khởi động lại.
- `t5`: Thời điểm endpoint hoạt động trở lại.

Đánh giá thêm:

- Có phát hiện được lỗi monitoring không?
- Có phân biệt được lỗi Prometheus và Alertmanager không?
- Khi Alertmanager dừng, cảnh báo có được lưu hoặc gửi lại sau khi khôi phục không? Chỉ kết luận khi đã kiểm thử thực tế.

### 8.6. Khôi phục

Trên Host-01, khởi động lại service tương ứng:

```bash
docker compose up -d prometheus
```

Hoặc:

```bash
docker compose up -d alertmanager
```

Kiểm tra:

```bash
docker compose ps
```

Trên Host-02, `curl -s localhost:9099/status` phải về `"state": "up"`.

Kết quả mong muốn: các service hoạt động trở lại và Watchdog ghi `STACK_UP`.

## 9. Kịch bản S9 – Host chết (không cần chạy)

### 9.1. Mục tiêu

Kiểm tra khả năng phát hiện sự cố mất kết nối hoàn toàn của một máy chủ.

Trong thử nghiệm này, Host-01 được chọn làm máy chủ mục tiêu vì đang chạy monitoring stack và các thành phần ứng dụng.

Host-02 đóng vai trò máy quan sát độc lập.

### 9.2. Cách gây lỗi

Điều kiện trước khi thử nghiệm:

- Đã xác định IP của Host-01 và Host-02.
- Có quyền truy cập console của máy ảo thông qua hypervisor hoặc nền tảng quản lý VM.
- Đã xác nhận Host-02 có thể kiểm tra kết nối đến Host-01.

**Bước 1:** Trên Host-02, mở terminal và bắt đầu kiểm tra kết nối:

```bash
ping IP_HOST_01
```

Xem thêm Watchdog trên Host-02: `curl -s localhost:9099/status`. Không dùng `curl http://IP_HOST_01:3000`, vì cổng trên Host-01 chỉ mở ở `127.0.0.1`.

**Bước 2:** Trên Host-01, thực hiện tắt máy có chủ đích:

```bash
sudo poweroff
```

**Bước 3:** Tiếp tục quan sát từ Host-02.

Ghi nhận thời điểm Host-01 mất kết nối.

Không thực hiện kịch bản này nếu chưa có quyền truy cập console để khởi động lại VM.

### 9.3. Ground truth

Ground truth gồm:

- Host-01 đã thực sự tắt hoặc không còn hoạt động.
- Host-02 không thể kết nối đến IP Host-01.
- Các endpoint dịch vụ trên Host-01 không truy cập được.
- Có bằng chứng trạng thái VM từ hypervisor hoặc nền tảng quản lý máy ảo.

Không nên chỉ dựa vào ping thất bại để kết luận host chết, vì ICMP có thể bị firewall chặn hoặc mạng có thể gặp sự cố riêng.

### 9.4. Kết quả kỳ vọng

- Host-02 phát hiện Host-01 mất kết nối.
- Các endpoint monitoring và ứng dụng trên Host-01 không truy cập được.
- Cơ chế giám sát độc lập ghi nhận sự cố.
- Nếu watchdog đã tích hợp với backend, backend nhận được sự kiện host unavailable.

Không kỳ vọng Prometheus đặt trên Host-01 tự phát cảnh báo khi chính Host-01 bị tắt.

### 9.5. Cách đo

Ghi nhận:

- `t0`: Thời điểm thực hiện lệnh tắt máy.
- `t1`: Thời điểm xác nhận VM đã tắt.
- `t2`: Thời điểm Host-02 phát hiện mất kết nối.
- `t3`: Thời điểm backend nhận cảnh báo nếu đã tích hợp.
- `t4`: Thời điểm Host-01 khởi động lại.
- `t5`: Thời điểm Host-01 có thể truy cập trở lại.

Tính thời gian phát hiện từ nguồn giám sát độc lập. Nếu chưa có watchdog hoặc backend thì chỉ báo cáo thời gian mất kết nối được quan sát, không ghi nhận đó là MTTD của hệ thống cảnh báo.

### 9.6. Khôi phục

Sử dụng giao diện quản lý máy ảo để bật lại Host-01.

Sau khi máy khởi động:

**Bước 1:** Kiểm tra kết nối từ Host-02:

```bash
ping IP_HOST_01
```

**Bước 2:** Trên Host-01, kiểm tra các endpoint:

```bash
curl -I http://localhost:3000/api/health
curl -i http://localhost:9090/-/ready
```

**Bước 3:** Trên Host-01, kiểm tra các service:

```bash
docker compose ps
```

Nếu các container chưa tự khởi động, chạy:

```bash
docker compose up -d
```

**Bước 4:** Kiểm tra Grafana, Prometheus, Alertmanager và ứng dụng.

Kết quả mong muốn: Host-01 hoạt động trở lại, các service sẵn sàng và hệ thống giám sát tiếp tục thu thập dữ liệu.

## 10. Bảng tổng hợp kết quả kỳ vọng

| Kịch bản | Thành phần gây lỗi | Bằng chứng Ground truth | Kết quả cần đạt |
|---|---|---|---|
| S2 | Filesystem thử nghiệm | `df -h`, Node Exporter metrics | Phát hiện disk vượt ngưỡng |
| S6 | `demo-db` | Trạng thái container, log DB và ứng dụng | Phát hiện lỗi gốc và ảnh hưởng dây chuyền |
| S8 | Prometheus hoặc Alertmanager | Trạng thái container, kiểm tra endpoint từ Host-02 | Phát hiện monitoring service không hoạt động |
| S9 | Host-01 | Trạng thái VM, kết nối từ Host-02 | Phát hiện host mất kết nối |