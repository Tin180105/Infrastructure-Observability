T36 – Đặc tả kịch bản kiểm thử (S1, S3, S4, S5, S7)


1. S1 – CPU tăng cao


1. Mục tiêu

• Kiểm tra khả năng phát hiện tình trạng CPU sử dụng cao trên máy chủ thông qua Prometheus và Node Exporter.
• Đánh giá thời gian phát hiện cảnh báo HostHighCpu khi CPU vượt ngưỡng quy định.

2. Gây lỗi (Fault Injection)

Lệnh gây lỗi (thực hiện trên VM1):
bash
stress-ng --cpu $(nproc) --cpu-load 90 --timeout 240s
Hãy thận trọng khi sử dụng mã.
• Sử dụng công cụ stress-ng trên Ubuntu VM để tạo tải CPU.
• Thiết lập mức tải mục tiêu 90%, nhằm đưa CPU sử dụng vượt ngưỡng cảnh báo 80%.
• Duy trì tải trong 240 giây để bảo đảm điều kiện kích hoạt cảnh báo for: 2m.
• Thực hiện trên môi trường VM thử nghiệm, không gây tải trên máy chủ thật.

3. Ground Truth

• Theo dõi CPU thực tế bằng top hoặc htop, xác nhận mức sử dụng CPU vượt 80%.
• Đối chiếu số liệu CPU được thu thập bởi Node Exporter trên Prometheus.
• Ghi nhận thời điểm bắt đầu và kết thúc chạy stress-ng theo định dạng UTC ISO 8601.

Hình 1.1: Terminal chạy stress-ng trên VM1, ghi nhận thời điểm bắt đầu và kết thúc quá trình tạo tải.

4. Kỳ vọng (Expected Result)

Bảng cảnh báo kỳ vọng:

Tên luật cảnh báo	Host / Service	Trạng thái kỳ vọng
HostHighCpu
	host-01 (node-exporter)	FIRING sau khi điều kiện được duy trì đủ 2m

Kỳ vọng hệ thống:
• Prometheus ghi nhận CPU sử dụng vượt ngưỡng 80%.
• Luật HostHighCpu chuyển sang trạng thái FIRING sau khi điều kiện cảnh báo được duy trì đủ 2 phút. Thời điểm chuyển trạng thái thực tế có thể chênh lệch nhẹ do chu kỳ thu thập và đánh giá dữ liệu.
• Alertmanager tiếp nhận cảnh báo và gửi webhook đến Backend.
• (Kỳ vọng khi Backend hoàn thiện) Backend tiếp nhận webhook và tạo incident tương ứng; không gộp với các incident độc lập khác.

5. Cách đo (Measurement)


Mốc	Định nghĩa & Cách đo	Nguồn ghi
t_inject
	Thời điểm bắt đầu chạy stress-ng tạo tải CPU (UTC ISO 8601, mili giây, kèm run_id).	Script scenarios/sN_*.sh hoặc công cụ T68
t_firing
	Thời điểm Prometheus chuyển HostHighCpu từ pending sang firing sau for: 2m.	Trường alerts[].startsAt trong webhook (sai số tối đa 1 chu kỳ evaluation 15 s)
t_notify
	Thời điểm backend nhận webhook firing đầu tiên, đã gồm group_wait 10 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo).	Backend /webhook (T45), đồng hồ host-01
t_resolved
	Thời điểm backend nhận webhook status = resolved (send_resolved: true), đã gồm cửa sổ rate 1 phút của CPU và group_interval 30 s (cần backend ở tuần 7 nên giờ chỉ ghi cách đo).	Backend (T45)
t_clear
	Thời điểm dừng stress-ng (hết --timeout 240s hoặc chạy sudo pkill -x stress-ng).	Script kịch bản

Công thức: MTTD = t_firing − t_inject. Nếu không có FIRING (S4), MTTD không áp dụng. t_notify là lúc Backend nhận webhook firing; t_resolved là lúc Backend nhận webhook resolved (hai mốc này hiện chỉ ghi phương pháp đo, bổ sung số liệu khi Backend hỗ trợ ở tuần 7). t_clear là thời điểm dịch vụ/tài nguyên thực tế phục hồi, không chỉ là lúc chạy lệnh khôi phục.
Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Các mốc t_notify và t_resolved sẽ được bổ sung khi Backend hỗ trợ ghi nhận đầy đủ.

