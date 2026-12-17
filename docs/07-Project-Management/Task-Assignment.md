# Phân công & Tiến độ Công việc (Task Assignment) — IMS (N4.7)

| Mã Task | Nội dung công việc | Phụ trách | Liên kết BRD | Trạng thái | Mốc ngày | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- |
| T-BRD | Tài liệu BRD v1.0 & phân bổ cấu trúc `docs/` | Phạm Tấn Thông / BA | OBJ-01..10 | Hoàn thành (Draft v1.0) | 22/11/2026 | Chờ Mentor/GV duyệt phạm vi, KPI, ngưỡng |
| T09 | Dựng Monitoring Stack Docker Compose & Grafana Dashboard | Nhóm N4.7 | FC-01..15 | Đã merge (`main`) | — |  |
| T14 | Khảo sát bộ dữ liệu công khai (Google Cluster, NAB, Loghub) | Nhóm N4.7 | BR-14, FC-35..38 | Đã merge (`main`) | 24/11/2026 | Chọn NAB dùng chính cho anomaly/false-positive |
| T15-T16 | Đo Baseline sơ bộ 6.5h & đối chiếu tham số cảnh báo | Nhóm N4.7 | FC-19, FC-35 | Đã merge (`main`) | 28/11/2026 | Cần đo đủ 2 host/24h & chốt ngưỡng ở T66 |
| T24-T27 | Demo App 3 tầng (Web-API-DB) trên 2 VM & gắn nhãn Topology | Nhóm N4.7 | FC-02, FC-12, FC-30 | Đã merge (`main`) | — | `host-01` + `host-02` |
| T28 | Khung Backend Python (FastAPI + SQLite) & unit test | Nhóm N4.7 | Mục 8.2 | Đã merge (`main`) | — | Đang có `GET /health` và bảng `meta` |
| T35-T56 | Webhook Alertmanager, lưu alerts & Alert Correlation / RCA / Impact | Nhóm N4.7 | FC-21..26, FC-30..34 | Đang triển khai | — | Module `backend/app/correlation/` |
| T58 | Module Anomaly Detection & tích hợp cảnh báo thực nghiệm | Nhóm N4.7 | FC-35..39 | Kế hoạch (P0 đề xuất) | — | So sánh >= 2 phương pháp |
| T-WD | Self-Monitoring & Independent Watchdog | Nhóm N4.7 | FC-28, FC-29, S8 | Kế hoạch (P0) | — | Chạy ngoài miền lỗi IMS |
| T66-T68 | Chạy thực nghiệm S1–S11, tính KPI & xuất báo cáo | Nhóm N4.7 | FC-40..45 | Kế hoạch (P0) | — | Module `backend/app/experiments/` |
| T-EXT | Hạng mục mở rộng P1/P2 (Auto Discovery, Cloud, ML, AI/Telegram) | Nhóm N4.7 | FC-46..52 | Chờ sau P0 | — | Chỉ làm khi P0 hoàn thành |
