# T38 – CÂU HỎI NGHIÊN CỨU, CHỈ SỐ ĐÁNH GIÁ VÀ ĐỊNH NGHĨA MỐC ĐO

**Dự án:** N4.7 – Hệ thống giám sát hạ tầng  
**Ngày tài liệu nguồn:** 07/12/2026  
**Trạng thái:** Đề xuất của nhóm, chưa được UTH và mentor VNPT xác nhận (theo email T19, câu 5 và 6).

## 1. Mục đích

Thống nhất định nghĩa thời gian phát hiện, cảnh báo đúng và cảnh báo sai; làm cơ sở để T36, T45, T68 và T67 sử dụng cùng cách đo. Tài liệu định nghĩa phương pháp đo, chưa đặt chỉ tiêu định lượng. Chỉ tiêu sẽ được đề xuất sau khi có số liệu thực nghiệm.

## 2. Câu hỏi nghiên cứu

### RQ1 – Thời gian phát hiện lỗi

Với cơ chế ngưỡng tĩnh và điều kiện `for`, hệ thống cần bao lâu để phát hiện các lỗi S1–S3 sau khi tiêm lỗi? Phân tích riêng độ trễ do scrape và cửa sổ `rate`, thời gian `for` và thời gian gom nhóm của Alertmanager. Đồng thời đánh giá khả năng tránh cảnh báo sai ở S4.

**Liên quan:** S1–S4, T67, T76, T81.

### RQ2 – Hiệu quả tương quan cảnh báo

Với lỗi dây chuyền và host chết, tương quan dựa trên topology giảm số cảnh báo cần xử lý bao nhiêu so với: (a) không gom nhóm và (b) Alertmanager inhibit kết hợp `group_by`? Hệ thống có xác định đúng nguyên nhân gốc hay không?

**Liên quan:** S6, S9, T35, T56, T78, T80.

### RQ3 – So sánh phương pháp phát hiện bất thường

So sánh ngưỡng tĩnh, `predict_linear`, rolling z-score, seasonal baseline, MAD, Holt-Winters và Isolation Forest về precision, recall, độ trễ phát hiện và số cảnh báo sai mỗi ngày trên NAB và dữ liệu lab.

**Liên quan:** S5, S7, T39, T48, T58, T71, T88.

### RQ4 – Khả năng phát hiện khi thành phần giám sát gặp lỗi

Khi Prometheus, Alertmanager hoặc đường truyền thông báo gặp sự cố, hệ thống có thể gửi thông báo qua một kênh giám sát bên ngoài hay không và thời gian phát hiện là bao lâu?

**Liên quan:** S8, T57, T87.

### RQ5 – Khác biệt giữa giám sát Cloud/DC và máy chủ thông thường

Trong mô hình lab thu nhỏ, các khác biệt về topology, hạ tầng động, đa thuê bao và độ trễ metric ảnh hưởng thế nào đến hoạt động giám sát Cloud/DC so với máy chủ thông thường?

**Liên quan:** T40, T97.

## 3. Định nghĩa mốc thời gian

Tất cả timestamp sử dụng UTC, độ chính xác mili giây, định dạng ISO 8601. Mỗi lần chạy có một `run_id` để liên kết dữ liệu.

| Mốc | Định nghĩa |
|---|---|
| `t_inject` | Script bắt đầu tiêm lỗi, ghi ngay trước lệnh gây lỗi. |
| `t_firing` | Alert của Prometheus chuyển từ pending sang firing. Dùng `alerts[].startsAt` trong webhook cho cảnh báo đầu tiên dự kiến; cần xác thực trước T67. Sai số cho phép tối đa một chu kỳ evaluation 15 giây. |
| `t_notify` | Backend nhận webhook firing đầu tiên. Mốc này bao gồm `group_wait` hiện tại 10 giây; là thời điểm backend nhận, không phải lúc người trực đọc thông báo. |
| `t_clear` | Mốc bổ sung: script bắt đầu loại bỏ lỗi, ví dụ dừng stress, dọn file đĩa hoặc chạy `docker compose start`. |
| `t_resolved` | Backend nhận webhook resolved. Mốc này bao gồm thời gian điều kiện alert không còn thỏa mãn (ví dụ cửa sổ rate 1 phút) và `group_interval` hiện tại 30 giây. |

Thứ tự hợp lệ:

