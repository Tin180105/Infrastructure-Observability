# Runbook: Lỗi của chính stack giám sát

VM2 (host-02) chạy `n47-watchdog`, nhận cảnh báo `Watchdog` từ Alertmanager mỗi phút.

## 1. Xem trạng thái

Trên VM2:

```bash
docker logs --tail 20 n47-watchdog
curl -s localhost:9099/status
```

## 2. Ý nghĩa và cách xử lý

| Dấu hiệu | Nghĩa là | Xử lý trên VM1 |
| --- | --- | --- |
| `STACK_DOWN`, "Prometheus ngừng gửi Watchdog" | Alertmanager còn sống, Prometheus đã dừng | `docker compose ps prometheus`, xem log, `docker compose start prometheus` |
| `STACK_DOWN`, "không nhận Watchdog trong ... giây" | Alertmanager dừng, VM1 tắt hoặc mất mạng giữa hai VM | `ping` VM1; `docker compose ps alertmanager`, `docker compose start alertmanager` |
| `EndpointDown` (backend) | Backend dừng, cảnh báo không được lưu | `docker compose logs backend`, `docker compose start backend` |
| `AlertmanagerNotificationsFailed` | Alertmanager không gửi được tới backend hoặc VM2 | `docker compose logs alertmanager`, tìm "Notify" |
| `PrometheusNotificationErrors` | Prometheus không gửi được tới Alertmanager | Kiểm Alertmanager như trên |
| `PrometheusTargetMissing` | Một job không còn target nào | Kiểm `scrape_configs` trong `prometheus.yml` |
| `StackConfigReloadFailed` | File cấu hình mới bị lỗi | `promtool check config` hoặc `amtool check-config` |

## 3. Phân biệt cảnh báo giả

- `Watchdog` luôn firing là **bình thường**. Chỉ khi nó mất mới là lỗi.
- Vừa khởi động lại stack hoặc `n47-watchdog`: chờ 3 phút rồi mới kết luận.
- `STACK_DOWN` mà Prometheus và Alertmanager đều chạy tốt: kiểm mạng giữa hai VM và `DEMO_DB_HOST` trong `.env`.

## 4. Giới hạn

- Nếu VM2 tắt thì không ai canh watchdog; Alertmanager báo `AlertmanagerNotificationsFailed` về backend.
- Kênh báo là log trên VM2, chưa gửi email hay tin nhắn cho người trực.
