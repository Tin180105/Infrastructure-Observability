# Runbook: HostDiskAlmostFull

## 1. Ý nghĩa cảnh báo

Cảnh báo `HostDiskAlmostFull` xuất hiện khi tỷ lệ dung lượng ổ đĩa đã sử dụng trên host vượt **85%** (dung lượng còn trống dưới 15%) liên tục trong **2 phút** (`for: 2m`).

Cảnh báo thuộc nhóm `resource_saturation`, cho biết tài nguyên lưu trữ của máy chủ đang có nguy cơ cạn kiệt.

## 2. Kiểm tra nhanh (Triage)

### 2.1. Kiểm tra trên host bị cảnh báo

Kiểm tra dung lượng các phân vùng:

```bash
df -h
```

Kiểm tra dung lượng Docker đang sử dụng:

```bash
sudo docker system df
```

Xác định các thư mục chiếm nhiều dung lượng trong phân vùng gốc:

```bash
sudo du -xhd1 / 2>/dev/null | sort -h
```

Nếu phát hiện `/var` chiếm nhiều dung lượng, kiểm tra sâu hơn:

```bash
sudo du -xhd1 /var 2>/dev/null | sort -h
```

Kiểm tra dung lượng log:

```bash
sudo journalctl --disk-usage
```

### 2.2. Phân biệt cảnh báo giả

- Đối chiếu tỷ lệ sử dụng ổ đĩa trên `df -h` với metric trên Prometheus.
- Kiểm tra đúng phân vùng đang được cảnh báo, tránh nhầm giữa phân vùng gốc và phân vùng dữ liệu.
- Nếu dung lượng sử dụng chỉ tăng thoáng qua và giảm xuống dưới ngưỡng 85% trước khi đủ 2 phút, cảnh báo chưa đủ điều kiện chuyển sang `FIRING`.
- Nếu dung lượng vẫn vượt ngưỡng, cần xác định thư mục hoặc dữ liệu gây tăng dung lượng trước khi xử lý.

## 3. Các bước xử lý (Mitigation)

### 3.1. Dọn dẹp log hệ thống

Kiểm tra dung lượng journal trước khi dọn:

```bash
sudo journalctl --disk-usage
```

Có thể giới hạn dung lượng journal ở mức 500 MB:

```bash
sudo journalctl --vacuum-size=500M
```

Lệnh này xóa các journal cũ theo giới hạn dung lượng, không xóa toàn bộ log hệ thống.

### 3.2. Dọn dẹp file tạm

Kiểm tra file và thư mục trong `/tmp` trước khi xóa. Chỉ xóa những file tạm đã xác định không còn được sử dụng.

```bash
sudo du -sh /tmp
```

Không xóa toàn bộ nội dung `/tmp` một cách tùy tiện vì có thể ảnh hưởng đến tiến trình đang chạy.

### 3.3. Kiểm tra dữ liệu Docker

Kiểm tra dung lượng Docker:

```bash
sudo docker system df
```

Kiểm tra container đang chạy và đã dừng:

```bash
sudo docker ps -a
```

Chỉ xóa image, container hoặc dữ liệu không còn cần thiết sau khi xác nhận với nhóm phụ trách.

**Không sử dụng `docker system prune -af` tùy tiện**, vì lệnh này có thể xóa các image và container không còn được sử dụng, ảnh hưởng đến quá trình thử nghiệm và triển khai.

### 3.4. Xác nhận phục hồi

Sau khi dọn dẹp, kiểm tra lại:

```bash
df -h
sudo docker system df
```

Theo dõi metric dung lượng ổ đĩa trên Prometheus và Grafana.

Chỉ xác nhận sự cố đã phục hồi khi tỷ lệ sử dụng ổ đĩa giảm xuống dưới ngưỡng 85% và cảnh báo không còn ở trạng thái `FIRING`.

## 4. Liên hệ (Escalation)

- **Nhóm phụ trách:** Infrastructure / SRE.
- **Thông tin cần cung cấp:** Host bị ảnh hưởng, phân vùng đầy, tỷ lệ sử dụng, thư mục chiếm nhiều dung lượng, thời điểm phát hiện và các thao tác đã thực hiện.