- `t_inject < t_firing ≤ t_notify`
- `t_clear < t_resolved`

Các lượt chạy không thỏa điều kiện phải bị loại khỏi phép tính và ghi rõ lý do.

` t_clear` là mốc bổ sung cần thiết để đo thời gian phục hồi. Nếu dùng `t_resolved - t_inject`, kết quả sẽ bao gồm cả khoảng thời gian script cố ý duy trì lỗi, không phản ánh riêng thời gian phục hồi.

## 4. Chỉ số đánh giá

### M1 – Mean Time To Detect (MTTD)

`M1 = t_firing − t_inject`

Thời gian từ lúc bắt đầu tiêm lỗi đến khi Prometheus chuyển cảnh báo sang firing.

### M2 – Thời gian thông báo

`M2 = t_notify − t_firing`

Thời gian từ khi Prometheus firing đến khi backend nhận webhook.

### M3 – Thời gian phát hiện đầu-cuối

`M3 = t_notify − t_inject = M1 + M2`

### M4 – Thời gian phục hồi phía hệ thống giám sát

`M4 = t_resolved − t_clear`

Đo từ lúc bắt đầu loại bỏ lỗi đến khi backend nhận webhook resolved.

### M5 – Recall

`M5 = số lượt tiêm lỗi có ít nhất một cảnh báo đúng / tổng số lượt tiêm lỗi`

Báo cáo dạng `k/n`.

### M6 – Precision và tỷ lệ cảnh báo sai

`Precision = số episode cảnh báo đúng / tổng số episode firing trong cửa sổ đo`

`False alert rate = 1 − Precision`

Một alert episode là một khoảng firing liên tục của một fingerprint. Các lần gửi lặp do `repeat_interval` không tính thành episode mới. Nếu alert đã resolved rồi firing lại thì tính episode mới.

Episode đúng phải khớp bảng cảnh báo kỳ vọng trong T36 và có `startsAt` nằm trong khoảng `[t_inject, t_clear]`.

Cảnh báo phát sinh ngoài dự kiến nhưng thực sự do phép thử gây ra (ví dụ stress làm tăng RAM) phải ghi là “ngoài kỳ vọng, có nguyên nhân”, không tự động tính là cảnh báo sai.

S4 kỳ vọng không có cảnh báo; mọi episode firing trong S4 đều được tính là cảnh báo sai.

### M7 – Tỷ lệ giảm cảnh báo

`M7 = 1 − N_x / N_A`, với `x` là B hoặc C.

Đơn vị đo là số mục mà người trực cần kiểm tra:

- **A – Không grouping:** đếm fingerprint của Prometheus `ALERTS` đang firing, không inhibit.
- **B – Alertmanager:** đếm fingerprint tại webhook sau inhibit và `group_by` (T78).
- **C – Correlation:** đếm số incident tạo ra từ luồng webhook chưa inhibit; đồng thời ghi số alert trong mỗi incident.

B đếm alert, C đếm incident; phải ghi rõ đơn vị khi báo cáo. C được tính offline từ webhook đã lưu. A và B là các lượt chạy riêng, không phải dữ liệu ghép cặp.

Với S6 và S9, phải ghi thêm việc xác định nguyên nhân gốc có chính xác hay không. Nếu mất hoặc xác định sai root cause, loại lượt chạy đó khỏi phép tính giảm cảnh báo và ghi nhận là một trường hợp thất bại.

## 5. Chỉ số phụ

Có thể ghi thêm:

- Độ trễ scrape.
- Tỷ lệ target đang hoạt động.
- Mức sử dụng tài nguyên của monitoring stack (tham chiếu dashboard T34).

## 6. Chỉ số áp dụng theo kịch bản