Hình 1.2: Prometheus hiển thị cảnh báo HostHighCpu chuyển sang trạng thái FIRING sau khi CPU vượt ngưỡng 80% và duy trì đủ thời gian quy định.

6. Khôi phục (Recovery)

• Phương án 1 – Để tiến trình tự động kết thúc: Lệnh tạo tải ở bước Fault Injection được thiết lập --timeout 240s, do đó stress-ng sẽ tự động kết thúc sau 240 giây. Ghi nhận thời điểm tiến trình thực sự dừng làm t_clear.
• Phương án 2 – Chủ động dừng tiến trình trước thời hạn (thực hiện trên VM1):bash
sudo pkill -x stress-ng
Hãy thận trọng khi sử dụng mã.
Nếu chủ động dừng tiến trình, ghi nhận thời điểm tiến trình thực sự kết thúc làm t_clear; không sử dụng mốc kết thúc tự động dự kiến.
• Kiểm tra sau khôi phục:
	• Kiểm tra CPU trở về mức bình thường, dưới ngưỡng 80%.
	• Xác nhận cảnh báo HostHighCpu trên Prometheus chuyển về trạng thái Inactive sau khi điều kiện cảnh báo không còn thỏa mãn.
	• (Kỳ vọng khi Backend hoàn thiện) Kiểm tra Backend cập nhật trạng thái incident tương ứng sau khi nhận được thông tin cảnh báo đã được giải quyết.

Hình 1.3: Prometheus hiển thị cảnh báo HostHighCpu trở về trạng thái Inactive sau khi dừng tiến trình tạo tải và CPU trở lại bình thường.

2. S3 – Service bị dừng


1. Mục tiêu

• Kiểm tra khả năng phát hiện dịch vụ không hoạt động thông qua Blackbox Exporter và luật cảnh báo EndpointDown.
• Đánh giá thời gian phát hiện sự cố dịch vụ và quan sát ảnh hưởng dây chuyền đến các dịch vụ phụ thuộc.

2. Gây lỗi (Fault Injection)

Lệnh gây lỗi (thực hiện trên VM1):
bash
sudo docker stop n47-demo-app
Hãy thận trọng khi sử dụng mã.
• Chọn dịch vụ demo-app (container n47-demo-app) trên host-01.
• Dừng container n47-demo-app trong thời gian kiểm thử.
• Giữ nguyên các dịch vụ khác, bao gồm demo-web và demo-db, để quan sát ảnh hưởng khi dịch vụ API chính không hoạt động.

3. Ground Truth

• Kiểm tra trạng thái container n47-demo-app bằng Docker và xác nhận container chuyển sang trạng thái Exited.
• Kiểm tra endpoint http://localhost:8000/health của demo-app, xác nhận dịch vụ không phản hồi và kết quả kết nối là HTTP 000.
• Kiểm tra endpoint http://localhost:8081/health của demo-web, xác nhận dịch vụ trả về HTTP 502 Bad Gateway do không thể kết nối đến API của demo-app.
• Ghi nhận thời điểm dừng container và kết quả kiểm tra endpoint theo chuẩn UTC ISO 8601.

Hình 2.1: Terminal thực hiện lệnh dừng container n47-demo-app trên VM1, xác nhận trạng thái container Exited và kết quả kiểm tra HTTP 000 của demo-app, HTTP 502 của demo-web.

4. Kỳ vọng (Expected Result)

Bảng cảnh báo kỳ vọng:

Tên luật cảnh báo	Host / Service	Trạng thái kỳ vọng
EndpointDown
	demo-app – host-01	FIRING sau khi điều kiện được duy trì đủ 30s
EndpointDown
	demo-web – dịch vụ phụ thuộc demo-app	FIRING sau khi điều kiện được duy trì đủ 30s

Kỳ vọng ở tầng Backend: nếu chức năng tương quan được triển khai, gom cảnh báo demo-app và demo-web vào một incident, xác định demo-app là nguyên nhân gốc và demo-web là dịch vụ bị ảnh hưởng. Đây là kỳ vọng thiết kế, chưa được xác nhận do Backend chưa có mã tương quan.

5. Cách đo (Measurement)


