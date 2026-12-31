# R13 — Dùng thử, giá nhóm đầu và gia hạn

[Tổng quan](payment-sepay.md) · Nhánh dự kiến `phase/r13-renewal` · Sau [R12](phase-r12-checkout.md)

Các quy tắc xử lý ngoại lệ dưới đây là đề xuất để chủ dự án duyệt trước khi công bố giá.

## A. Trial bảy ngày

- [ ] Cho tài khoản chưa có Trial hoặc kỳ trả phí chủ động bắt đầu sau khi xem ngày hết
  hạn. Một Trial duy nhất theo user, có unique index trong DB. Thử lại cùng yêu cầu trả
  về kỳ cũ. Trial kéo dài 168 giờ, không yêu cầu thẻ, tự về Free nếu chưa mua.
- [ ] Trial hưởng quyền Pro với hạn mức tuần hiện tại. Theo dõi chi phí AI theo nhóm,
  giới hạn tần suất đăng ký và cho phép đóng nhận Trial mới khi cần.
- [ ] Mua khi đang dùng thử thì bắt đầu kỳ trả phí sau Trial. Hủy một đơn chưa thanh
  toán giữ nguyên hạn Trial. Trial không chiếm suất ưu đãi.

## B. Early Bird

- [ ] Đề xuất 50 suất cho tài khoản đầu tiên mua Pro tháng. Lưu suất theo chiến dịch,
  mỗi suất có một chủ tại một thời điểm. Ghi mã đơn giữ chỗ, thời hạn, thời điểm xác nhận
  và lịch sử. Phân biệt suất trống, đang giữ, đã cấp và đã mất quyền gia hạn giá cũ.
- [ ] Cấp suất bằng khóa DB trong transaction tạo đơn, giữ 15 phút theo đơn. Hai người
  cùng xin suất cuối chỉ một người thấy QR 49.000đ. Người còn lại xác nhận lại trước
  khi tạo đơn giá 59.000đ. Mỗi user chỉ giữ một suất. Giải phóng chỗ khi hủy hoặc hết
  hạn sau lần đối soát bao phủ thời điểm hết hạn. Có giới hạn tạo đơn giữ chỗ liên tiếp.
- [ ] Khi nhận tiền đúng, gắn quyền 49.000đ với tài khoản. Gia hạn tháng trước hạn tiếp tục
  giá này. Đề xuất chuyển sang năm hoặc gia hạn trễ sẽ mất giá cũ, báo trước khi xác nhận.
  Suất đã bán tính vào giới hạn trọn chiến dịch, kể cả người mua ngừng gia hạn.
- [ ] Xét tính liên tục theo giờ chuyển tiền. Nếu chuyển đúng hạn nhưng webhook muộn
  và suất đã cấp cho người khác, chuyển kiểm tra thủ công. Không tự thu thêm. Ghi rõ
  phương án giữ giá hoặc hoàn tiền với người học trước khi xử lý.
- [ ] Khóa chặt giá đã báo, kể cả khi bảng giá đổi giữa phiên thanh toán. Đơn Early Bird
  gia hạn gần sát hạn Pro phải ghi rõ mốc cuối giữ giá, giới hạn thời gian QR tương ứng.

## C. Nhắc gia hạn

- [ ] Dùng hạ tầng gửi thư sẵn có, tách tùy chọn nhận nhắc gia hạn khỏi nhắc học D80.
  Đề xuất gửi trước 3 ngày và 1 ngày theo ngày địa phương, ghi hạn chính xác kèm múi giờ.
  Link về trang quản lý gói yêu cầu đăng nhập. Chỉ tạo QR khi người dùng xác nhận gia hạn.
- [ ] Lưu lịch gửi bền vững với khóa duy nhất theo user, mốc hết hạn và loại thư.
  Đọc lại hạn trước gửi, bỏ lịch cũ nếu đã gia hạn, hoàn tiền hoặc tắt nhắc. Gửi ngoài
  transaction, giới hạn retry, lưu lỗi đã rút gọn. Gửi biên nhận sau commit độc lập với
  tùy chọn nhắc. Sự cố email không làm mất quyền đã mua.
- [ ] Khi hết hạn, quyền Free có hiệu lực ngay cả khi scheduler trễ. Làm mới UI ở lần
  quay lại app, hiển thị lịch sử và cách mua lại.

## D. Nghiệm thu

- [ ] Clock.fixed cho lúc bắt đầu, cuối Trial và đúng hạn Pro. Kiểm tra hai lần bấm
  Trial, thanh toán trong Trial, đổi tháng sang năm và gia hạn sớm nhiều lần.
- [ ] Test cạnh tranh suất 50, webhook trễ, đổi giá khi đơn còn hiệu lực, đổi timezone,
  job chạy lặp và lỗi mail. Đối chiếu số suất đã bán và giá thật trên biên nhận.