| Kịch bản | Chỉ số | Ghi chú |
|---|---|---|
| S1 – CPU | M1–M6 | Đo phát hiện và chất lượng cảnh báo. |
| S2 – Disk | M1–M6 | Đo phát hiện và chất lượng cảnh báo. |
| S3 – Service down | M1–M6 | Dùng để xác thực `startsAt` trước T67. |
| S4 – Short spike | M6 | Kỳ vọng không có alert; so sánh phiên bản không có `for` tại T81. Không tính M1–M5. |
| S5 – RAM leak | M1, M2, M5, M6 | So sánh ngưỡng tĩnh với anomaly detection tại T88; có thể ghi lead time. |
| S6 – Cascade | M1–M4, M7 | Đo trên cảnh báo nguyên nhân gốc; kiểm tra bảo toàn root cause. |
| S7 – Flapping | M6 và số notification theo từng pha flapping | MTTD cho một sự kiện ít ý nghĩa hơn. |
| S8 – Monitoring stack failure | Mốc riêng | Không dùng trực tiếp bốn timestamp chuẩn; tạm đo từ `t_inject` đến cảnh báo của external watchdog `t_firing`. Chốt cách đo trong T36. |
| S9 – Dead host | M1–M4, M7 | Kiểm tra bảo toàn root cause; thực hiện nếu đủ thời gian. |

## 7. Quy tắc thực nghiệm

1. Dùng đồng hồ Host-01 khi có thể vì Prometheus, Alertmanager, backend và script đo chạy tại đây.
2. Nếu tiêm lỗi trên Host-02, chạy `chronyc tracking` và ghi lại độ lệch đồng hồ.
3. Cấu hình hiện tại: scrape interval 15 giây, evaluation interval 15 giây, `group_wait` 10 giây, `group_interval` 30 giây. Khác biệt MTTD nhỏ hơn khoảng 30 giây chưa đủ cơ sở để kết luận chắc chắn.
4. Mỗi kịch bản chạy ít nhất 5 lần. Với số mẫu nhỏ, báo cáo min/median/max và tỷ lệ `k/n`; không báo p95 hoặc khẳng định ý nghĩa thống kê.
5. Trước mỗi lượt chạy, bảo đảm không còn alert firing. Chờ alert cuối cùng resolved và thêm 2 phút; không chạy thử trong lúc đo baseline hoặc đang thay đổi cấu hình.
6. Trước T67, chạy S3 một lần để xác thực `startsAt`: so sánh webhook `startsAt` với mẫu đầu tiên của `ALERTS{alertstate="firing"}` lấy từ `query_range` với step 5 giây. Nếu chênh lệch không quá một evaluation interval thì dùng `startsAt`; nếu vượt quá, dùng thời điểm từ ALERTS và ghi rõ cách xử lý.

## 8. Quy tắc riêng cho NAB và RQ3

Khi đánh giá anomaly detection trên NAB, đơn vị precision/recall là các anomaly window đã gắn nhãn. Độ trễ phát hiện được tính từ đầu cửa sổ nhãn.

Không trộn trực tiếp các đơn vị này với M5/M6: M5 tính theo lượt tiêm lỗi; M6 tính theo alert episode. T39 phải nêu rõ cách quy đổi và cách đánh giá riêng cho NAB và dữ liệu lab.

## 9. Giới hạn nghiên cứu

- Chỉ có một Prometheus và lab quy mô nhỏ; kết quả chỉ phản ánh lab này, không đại diện cho một trung tâm dữ liệu thực tế.
- Lỗi được tiêm có chủ đích, không phải sự cố sản xuất; ground truth do nhóm xác định.
- `t_notify` là thời điểm backend nhận webhook, không phải thời điểm người trực nhận hoặc đọc thông báo.
- Baseline hiện tại chỉ kéo dài 6,5 giờ, chưa bao phủ chu kỳ ngày/đêm.
- Số lượt chạy nhỏ; kết quả chủ yếu mang tính mô tả.

## 10. Công việc tiếp theo

1. Xác nhận việc dùng `t_clear` làm mốc bổ sung; cập nhật cách đo ở T36, T45 và T68.
2. Chốt số lượt chạy: phiếu công việc T67 ghi 5–10 lần, email T19 yêu cầu ít nhất 3 lần; đề xuất thực hiện ít nhất 5 lần.
3. Chạy S3 một lần để xác thực `startsAt` trước T67.
4. Định nghĩa marker riêng cho S8 khi hoàn thiện T36.
5. Đối chiếu phần 2 của tài liệu này với câu hỏi nghiên cứu trong tài liệu T12 nếu tìm được bản T12.
6. Bổ sung một dòng vào `ai-verification-log.md` và nhờ một thành viên kiểm tra chéo với tài liệu Prometheus.

---

**Ghi chú trạng thái:** Đây là định nghĩa đo lường được đề xuất từ tài liệu T38 gửi riêng. Chưa được xem là quyết định đã được UTH hoặc mentor VNPT phê duyệt.