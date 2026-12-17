# Quy tắc nghiệp vụ (Business Rules) — IMS

> Tổng hợp các quy tắc ràng buộc trích xuất từ BRD v1.0 (Mục 2, 4, 7, 8, 9, 10).

| Rule ID | Nhóm | Mô tả quy tắc | Nguồn BRD |
|---|---|---|---|
| **RULE-01** | Phân tách ưu tiên | Các chức năng `P1` và `P2` chỉ được triển khai sau khi toàn bộ phạm vi bắt buộc `P0` hoàn thành. Đề xuất nâng `FC-39` (Anomaly Alert Integration) lên `P0` và phải thống nhất với Mentor. | Mục 1.2, 4.2, 7.4 |
| **RULE-02** | Toàn vẹn dữ liệu Metric | Phải phân biệt rõ **mất dữ liệu / stale** với **giá trị bằng `0`**; không thay thế mẫu thiếu bằng `0`. Mất kết nối Exporter (`up == 0`) không đủ để kết luận máy chủ đã tắt. | Mục 2.1, `FC-08`, `FC-11` |
| **RULE-03** | Watchdog độc lập | Watchdog không được triển khai trên cùng miền lỗi duy nhất với IMS và phải có kênh thông báo độc lập với Stack chính. Watchdog chỉ phát hiện lỗi, **không đồng nghĩa** với High Availability (HA). | Mục 2.3, `FC-29`, Mục 9.1 |
| **RULE-04** | Tương quan cảnh báo | Chỉ gom các cảnh báo vào cùng một `Incident` khi có liên hệ theo **thời gian, nhãn đối tượng và đồ thị phụ thuộc**. Hai sự cố độc lập xảy ra cùng thời điểm **không được gom chung**. | Mục 2.4, `FC-31`, Mục 9.2 |
| **RULE-05** | Nguyên nhân nghi ngờ (RCA) | RCA chỉ được **đề xuất nguyên nhân nghi ngờ** dựa trên đồ thị phụ thuộc và bằng chứng kèm theo, **không khẳng định tuyệt đối**; nếu thiếu bằng chứng phải ghi trạng thái `chưa xác định`. Các cảnh báo gốc vẫn phải được lưu giữ. | Mục 7.4, `FC-33` |
| **RULE-06** | Phân tích ảnh hưởng | Phải phân biệt giữa **nguy cơ bị ảnh hưởng** (suy từ đồ thị phụ thuộc) và **ảnh hưởng đã xác nhận** (đối chiếu qua probe và metrics thực tế); khi duyệt đồ thị phải tránh lặp chu trình. | Mục 2.5, `FC-34`, Mục 9.3 |
| **RULE-07** | Giảm cảnh báo dư thừa | Grouping, deduplication và inhibition không được phép làm **che mất hoặc bỏ sót sự cố độc lập**. Mọi thông báo bị ức chế/hạn chế vẫn phải lưu vết để truy xuất khi cần. | Mục 2.6, `FC-24..26`, Mục 9.4 |
| **RULE-08** | Phát hiện bất thường | Baseline phải học từ dữ liệu lịch sử bình thường và tách dữ liệu theo thời gian để tránh rò rỉ dữ liệu tương lai. Không coi mọi điểm bất thường là sự cố thực; kết quả phải kèm thời điểm, giá trị quan sát, baseline và phương pháp phát hiện. | Mục 2.7, `FC-35..39`, Mục 9.5 |
| **RULE-09** | Giới hạn Auto Discovery | Nếu triển khai mở rộng, chỉ được phép quét dải IP (CIDR) đã được cấp quyền; **không** tự ý cài Agent hoặc truy cập máy chưa được phép; phát hiện được IP không đồng nghĩa đã thu thập được Metrics. | Mục 4.2, `FC-46`, Mục 9.6 |
| **RULE-10** | Giới hạn Lab & An toàn | Mọi thao tác gây lỗi thử nghiệm chỉ thực hiện trong Lab cô lập có cơ chế khôi phục (`NFR-09`). Mọi nội dung do AI đề xuất (`FC-51`) phải được kiểm chứng, không tự động thực thi (`NFR-10`). | Mục 7.5, 7.6, `NFR-04`, `NFR-09`, `NFR-10` |
| **RULE-11** | Tránh làm lại công cụ có sẵn | Không phát triển lại bộ lưu trữ time-series hay định tuyến cảnh báo đã có trong Prometheus/Alertmanager; không bắt buộc xây dựng website quản trị riêng ngoài Grafana. | Mục 4.3, Mục 8.2 |
