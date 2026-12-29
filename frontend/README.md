# Giao diện giám sát (IMS)

Trang web xem toàn bộ lab ở một chỗ: máy, container, dịch vụ, cảnh báo và sự cố do backend kết luận. Mở http://localhost:8082 trên VM1 (hoặc qua SSH tunnel).

**Chỉ xem.** Trang không ghi, không sửa, không tắt được gì trong hệ thống giám sát: nginx chỉ cho lệnh GET vào đúng các đường dẫn cần đọc (`nginx.conf`). Muốn đổi luật cảnh báo thì sửa file như cũ.

Grafana vẫn là nơi xem dashboard của đề tài. Trang này thêm phần Grafana không có: câu kết luận về sự cố, lý do chọn gốc nghi ngờ, và đường lan của lỗi.

## Chạy

`./scripts/up.sh` đã dựng luôn trang này. Dựng riêng:

```bash
docker compose up -d console
curl -s localhost:8082/healthz      # ra ok
```

Không có bước build và không cài gói nào. Thư mục `public/` được gắn thẳng vào container, nên sửa file xong chỉ cần tải lại trang. Riêng `nginx.conf` thì phải `docker compose restart console`.

## Các trang

| Trang | Trả lời câu hỏi | Chức năng trong SRS |
| --- | --- | --- |
| Tổng quan | Lúc này có chuyện gì không, lỗi bắt đầu từ đâu | FC-13, FC-14, FC-17 |
| Máy chủ | Từng máy đang chịu tải ra sao | FC-12, FC-13 |
| Dịch vụ | Endpoint có trả lời không, container dùng bao nhiêu | FC-14 |
| Số đo | Mọi biểu đồ, lọc theo máy và khoảng thời gian | FC-16 |
| Truy vấn | Gõ PromQL tự do, có câu mẫu và tra tên metric | FC-16 |
| Sự cố | Gốc nghi ngờ, lý do, diễn biến, phạm vi ảnh hưởng | FC-17, FC-31 đến FC-34 |
| Cảnh báo | Đang kích hoạt, lịch sử, các luật và khoảng cách tới ngưỡng | FC-19, FC-20, FC-22 |
| Phụ thuộc | Dịch vụ nào ở đâu, hỏng thì kéo theo ai | FC-18 |
| Tự giám sát | Cảnh báo có đi được tới nơi không, nguồn nào mất số đo | FC-15, FC-28, FC-29 |

Máy, khoảng thời gian và câu truy vấn nằm trên URL, nên gửi link là người khác mở ra đúng màn hình đó.

## Quy tắc phải giữ khi sửa

Các quy tắc này lấy từ SRS và có test đi kèm.

- **Thiếu số thì hiện "–", không hiện 0** (BRL-03-01, BRL-11-01). Đoạn thiếu trên biểu đồ để trống, không nối qua (BRL-16-01).
- **Số cũ không được trông như số mới** (FC-11). Mất nguồn thì làm mờ và nói rõ; mất Prometheus thì không bao giờ báo "Không có sự cố" (BRL-15-01).
- **Không tự kết luận.** Gốc, ảnh hưởng, độ tin cậy lấy nguyên từ backend; trang chỉ viết thành câu và luôn gọi là "nghi ngờ" (BRL-17-01). Cạnh phụ thuộc chỉ lấy từ `infra/topology.yml` (BRL-18-01).
- **Không trộn các máy** (BRL-13-01). Mỗi máy giữ một màu ở mọi trang. Đỏ và vàng chỉ dùng khi có vấn đề.
- **Ngưỡng lấy từ luật đang chạy**, không chép lại vào giao diện.

Một chỗ khác Grafana: khi container dừng, cAdvisor để lại số RAM cuối cùng trong Prometheus thêm 5 phút. Trang này bỏ mẫu cũ hơn 60 giây nên đường ngắt sớm hơn trên Grafana.

## Cấu trúc

```text
frontend/
  nginx.conf          phục vụ file tĩnh, chuyển tiếp API (chỉ GET)
  public/
    css/              tokens.css: màu và chữ; layout.css: khung; components.css: thành phần
    js/catalog.js     toàn bộ PromQL của giao diện
    js/api.js         gọi Prometheus, Alertmanager, backend, Watchdog
    js/model.js       suy ra trạng thái, viết câu kết luận (hàm thuần, có test)
    js/live.js        trạng thái chung, đọc lại mỗi 5 giây
    js/charts/        biểu đồ tự vẽ bằng SVG
    js/ui/            thành phần dùng chung
    js/pages/         mỗi trang một file
  tests/              node --test, không cần thư viện
```

## Sửa ở đâu

| Muốn | Sửa |
| --- | --- |
| Thêm biểu đồ | Thêm một mục vào `CHARTS` trong `js/catalog.js`. Trang Số đo và ô tìm nhanh tự có |
| Đổi màu, đổi chữ | `css/tokens.css` |
| Thêm luật cảnh báo | Tên tiếng Việt trong `ALERT_TITLES` (`js/model.js`), câu giải thích trong `RULE_WORDS` (`js/pages/alerts.js`). Quên bước đầu thì test báo |
| Thêm máy hoặc dịch vụ | Không phải sửa giao diện. Khai trong `infra/topology.yml` và `infra/prometheus/prometheus.yml` |
| Thêm trang | Tạo file trong `js/pages/`, thêm vào `ROUTES` và `NAV` trong `js/main.js` |

## Test

```bash
node --test frontend/tests/*.test.mjs
```

`config.test.mjs` so giao diện với cấu hình thật: chu kỳ scrape, thời gian lưu, tên luật, bộ lọc ổ đĩa, và nginx không mở đường ghi nào. Đổi cấu hình mà quên giao diện thì CI báo.

## Giới hạn

- Không có đăng nhập. Cổng 8082 chỉ mở trên `127.0.0.1` của VM1; không mở ra mạng ngoài.
- Không có log, trace, profile: lab chưa thu các loại dữ liệu này.
- Cần trình duyệt mới: Chrome hoặc Edge 116, Firefox 124, Safari 17.4 trở lên. Mới thử trên Chrome.
- Hiện 100 sự cố và 300 đợt cảnh báo gần nhất. Cũ hơn thì gọi API của backend.
- Mốc thời gian theo đồng hồ VM1 (cảnh báo) và VM2 (nhật ký Watchdog). Số ở trang Sự cố là của một lượt, không thay cho kết quả đo MTTD.

Cách bố trí tham khảo Netdata; mã nguồn, hình vẽ và bảng màu làm riêng cho đề tài. Phông chữ Archivo dùng giấy phép SIL OFL 1.1 (`public/fonts/OFL.txt`).
