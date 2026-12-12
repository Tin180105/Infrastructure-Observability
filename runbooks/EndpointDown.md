Runbook: EndpointDown


1. Ý nghĩa cảnh báo

Endpoint /health của dịch vụ trên host-01 (demo-app tại http://localhost:8000/health hoặc demo-web tại http://localhost:8081/health) không phản hồi (probe_success == 0) trong for: 30s. Probe /metrics hiện chưa triển khai.
(Kỳ vọng khi Backend hoàn thiện) Nếu demo-db sập, bộ tương quan sẽ gom các cảnh báo liên quan thành 1 incident với gốc là service:demo-db.

2. Kiểm tra nhanh (Triage)

• Lưu ý: GET /incidents hiện chưa triển khai, nên kiểm tra trực tiếp trên VM1 và VM2.
• Phân biệt cảnh báo giả: đối chiếu curl -s http://localhost:8000/health, top, free -h, trạng thái container bằng sudo docker ps -a và thời gian giữ for: 30s (nếu lỗi thoáng qua dưới 30 giây và probe_success đã về 1 thì không xử lý như sự cố kéo dài).
• Kiểm tra container và log trên VM1 (host-01):bash
sudo docker ps -a | grep -E "n47-demo-app|n47-demo-web"
curl -i http://localhost:8000/health
curl -i http://localhost:8081/health
sudo docker logs --tail 100 n47-demo-app
Hãy thận trọng khi sử dụng mã.
• Nếu /health báo 503 ("db":"down"), kiểm tra n47-demo-db trên VM2 (host-02):bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml ps
sudo docker logs --tail 100 n47-demo-db
Hãy thận trọng khi sử dụng mã.

3. Các bước xử lý (Mitigation)

• Khởi động lại service gốc trước:
	• Nếu lỗi từ demo-db, chạy trên VM2 (host-02):bash
sudo docker compose --project-directory . -f infra/host2/docker-compose.host2.yml up -d --force-recreate demo-db
Hãy thận trọng khi sử dụng mã.
	• Nếu lỗi từ demo-app hoặc demo-web, chạy trên VM1 (host-01):bash
sudo docker compose up -d --force-recreate demo-app
sudo docker compose up -d --force-recreate demo-web
Hãy thận trọng khi sử dụng mã.
• Nếu cảnh báo ở trạng thái flapping (chập chờn), kiểm tra lỗi crash loop hoặc cấu hình kết nối database (DEMO_DB_HOST, DEMO_DB_PASSWORD trong .env).

4. Liên hệ (Escalation)

• Nhóm phụ trách: Application / Backend
