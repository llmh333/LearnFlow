# R11 — Đơn hàng, VietQR, webhook và đối soát SePay

[Tổng quan và nguồn SePay](payment-sepay.md) · Nhánh dự kiến `phase/r11-sepay` · Sau [R10](phase-r10-subscription.md)

**Mục tiêu** — Một khoản chuyển đúng kích hoạt đúng một kỳ. Có thể truy nguyên từ đơn tới
giao dịch và kỳ được cấp. Dùng VietQR chuyển khoản vào tài khoản VND đã liên kết SePay,
nhận thông báo biến động số dư qua webhook và tra soát qua User API v2.

## A. Dữ liệu và tính nhất quán

| Bảng đề xuất | Dữ liệu và ràng buộc |
|---|---|
| `payment_order` | FK người mua, mã công khai ngẫu nhiên duy nhất, khóa tạo đơn duy nhất theo user, gói, phiên bản giá, số tháng, số tiền nguyên VND dương, định danh bên nhận, môi trường, trạng thái, mốc tạo và hết hạn, phiên bản điều khoản. Index lịch sử user và đơn chờ theo hạn |
| `payment_transaction` | Một dòng cho mỗi biến động tiền vào, kể cả chưa tìm được đơn. Lưu nguồn, môi trường, tài khoản nhận dạng nội bộ, ID webhook, UUID v2 khi có, tham chiếu ngân hàng, chiều, số tiền, thời điểm giao dịch và tiếp nhận, mã trích được, kết quả ghép và lý do. FK đơn khi ghép được |
| `subscription` | FK đơn duy nhất cho mỗi kỳ trả phí. Kiểm tra cùng chủ tài khoản. Kỳ Trial có nguồn cấp riêng |

- [ ] Thêm unique index theo môi trường, nhà cung cấp và từng ID bên ngoài khi có.
  Một đơn có thể nhận nhiều khoản, chỉ một khoản được áp dụng, dùng unique index có điều kiện.
  Lưu lịch sử quyết định xử lý thủ công ở R14. Giới hạn dữ liệu ngân hàng lưu và thời hạn lưu.
- [ ] So khớp giữa hai kênh bằng tài khoản nhận, mã tham chiếu ngân hàng, số tiền, chiều và
  thời điểm đã chuẩn hóa. Webhook dùng id số, API v2 dùng UUID. Kiểm thử cặp dữ liệu thực tế
  của ngân hàng đã chọn. Chỉ gộp khi có căn cứ duy nhất. Nếu thiếu hoặc xung đột, chuyển
  đối soát thủ công. Khóa khi hai kênh đến cùng lúc và kiểm tra lại trước khi thêm bản ghi.
- [ ] Định nghĩa PENDING → PAID, EXPIRED hoặc CANCELLED. NEEDS_REVIEW là trạng thái của khoản
  tiền chưa thể áp dụng. Đơn vẫn có thể nhận khoản đúng sau một khoản sai. PAID → REFUNDED
  khi đã xác minh hoàn toàn bộ. Giữ dấu vết của lần cấp đầu để replay sau hoàn vẫn vô hiệu.

## B. Tạo đơn và QR

- [ ] Lấy user từ JWT, kiểm điều kiện mua và xác định giá từ catalog server. Với cùng khóa
  tạo đơn và tham số, trả lại đơn cũ. Nếu tham số đổi, trả 409. Khi giá thực tế khác báo giá
  người dùng đã thấy, yêu cầu xác nhận giá mới trước khi sinh QR.
- [ ] Tạo mã ngắn, khó đoán, đúng tiền tố đã cấu hình nhận diện trên SePay, ví dụ LF83920165.
  Ràng buộc UNIQUE và thử lại khi va chạm. Chốt giá, kỳ, tài khoản nhận và hạn 15 phút.
  Đề xuất một đơn chờ mỗi user, cho phép tiếp tục hoặc hủy trước khi đổi gói.
- [ ] Tạo VietQR với acc, bank, amount và des đã encode theo tài liệu, chỉ đưa mã đơn vào
  nội dung. Kiểm tra khi quét trên ứng dụng ngân hàng, gồm tên người nhận, số tiền và mã.
  Có phương án sao chép thông tin nếu ảnh lỗi. Tách cấu hình Test và Live.

## C. Nhận webhook

