# IMS N4.7 — T58 | Prototype phát hiện bất thường

**Trạng thái:** Code prototype chạy được với dữ liệu **SYNTHETIC_DEMO**. Đã chuẩn bị đường lấy dữ liệu Prometheus. **Chưa có dữ liệu Lab thật, chưa nghiệm thu kết quả T58 trên Lab.** Không dùng chỉ số demo để kết luận MAD/Z-score tốt nhất.

T58 (tuần 8): Prototype phát hiện bất thường trên dữ liệu baseline của Lab, ít nhất 2 phương pháp chạy được. Đầu ra chính thức: kết quả trên dữ liệu Lab. Tham chiếu BRD IMS v1.0(3), mục 9.5/BR-14; SRS IMS v1.0(5), FC-35, FC-36, FC-38; tài liệu thiết kế T39, mục 2–5, 7–10. Không thay BRD/SRS hoặc làm lại T48 (NAB).

## 1. Chạy ngay trên Windows (PowerShell)

Giải nén, mở terminal trong thư mục `T58_IMS_Prototype`:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe prototype.py demo
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Linux/macOS:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python prototype.py demo
.venv/bin/python -m unittest discover -s tests -v
```

Code dùng Python, pandas, NumPy và Matplotlib. Không cần FE, Backend IMS, Docker hay Prometheus để chạy **demo**. Cần Python 3.10+ (đã kiểm tra CLI trên Python 3.12). Các kết quả đã tạo sẵn trong `results/demo/`.

### Giao diện Web quan sát Demo & Lab

Khởi chạy dashboard local (không cần cài thêm thư viện ngoài):

```powershell
.\.venv\Scripts\python.exe ui.py
```

Mặc định mở trình duyệt tại `http://127.0.0.1:8501` (có thể đổi cổng bằng `--port 8502` hoặc tắt tự mở trình duyệt với `--no-open`). Hỗ trợ chạy lại Demo với tham số tùy chỉnh, thu thập Prometheus, tải/phân tích CSV Lab, zoom biểu đồ tương tác và xem bảng KPI/sự kiện bất thường.

## 2. Notebook

Mở `notebooks/T58_Lab_Anomaly_Detection.ipynb` bằng VS Code (cài Python/Jupyter extension) hoặc Jupyter Notebook:

```powershell
.\.venv\Scripts\python.exe -m pip install jupyter
.\.venv\Scripts\python.exe -m jupyter notebook
```

Chọn interpreter/kernel của .venv, chạy Run All. Notebook mặc định chạy DEMO. Chỉ thay `MODE = "prometheus"` hoặc `"csv"` khi có dữ liệu thật. Notebook gọi cùng một module Python như CLI nên thuật toán, cấu hình, biểu đồ nhất quán. Không phụ thuộc vào việc T48 đã chạy xong; nếu nhóm có module từ T48, đối chiếu công thức rồi thay thế có kiểm thử.

## 3. Thiết kế đang được triển khai

| Mã | Phương pháp | Cấu hình khởi đầu |
|---|---|---|
| M1 | Static Threshold, đối chứng bổ sung | CPU/RAM ≥ 90%, Disk available ≤ 10%; Network không có ngưỡng chung |
| M2 | Rolling Z-score | 60 mẫu quá khứ; score ≥ 3 |
| M3 | Rolling MAD (robust Z-score) | 60 mẫu quá khứ; score ≥ 3.5 |

Hai phương pháp bắt buộc chạy được cho cả bốn metrics; M1 thêm để đúng hướng BRD. Các tham số mặc định lấy từ đề xuất T39 (epsilon theo từng đơn vị), **chưa phải ngưỡng được mentor duyệt**. Cửa sổ 60 mẫu tương đương 30 phút nếu step = 30s. Dùng ít nhất 80% mẫu hợp lệ trong cửa sổ đủ 60 vị trí. Z-score dùng std tổng thể (ddof=0); MAD được nhân 1.4826. Chỉ lấy mẫu trước thời điểm đang chấm; không dùng điểm hiện tại/điểm sau này xây baseline. Baseline rolling cập nhật bằng tất cả mẫu quá khứ hợp lệ, kể cả điểm từng bị phát hiện bất thường, đúng chính sách T39; do đó có thể thích nghi với lệch kéo dài.