Mốc	Định nghĩa & Cách đo	Nguồn ghi
t_inject
	Thời điểm script bắt đầu gây lỗi, ghi ngay trước lệnh gây lỗi (UTC ISO 8601, mili giây, kèm run_id).	Script scenarios/sN_*.sh hoặc công cụ T68
t_firing
	Thời điểm Prometheus chuyển cảnh báo kỳ vọng đầu tiên từ pending sang firing (đã giữ đủ for).	Trường alerts.startsAt trong webhook (sai số tối đa 1 chu kỳ evaluation 15 s)
t_notify
	Thời điểm backend nhận webhook firing đầu tiên của cảnh báo đó, đã gồm group_wait 10 s (cần backend ở tuần 7 nên hiện chỉ ghi cách đo).	Backend /webhook (T45), đồng hồ host-01
t_resolved
	Thời điểm backend nhận webhook status = resolved của cảnh báo đó (send_resolved: true), đã gồm cửa sổ hết điều kiện và group_interval 30 s (cần backend ở tuần 7 nên hiện chỉ ghi cách đo).	Backend (T45)
t_clear
	Thời điểm script gỡ lỗi (khởi động lại container) để làm mốc bắt đầu tính thời gian phục hồi.	Script kịch bản

Công thức: MTTD = t_firing − t_inject. t_notify là lúc Backend nhận webhook firing; t_resolved là lúc Backend nhận webhook resolved (hai mốc này hiện chỉ ghi phương pháp đo, bổ sung số liệu khi Backend hỗ trợ ở tuần 7). t_clear là thời điểm dịch vụ/tài nguyên thực tế phục hồi, không chỉ là lúc chạy lệnh khôi phục.
Ghi chú: Các số liệu trên là kết quả chạy thử ban đầu, chưa phải kết quả nghiệm thu cuối cùng. Các mốc t_notify và t_resolved sẽ được bổ sung khi Backend hỗ trợ ghi nhận đầy đủ.

Hình 2.2: Prometheus phát hiện và kích hoạt cảnh báo EndpointDown cho cả demo-app và demo-web khi các endpoint không truy cập được.

6. Khôi phục (Recovery)

Lệnh khôi phục (thực hiện trên VM1):
bash
sudo docker start n47-demo-app
Hãy thận trọng khi sử dụng mã.
Kiểm tra sau khôi phục:
bash
sudo docker ps -a | grep n47-demo-app
curl -i http://localhost:8000/health
Hãy thận trọng khi sử dụng mã.
• Xác nhận container n47-demo-app chuyển sang trạng thái Up.
• Kiểm tra endpoint /health của demo-app trả về HTTP 200 và nội dung phản hồi dự kiến {"status":"ok","db":"up"}.
• Kiểm tra Blackbox Exporter ghi nhận probe_success = 1 đối với các endpoint đã khôi phục.
• Xác nhận cảnh báo EndpointDown trên Prometheus chuyển về trạng thái Inactive sau khi các endpoint hoạt động bình thường trở lại.
• (Kỳ vọng khi Backend hoàn thiện) Kiểm tra Backend cập nhật trạng thái và đóng incident sau khi các điều kiện đóng incident được đáp ứng.

Hình 2.3: Prometheus hiển thị trạng thái các cảnh báo EndpointDown đã trở về bình thường sau khi khởi động lại demo-app và khôi phục các endpoint.

3. S4 – CPU tăng đột biến trong thời gian ngắn


1. Mục tiêu

• Kiểm tra khả năng hạn chế cảnh báo giả khi CPU tăng đột biến trong thời gian ngắn (dưới 2 phút).
• Đánh giá tác dụng của thuộc tính for: 2m trong luật cảnh báo HostHighCpu.

2. Gây lỗi (Fault Injection)

Lệnh gây lỗi (thực hiện trên VM1):
bash
stress-ng --cpu $(nproc) --cpu-load 90 --timeout 75s
Hãy thận trọng khi sử dụng mã.
• Sử dụng công cụ stress-ng để tạo tải CPU trên host-01, đưa mức sử dụng CPU vượt ngưỡng 80%.
• Chỉ duy trì tải trong 75 giây, ngắn hơn thời gian yêu cầu for: 2m.
• Sau khi hết thời gian, stress-ng tự động dừng và hệ thống tiếp tục theo dõi CPU.

3. Ground Truth