- [ ] Cấu hình trên SePay để nhận tiền vào đúng tài khoản kể cả khoản thiếu mã, JSON qua HTTPS,
  HMAC-SHA256, bật gửi lại khi server trả lỗi. Chỉ miễn Bearer JWT cho đúng POST webhook trong
  SecurityConfig. Ghi ngoại lệ vào quy tắc backend khi triển khai. Giới hạn kích thước payload.
- [ ] Dùng thư viện chuẩn kiểm tra X-SePay-Timestamp (giây Unix, lệch tối đa 300 giây)
  và X-SePay-Signature dạng sha256=hex trên timestamp, dấu chấm và raw body trước parse.
  So sánh constant-time. Sai xác thực trả 401. Tách khóa webhook và token đọc API, giữ tại server.
  Đồng bộ đồng hồ, kiểm thử xoay khóa. Tránh log header, payload, số dư hay thông tin người chuyển.
- [ ] Chuẩn hóa id, gateway, accountNumber, transferType, transferAmount, transactionDate
  (giờ Việt Nam), referenceCode, code và content. Chỉ xử lý tiền vào đúng tài khoản Live
  cho đơn Live. Khi code rỗng chỉ trích một mã nguyên vẹn theo mẫu. Mã mâu thuẫn hoặc
  nhiều mã chuyển hàng đợi kiểm tra. Lọc riêng sự kiện ngoài phạm vi.
- [ ] Trong một transaction DB, ghi hoặc nhận diện giao dịch, khóa và đọc lại đơn, kiểm
  điều kiện, cấp kỳ theo R10, đánh dấu PAID và ghi kết quả. Thống nhất thứ tự khóa với
  thao tác hủy, hết hạn, giữ suất và hoàn tiền. Lỗi giữa chừng rollback toàn bộ.
- [ ] Chỉ xác nhận HTTP 200 với JSON `{"success":true}` sau commit, kể cả bản gửi lại đã xử lý
  hay khoản đã lưu chờ rà soát. Lỗi DB trả 5xx để retry. JSON sai trả 400 và cảnh báo.
  Tách gửi email khỏi transaction. Dùng Test mode kiểm cả timeout, retry và replay.

| Tình huống | Kết quả |
|---|---|
| Đúng mã, tiền, bên nhận và giờ chuyển trong [tạo, hết hạn) | Cấp một kỳ. Dùng giờ giao dịch thay vì giờ webhook đến, chuẩn hóa độ chính xác tới giây |
| Đã đánh dấu EXPIRED nhưng chuyển đúng hạn | Đọc lại lịch sử, cho phép EXPIRED → PAID nếu đủ quyền giá và chưa có đơn thay thế, còn nghi vấn thì rà soát |
| Muộn, thiếu/thừa tiền, đã hủy, sai mã | Lưu lý do, chờ xử lý. Không tự cộng dồn khoản thiếu |
| Cùng ID gửi lại | Trả kết quả đã ghi, cảnh báo nếu nội dung cốt lõi thay đổi |
| Khoản khác cho đơn đã trả | Giữ nguyên kỳ đã cấp, đưa khoản dư vào R14 |
| Webhook đến trong lúc hủy | Khóa đơn, kiểm lại trạng thái. Hủy sau PAID trả 409, tiền tới đơn đã hủy cần rà soát |

## D. Đối soát và tiêu chí nghiệm thu

- [ ] Đề xuất job 15 phút/lần, thêm lượt rà lại 48 giờ gần nhất mỗi đêm. Dùng
  `GET https://userapi.sepay.vn/v2/transactions` với token đọc, lọc tài khoản, khoảng
  thời gian có chồng lấn, thứ tự tăng dần, timestamp_format=iso8601. Đọc đủ trang,
  lưu mốc bền vững sau khi hoàn tất cửa sổ. Cho phép chạy bù khoảng sự cố dài hơn.
- [ ] Dùng chung logic ghép và cấp quyền với webhook. Gọi API ngoài transaction DB,
  giới hạn số lần thử, tăng thời gian chờ với 429/5xx, cảnh báo nếu lỗi xác thực hoặc
  mốc ngừng tiến. Đếm tổng số và số tiền theo ngày, so với sao kê khi có chênh lệch.
- [ ] Testcontainers kiểm hai webhook đồng thời, webhook đua với job, cùng đơn hai khoản,
  mất phản hồi sau commit, lỗi cấp kỳ, thiếu mã, đơn quá hạn, lỗi phân trang và khởi động lại.
  Dùng fixture giả, kiểm số dòng thực tế và hạn Pro cuối. Thử lại trên SePay Test mode,
  ghi khác biệt với Live và bằng chứng đã che dữ liệu.