Tách train/validation/test theo thời gian 60/20/20 hoặc chỉ định mốc. Baseline chỉ đủ điều kiện nếu train có đủ lịch sử hợp lệ; dữ liệu train do nhóm xác nhận là bình thường. Cấu hình đang cố định theo T39, **chưa thực hiện chọn tham số tự động trên validation**, không điều chỉnh dựa kết quả test. T71 sẽ dùng dữ liệu thật và quy trình hiệu chỉnh/so sánh đầy đủ hơn. Mẫu No Data/Stale/Unknown/Invalid/Query Error hay thiếu lịch sử có nhãn dự đoán trống (không phải 0/normal).

## 4. Kết nối dữ liệu Prometheus thật

Điều kiện: Prometheus đang scrape Node Exporter của Linux VM trong Lab được cấp quyền, lưu lịch sử đủ dài; chạy script trên máy có thể truy cập API. Không mở port Prometheus công khai chỉ để chạy thử. Nếu dùng token, đặt biến môi trường `PROMETHEUS_TOKEN` và dùng HTTPS, không commit bí mật. Không cần đưa thông tin đăng nhập vào notebook. URL mặc định http://localhost:9090, thay bằng URL của Lab.

1. Trên Prometheus kiểm tra target UP và thực hiện một truy vấn CPU/RAM. Chỉnh PromQL trong config.json nếu job, label, mountpoint hoặc metric khác.
2. Thu ít nhất 7 ngày nếu có thể (T39 đề xuất); scrape_interval ≤ 30s cho config mặc định. Sau khi đo cadence thật, sửa step_seconds, max_age_seconds và window cho phù hợp trước khi chạy. Max tuổi mẫu mặc định 60s là thiết lập đề xuất.
3. Lưu dữ liệu bình thường và validation/test; chạy kịch bản tăng CPU/RAM có giới hạn trên VM/container thí nghiệm, dừng/thu hồi sau thử. Không tác động máy sản xuất. Đo độc lập và ghi nhật ký thời điểm hành vi bắt đầu/kết thúc; thời điểm chạy script không tự động là nhãn bất thường.
4. Lấy metrics (thời gian minh họa, phải thay bằng khoảng Lab thật đã thu thập; +07:00 = múi giờ Việt Nam):

```powershell
.\.venv\Scripts\python.exe prototype.py collect --url http://localhost:9090 --start "2026-12-18T08:00:00+07:00" --end "2026-12-25T08:00:00+07:00" --out data/lab
```

Chỉ lấy CPU khi thử kết nối ban đầu: thêm `--metrics cpu_usage`. Giới hạn 40.000 điểm trên lưới mỗi series để tránh truy vấn quá lớn; với dữ liệu dài hơn chia phạm vi hợp lý. Dùng `query_range` và truy vấn timestamp của metric nguồn để đánh dấu mẫu cũ/unknown. Có các metric được tổng hợp từ nhiều series/counter, kiểm tra thêm scrape cadence/độ đầy đủ của từng nguồn; prototype không thay thế watchdog. Nếu toàn bộ series của một metric không có, manifest ghi absent_metrics. Nếu API lỗi hoặc không có series nào, dừng và báo lỗi, không tự sinh dữ liệu giả. Chỉ kết nối Prometheus trên mạng được phép.

5. Mở `data/lab/metrics.csv`, lấy chính xác series_id cần gán nhãn. Copy `events_template.csv` thành `events.csv` rồi điền sự kiện đã xác minh. Mỗi sự kiện gồm event_id, scenario_id, series_id, start_utc, end_utc, anomaly_label (1/0), incident_label (có thể trống), evidence, run_id. Có thể mở `data/demo/events.csv` để xem định dạng, **không dùng nhãn demo cho Lab**. Không gán nhãn dựa vào chính thuật toán. Cung cấp file events chỉ khi nhóm đã biết/soát nhãn đủ toàn bộ phạm vi (ngoài các cửa sổ dương được hiểu là normal). Train phải không có sự kiện dương. Không cắt sự kiện tại mốc validation/test. Nếu chưa đủ nhãn, bỏ tham số --events để chỉ xuất điểm phát hiện, không đánh giá accuracy.

6. Chạy thực nghiệm với dữ liệu thật:

```powershell
.\.venv\Scripts\python.exe prototype.py analyze --input data/lab/metrics.csv --events data/lab/events.csv --out results/lab
```

