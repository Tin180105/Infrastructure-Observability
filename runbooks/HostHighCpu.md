# Runbook: HostHighCpu

## 1. Ý nghĩa cảnh báo

Cảnh báo `HostHighCpu` xuất hiện khi mức sử dụng CPU trên host (`host-01` hoặc `host-02`) vượt **80%** liên tục trong **2 phút** (`for: 2m`).

Cảnh báo thuộc nhóm `resource_saturation`, cho biết CPU của máy chủ đang chịu tải cao trong một khoảng thời gian kéo dài.

## 2. Kiểm tra nhanh (Triage)

### 2.1. Kiểm tra trên host bị cảnh báo

Xem biểu đồ CPU trên Grafana để xác định thời điểm bắt đầu tăng tải và mức độ kéo dài.

Kiểm tra mức sử dụng CPU của toàn bộ tiến trình trên Ubuntu:

```bash
top
```

Trong giao diện `top`, nhấn `P` để sắp xếp tiến trình theo mức sử dụng CPU giảm dần.

Kiểm tra mức sử dụng CPU của container:

```bash
sudo docker stats --no-stream
```

Kiểm tra danh sách container:

```bash
sudo docker ps
```

### 2.2. Kiểm tra log container

Nếu xác định container có mức sử dụng CPU cao bất thường, kiểm tra log:

```bash
sudo docker logs --tail 100 <ten-container>
```

Các dịch vụ cần chú ý:

- `n47-demo-web`
- `n47-demo-app`
- `n47-demo-db`

### 2.3. Phân biệt cảnh báo giả

- Đối chiếu biểu đồ CPU trên Grafana với kết quả `top` và `docker stats`.
- Nếu CPU chỉ tăng đột biến trong thời gian ngắn và giảm xuống trước khi đủ 2 phút, cảnh báo chưa đủ điều kiện chuyển sang `FIRING`.
- Nếu CPU duy trì trên 80% liên tục, cần xác định tiến trình hoặc container gây tải cao.
- Nếu `top` cho thấy CPU cao nhưng `docker stats` không có container nào sử dụng nhiều CPU, kiểm tra các tiến trình chạy trực tiếp trên host.

## 3. Các bước xử lý (Mitigation)

### 3.1. Xác định tiến trình gây tải cao

Sử dụng `top` để xác định tiến trình chiếm nhiều CPU.

Nếu tiến trình thuộc container, xác định container tương ứng bằng:

```bash
sudo docker stats --no-stream
```

Kiểm tra log container để tìm nguyên nhân.

### 3.2. Xử lý container sử dụng CPU cao

Chỉ khởi động lại container khi đã xác định container gặp lỗi hoặc hoạt động bất thường và được phép thực hiện.

```bash
sudo docker restart <ten-container>
```

Không khởi động lại đồng loạt các container vì có thể làm gián đoạn những dịch vụ đang hoạt động bình thường.

### 3.3. Xử lý tiến trình chạy trực tiếp trên host

Nếu tiến trình chạy trực tiếp trên Ubuntu gây tải CPU cao:

- Kiểm tra tên tiến trình và PID bằng `top`.
- Xác định tiến trình có thuộc hệ thống hoặc dịch vụ quan trọng không.
- Không tự ý kết thúc tiến trình hệ thống.
- Chỉ dừng tiến trình khi đã xác định nguyên nhân và được phép thực hiện.

### 3.4. Xác nhận phục hồi

Sau khi xử lý, kiểm tra lại:

```bash
top
sudo docker stats --no-stream
```

Theo dõi biểu đồ CPU trên Grafana.

Chỉ xác nhận sự cố đã phục hồi khi mức sử dụng CPU giảm xuống dưới ngưỡng 80% và cảnh báo không còn ở trạng thái `FIRING`.

## 4. Liên hệ (Escalation)

- **Nhóm phụ trách:** Infrastructure / SRE.
- **Thông tin cần cung cấp:** Host bị ảnh hưởng, thời điểm CPU tăng cao, mức sử dụng CPU, tiến trình hoặc container gây tải và các thao tác đã thực hiện.
