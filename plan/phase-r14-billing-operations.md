# R14 — Vận hành thanh toán và mở bán

[Tổng quan](payment-sepay.md) · Nhánh dự kiến `phase/r14-billing-operations` · Sau [R13](phase-r13-renewal.md)

**Mục tiêu** — Có thể tìm một khoản tiền, giải thích quyền đã cấp, xử lý sai lệch và
khôi phục hệ thống sau sự cố. Mở bán khi các điều kiện bên dưới có bằng chứng.

## A. Màn hình quản trị và đối soát

- [ ] Chốt cơ chế cấp và thu hồi quyền quản trị với chủ dự án. Phân biệt quyền xem và
  xử lý tài chính. Backend từ chối mặc định, kiểm ở từng thao tác, yêu cầu xác nhận lại
  danh tính khi hoàn hoặc điều chỉnh. Test 401, 403 và truy cập chéo tài khoản.
- [ ] Tra cứu theo mã đơn, mã giao dịch, ngày và trạng thái. Hiện timeline đơn, thời điểm
  tiền vào, lần cấp quyền, điều chỉnh và hoàn. Che dữ liệu ngân hàng. Giới hạn xuất dữ liệu.
- [ ] Hàng đợi ưu tiên khoản chưa khớp, sai tiền, chuyển muộn, chuyển hai lần, đơn PAID
  thiếu quyền hoặc có quyền trả phí thiếu giao dịch. Hiện thời gian chờ, người phụ trách,
  lý do và bước tiếp theo. Cho chạy lại đối soát trên khoảng ngày giới hạn.
- [ ] Mỗi xử lý thủ công có lý do, bằng chứng, người thực hiện, trạng thái trước/sau,
  thời gian từ Clock và khóa chống lặp. Ghi nhật ký chỉ thêm. Chỉ ghép khi xác minh đủ
  bên nhận, tham chiếu ngân hàng, số tiền và chủ đơn. Dùng chung dịch vụ cấp kỳ R11.
- [ ] Theo dõi hằng ngày theo Asia/Ho_Chi_Minh. Đối chiếu số khoản và tổng tiền vào với
  sao kê, tách tiền đã ghép và đang chờ. Báo cáo tiền thu, hoàn đã xác nhận, phí, tiền
  thu ròng, số user Pro, chuyển đổi Trial, gia hạn và chi phí AI. Tách khoản thu năm
  khỏi chỉ số doanh thu tháng quy đổi. Cảnh báo khi đối soát chậm, lệch tổng hoặc PAID
  thiếu kỳ. Dùng mã tham chiếu nội bộ trong cảnh báo.

## B. Hoàn tiền

- [ ] Đề xuất bản đầu hỗ trợ hoàn toàn bộ một giao dịch qua ngân hàng do người có quyền
  thực hiện. Công bố điều kiện, kênh liên hệ, thời hạn phản hồi và xử lý khoản dư trước bán.
- [ ] Ghi yêu cầu hoàn gắn với giao dịch gốc, trạng thái tiếp nhận → duyệt/từ chối →
  chờ xác nhận chuyển tiền → đã hoàn. Khóa yêu cầu đang xử lý và giới hạn tổng hoàn
  theo tiền thực nhận. Xác minh người nhận theo chứng từ ngân hàng. Nếu mất phản hồi,
  tra sao kê trước khi thực hiện lại.
- [ ] Chỉ chốt hoàn sau khi kiểm tra tiền ra và lưu tham chiếu duy nhất. Hoàn khoản dư
  chưa cấp quyền giữ nguyên gói. Với đơn đã cấp, đánh dấu REFUNDED và thu hồi phần quyền
  còn lại của đúng kỳ đó trong một transaction. Nếu còn kỳ trả trước, đề xuất dồn kỳ sau
  về mốc kết thúc quyền hợp lệ gần nhất, sớm nhất là hiện tại, bảo toàn thời lượng đã mua.
  Xem trước ngày hết hạn mới, ghi vết điều chỉnh, giữ lịch sử học và thông báo kết quả.
- [ ] Kiểm thử hoàn hai lần, hoàn trước ngày bắt đầu, kỳ đang chạy, kỳ đã hết, hoàn khoản
  dư, còn kỳ kế tiếp, webhook phát lại sau hoàn và tranh chấp với gia hạn mới.

## C. Điều kiện mở bán

- [ ] Theo [D93 và checklist sản phẩm](product-english-paid.md), có xác nhận giáo viên
  hoặc người bản ngữ duyệt A1/A2. Đo giữ chân ngày 7/30, mời 10–20 người thử 2–4 tuần,
  kiểm mức dùng 30 lượt/tuần và mức sẵn lòng trả 59.000đ. Đo token thực, chốt mô hình,
  ngân sách, trần chi phí và mức dịch vụ AI chịu được tải.
- [ ] Chốt đơn vị thu, tài khoản VND, phí, quy trình hóa đơn, hoàn tiền, kênh hỗ trợ,
  điều khoản và chính sách riêng tư. Ghi phiên bản điều khoản người mua đã chấp nhận.
  Chốt chính sách A2 cũ, thông báo trước thay đổi quyền và quota.
- [ ] Kiểm tra uptime, backup, phục hồi DB vào môi trường cô lập và đối soát lại khoảng
  bị mất. Tách khóa Test/Live, xác minh route webhook qua proxy, đồng hồ và retry.
  Chạy diễn tập SePay Test mode gồm replay, webhook mất, sai tiền và khôi phục sau lỗi.
- [ ] Chạy cổng repo trước PR/đóng phase theo AGENTS.md, gồm Maven verify, frontend
  format:check, lint, build và test. Mock AI, ngân hàng và email trong CI. Lưu bằng chứng
  cho từng luồng chính và ghi kết quả chưa xác minh.

## D. Phát hành và phục hồi

1. Đưa schema tương thích ngược và chức năng đang tắt qua PR vào dev. Kiểm tra phiên bản
   client cũ, test migration trên dữ liệu giả và các luồng Nhật, Anh, Trung.
2. Release dev → main sau khi CI và duyệt đạt yêu cầu. Bật nhận webhook và đối soát trước.
   Khi chủ dự án cho phép thử tiền thật, mở cho nhóm nội bộ, xác minh một đơn từ quét QR
   tới quyền, biên nhận, sao kê và quy trình hoàn. Ghi rõ người trực và cách liên hệ.
3. Mở dần theo nhóm, chỉ đổi quota và khóa A2 khi nhóm đó mua được Pro. Kiểm tra lịch sử,
   số đơn chờ, tiền chưa khớp và lỗi AI sau giờ đầu, ngày đầu và cuối tuần đầu tiên.
4. Nếu sai giá, cấp trùng, lộ quyền hoặc đối soát sai, tắt tạo đơn và Trial mới. Giữ
   tra cứu, nhận tiền của QR còn hạn và đối soát. Khi nghi ngờ tính đúng đắn của cấp quyền,
   lưu giao dịch chờ kiểm tra, dừng cấp tự động và thông báo cho người đã chuyển.
5. Quay về phiên bản tương thích schema hoặc sửa qua PR. Sau khi phục hồi, đối soát từ
   mốc tốt cuối, kiểm từng khoản đã trả với kỳ được cấp, sửa qua thao tác có nhật ký.
   Chỉ mở lại khi chênh lệch đã giải thích được và ca gây lỗi đã kiểm tra lại.

- [ ] Gắn link PR, CI, kết quả diễn tập và biên bản quyết định mở bán đã loại dữ liệu
  cá nhân. Cập nhật decision log và checklist theo quy trình repo.