Nếu ranh giới mặc định cắt sự kiện, chọn mốc trước khi xem kết quả và ghi lại, ví dụ thêm `--train-end "2026-12-22T08:00:00+07:00" --validation-end "2026-12-24T08:00:00+07:00"`. Dữ liệu CSV do nhóm tự xuất cũng dùng lệnh analyze, cần đúng cột (xem `data/demo/metrics.csv`). Không trộn dữ liệu demo và Lab. Nếu chỉ có dữ liệu normal, có thể chạy không nhãn để xem baseline, nhưng chưa chứng minh phát hiện được sự cố. Thí nghiệm chỉ phát hiện **bất thường**; không đồng nghĩa sự cố, không gửi Telegram/Alertmanager (FC-39 tích hợp riêng).

## 5. Kịch bản và bằng chứng T58

| Kịch bản | Mục tiêu |
|---|---|
| AD-01, CPU cao | Đối chiếu cả ngưỡng tĩnh và hai phương pháp lịch sử |
| AD-02, lệch CPU dưới ngưỡng 90% | Kiểm chứng phát hiện lệch baseline |
| AD-03, spike ngắn | Phát hiện điểm bất thường |
| AD-05, RAM tăng; Disk/Network nếu có | So sánh khả năng phát hiện trên nhiều metrics |
| AD-06, normal | Kiểm tra cảnh báo giả |
| AD-07, mất/cũ dữ liệu | Không gán normal, không sinh anomaly từ mẫu thiếu |

**Demo:** dữ liệu được tạo bằng seed 42, 24h, 4 series, cadence 30s, có 5 đoạn bất thường/series trong validation và test; một khoảng mất mẫu. Chỉ minh họa khả năng hoạt động, không đại diện hiệu quả thực tế. Bảng KPI test lấy giao mốc hợp lệ chung giữa phương pháp trên mỗi series. Event dự đoán là điểm dương liên tiếp, mẫu thiếu tách event. Ghép event thật 1–1 theo thứ tự, overlap cùng series; event thật có ít hơn 80% điểm chung hợp lệ không được chấm. Dự đoán chỉ trùng event thiếu coverage bị loại ở KPI sự kiện; event dự đoán còn thừa là FP theo quy ước 1–1. Delay đo từ bắt đầu cửa sổ nhãn đến điểm dương đầu tiên trong phần giao. False alerts/day = số event FP chia tổng series-ngày hợp lệ trong test; demo test rất ngắn, không xem ngoại suy là chỉ tiêu vận hành. Ô CSV trống = N/A khi mẫu số 0 hoặc không có nhãn.

## 6. Kết quả và hồ sơ bàn giao

| File trong results/demo hoặc results/lab | Nội dung |
|---|---|
| predictions.csv | Timestamp, observed, baseline, band, score, score_threshold, nhãn dự đoán, quality, status, split, run_id |
| anomalies.csv | Điểm được phát hiện trong test |
| anomaly_events.csv | Nhóm điểm liên tiếp, ID và bằng chứng; không phải incident |
| summary.csv | Coverage, Precision, Recall, F1, FPR, Event Recall, Delay p50/p95, false alerts/day nếu có nhãn |
| 01_cpu_usage.png, các PNG còn lại | Observed, baseline, ngưỡng, score và điểm bất thường |
| config_used.json, run_manifest.json | Cấu hình, split, SHA-256 file đầu vào, lịch sử đủ hay thiếu, phiên bản runtime |

`results/unit_tests.txt` là kiểm thử code, bao gồm causal window, thiếu mẫu, điểm dưới ngưỡng, API response và mất kết nối dữ liệu. API được kiểm thử bằng response giả lập, **chưa xác nhận kết nối với Prometheus thật của nhóm**.

Checklist nghiệm thu:
- [x] Code ít nhất 2 phương pháp chạy; ngưỡng tĩnh đối chứng.
- [x] Notebook + cấu hình + demo CSV + biểu đồ + test code.
- [x] Cơ chế đọc Prometheus và đánh dấu mẫu không hợp lệ; đã kiểm thử với API giả lập.
- [ ] Chạy trên baseline thật của Lab (cần quyền truy cập và dữ liệu).
- [ ] Ghi nhật ký/nhãn thật, xác nhận cấu hình, lưu kết quả và bằng chứng poC.
- [ ] Commit source và kết quả Lab theo quy định nhóm, không commit token hoặc thông tin nhạy cảm. GitHub chưa được kết nối/đẩy từ đây.

### Tài liệu kỹ thuật
- T39: IMS_Anomaly_Detection_Experiment_Design.docx / design_anomaly_detection.md.
- Prometheus HTTP API: https://prometheus.io/docs/prometheus/latest/querying/api/
- PromQL functions (rate, timestamp): https://prometheus.io/docs/prometheus/latest/querying/functions/
