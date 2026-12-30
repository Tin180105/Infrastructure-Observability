# Dữ liệu T58
- demo/metrics.csv và demo/events.csv: dữ liệu sinh có chủ đích, nguồn SYNTHETIC_DEMO. Không phải bản đo Lab.
- lab/ được tạo bởi lệnh collect. Nhãn bất thường phải do nhóm xác nhận độc lập từ nhật ký thử nghiệm.
- Mỗi series_id chỉ có một metric, một đơn vị và một host. Timestamp có timezone, cách đều step_seconds (mẫu thiếu bên trong được bổ sung trạng thái NO_DATA). Duplicate bị từ chối để tránh dữ liệu không rõ nguồn.
- quality: OK, NO_DATA, STALE, UNKNOWN, INVALID, QUERY_ERROR.
- events: start_utc và end_utc tính cả hai đầu; ngoài cửa sổ dương coi là normal chỉ khi log nhãn đầy đủ; không nhập file events nếu chưa gán nhãn.
