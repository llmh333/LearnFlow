# R12 — Trang giá, thanh toán và quản lý gói

[Tổng quan](payment-sepay.md) · Nhánh dự kiến `phase/r12-checkout` · Sau [R11](phase-r11-sepay.md)

**Mục tiêu** — Người học có thể mua hoặc gia hạn trên một điện thoại, quay về từ ứng dụng
ngân hàng, tải lại trang và xác minh ngày hết hạn mà không phải chuyển lần hai.

## A. Hợp đồng API dự kiến

Dùng ApiPaths.V1, controller trong billing/api/v1, record, ProblemDetail và PageResponse.
Các thao tác gắn với tài khoản dùng Bearer JWT. Tên sau là đề xuất chức năng, chốt đường
dẫn theo quy ước repo khi triển khai.

| Thao tác | Dữ liệu và hành vi |
|---|---|
| Xem giá và quyền | Giá VND khả dụng, phiên bản báo giá, quyền hiện tại, hạn dùng, quyền trial/ưu đãi, lý do bị khóa |
| Tạo đơn | Nhận lựa chọn kỳ, phiên bản báo giá, xác nhận điều khoản và khóa idempotency. Trả mã đơn, giá chốt, thời gian server, hạn, QR và thông tin chuyển khoản |
| Đọc một đơn | Mã, gói, số tiền, trạng thái, thông báo cần kiểm tra, quyền đã cấp. 404 với mã lạ hoặc của tài khoản khác |
| Hủy đơn | Chỉ khi còn chờ. Gọi lặp an toàn, cập nhật trạng thái khi có tranh chấp với webhook |
| Xem lịch sử | Phân trang mới nhất trước, truy cập lại đơn còn hạn, biên nhận từng đơn đã trả |
| Bắt đầu dùng thử | POST xác nhận một lần, trả quyền và hạn thực tế theo R13 |

- [ ] Kiểm tra quyền sở hữu trong mọi truy vấn, giới hạn tần suất tạo đơn và đọc trạng thái.
  Trả lỗi theo trường khi đầu vào sai, 409 khi trạng thái thay đổi, 429 khi vượt giới hạn.
  Phản hồi thanh toán riêng tư dùng Cache-Control: no-store. Kiểm tra service worker và CDN.
- [ ] Biên nhận có mã, số tiền, ngày xác nhận, kỳ được cấp và trạng thái hoàn. Chốt quy trình
  phát hành hóa đơn với bên thu ở R14, hiển thị liên kết hoặc cách yêu cầu nếu áp dụng.

## B. Giao diện mobile-first

- [ ] Trang giá hiển thị số tiền thực thu cho tháng hoặc năm, quyền lợi, điều kiện giữ
  giá và dùng thử, ngày bắt đầu và gia hạn thủ công. Hiện chính sách hoàn, hỗ trợ và
  điều khoản trước khi tạo đơn. Từ trang A2 hoặc AI hết lượt có thể quay lại đúng bài.
- [ ] Trang thanh toán có QR, lưu ảnh, sao chép từng trường, ngân hàng và người nhận.
  Đếm ngược từ giờ server. Mất mạng hoặc ứng dụng ngân hàng mở trên cùng điện thoại thì
  giữ mã đơn để truy vấn lại. Chỉ server quyết định người dùng đã trả tiền.
- [ ] React Query với billingKeys theo tài khoản và mã đơn. Poll mỗi 3–5 giây khi tab
  đang mở và đơn chờ. Dừng khi ẩn, mất mạng hoặc kết thúc. Refetch khi quay lại, khi
  đồng hồ về 0 hoặc người học chọn kiểm tra. Backoff khi lỗi, tuân thủ Retry-After.
- [ ] Khi PAID, làm mới quyền, quota AI, khóa học, Today và tiến độ. Hiện hạn mới và
  nút quay lại học. Xóa cache cá nhân khi đăng xuất. Khi thử lại sau timeout tạo đơn,
  dùng lại khóa của lần gửi trước, kể cả khi refresh.
- [ ] Khi đơn hết hạn/hủy, ẩn QR. Với người đã chuyển, dẫn tới tra cứu và hỗ trợ bằng
  mã đơn. Với người chưa chuyển, cho phép tạo đơn mới. Trạng thái đang đối soát có
  chỉ dẫn chờ và thời hạn hỗ trợ. Tách thông báo lỗi mạng khỏi trạng thái thanh toán.
- [ ] Trang quản lý gói trong hồ sơ hiển thị quyền, hạn, lịch sử, nút gia hạn, cách
  nhận hóa đơn và liên hệ. Sau khi hết hạn vẫn xem được biên nhận và lịch sử.

## C. Nghiệm thu

- [ ] Test hành vi double click, mất response, đổi tài khoản, quyền truy cập đơn, reload,
  tắt tab rồi nhận tiền, hết hạn trong khi quét và thanh toán thành công ở thiết bị khác.
- [ ] Chạy thử mobile và desktop bằng dữ liệu giả. Kiểm tra khả năng dùng bàn phím,
  trình đọc màn hình, sao chép khi ảnh QR không tải được và thông báo trạng thái.
