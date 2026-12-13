# T36 – Đặc tả kịch bản kiểm thử (S1, S3, S4, S5, S7)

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
* * Đối chiếu biểu đồ CPU trên Prometheus để xác nhận có thời điểm CPU tăng cao trong quá trình thử nghiệm.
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
*Hình 3.2: Prometheus ghi nhận HostHighCpu ở trạng thái PENDING khi CPU đạt khoảng 92.6%, sau đó không chuyển sang FIRING do tải giảm trước khi đủ thời gian for: 2m.*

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


