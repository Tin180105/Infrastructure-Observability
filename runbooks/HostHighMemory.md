# Runbook: HostHighMemory

## 1. Ý nghĩa cảnh báo

Cảnh báo `HostHighMemory` xuất hiện khi tỷ lệ sử dụng RAM trên host (`host-01` hoặc `host-02`) vượt **85%** liên tục trong **2 phút** (`for: 2m`).

Cảnh báo thuộc nhóm `resource_saturation`, cho biết tài nguyên bộ nhớ của máy chủ đang chịu áp lực cao và có nguy cơ ảnh hưởng đến hoạt động của dịch vụ.

## 2. Kiểm tra nhanh (Triage)

### 2.1. Kiểm tra RAM trên host

Thực hiện trực tiếp trên host đang bị cảnh báo:

```bash id="q1n4mz"
free -h
```

Kiểm tra các tiến trình đang sử dụng nhiều RAM:

```bash id="q1n4n0"
top
```

Trong giao diện `top`, nhấn `M` để sắp xếp tiến trình theo mức sử dụng bộ nhớ giảm dần.

### 2.2. Kiểm tra RAM của container

Kiểm tra mức sử dụng bộ nhớ của các container:

```bash id="q1n4n1"
sudo docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"
```

Kiểm tra danh sách container:

```bash id="q1n4n2"
sudo docker ps -a
```

Nếu phát hiện container sử dụng RAM bất thường, kiểm tra log:

```bash id="q1n4n3"
sudo docker logs --tail 100 <ten-container>
```

### 2.3. Phân biệt cảnh báo giả

- Đối chiếu tỷ lệ sử dụng RAM trên Grafana với kết quả `free -h` và `docker stats`.
- Nếu RAM chỉ tăng trong thời gian ngắn và giảm xuống trước khi đủ 2 phút, cảnh báo chưa đủ điều kiện chuyển sang `FIRING`.
- Nếu RAM duy trì trên 85%, xác định tiến trình hoặc container gây tăng bộ nhớ.
- Nếu RAM trên host cao nhưng các container không sử dụng nhiều, kiểm tra tiến trình chạy trực tiếp trên Ubuntu.

## 3. Các bước xử lý (Mitigation)

### 3.1. Xác định tiến trình hoặc container sử dụng nhiều RAM

Sử dụng `top` để xác định tiến trình chiếm nhiều bộ nhớ.

Nếu tiến trình thuộc container, đối chiếu với kết quả:

```bash id="q1n4n4"
sudo docker stats --no-stream
```

Kiểm tra log để xác định nguyên nhân trước khi thực hiện thao tác xử lý.

### 3.2. Xử lý container có dấu hiệu rò rỉ bộ nhớ

Chỉ khởi động lại container khi đã xác định container gặp lỗi hoặc có dấu hiệu tăng bộ nhớ bất thường kéo dài và được phép thực hiện.

```bash id="q1n4n5"
sudo docker restart <ten-container>
```

Không khởi động lại đồng loạt các container vì có thể làm gián đoạn dịch vụ.

### 3.3. Kiểm tra cấu hình và tiến trình

- Kiểm tra cấu hình Docker Compose và giới hạn bộ nhớ nếu project đã khai báo.
- Nếu chưa cấu hình giới hạn bộ nhớ, không kết luận rằng container đang vượt `mem_limit`.
- Nếu tiến trình chạy trực tiếp trên host gây tăng RAM, xác định nguyên nhân trước khi dừng tiến trình.
- Không tự ý kết thúc tiến trình hệ thống hoặc xóa dữ liệu đang được sử dụng.

### 3.4. Xác nhận phục hồi

Sau khi xử lý, kiểm tra lại:

```bash id="q1n4n6"
free -h
sudo docker stats --no-stream
```

Theo dõi biểu đồ RAM trên Grafana.

Chỉ xác nhận sự cố đã phục hồi khi tỷ lệ sử dụng RAM giảm xuống dưới ngưỡng 85% và cảnh báo không còn ở trạng thái `FIRING`.

## 4. Liên hệ (Escalation)

- **Nhóm phụ trách:** Infrastructure / Backend.
- **Thông tin cần cung cấp:** Host bị ảnh hưởng, thời điểm RAM tăng cao, tỷ lệ sử dụng RAM, tiến trình hoặc container gây tăng bộ nhớ, log liên quan và các thao tác đã thực hiện.

