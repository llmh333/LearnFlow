# R10 — Quyền Free, Trial, Pro và hạn mức AI

[Tổng quan](payment-sepay.md) · Nhánh dự kiến `phase/r10-subscription`

**Mục tiêu** — Dùng đồng hồ cố định và dữ liệu giả để chứng minh quyền học được cấp,
gia hạn, hết hạn và khôi phục chính xác trước khi kết nối ngân hàng.

## A. Quyền theo tài khoản

- [ ] Tạo module `billing` theo quy ước repo. Một service công khai trả quyền theo user
  và thời điểm. Các module học, AI và nhắc học gọi service này. Tách adapter SePay khỏi
  logic tính kỳ. Tránh phụ thuộc vòng khi ghép thông tin tài khoản, quota và gói.
- [ ] Dùng Flyway, mỗi bảng một migration, lấy phiên bản kế tiếp trên dev khi triển khai.
  Đề xuất `subscription` lưu từng kỳ cấp quyền, FK app_user, loại Trial/Pro, nguồn cấp,
  mốc bắt đầu và kết thúc, trạng thái hiệu lực/thu hồi, mã tham chiếu cấp duy nhất,
  thời điểm tạo. Index theo user và hạn dùng, CHECK kết thúc sau bắt đầu.
  R11 bổ sung liên kết duy nhất tới đơn đã thanh toán cho kỳ trả phí.
- [ ] Tính quyền từ khoảng [bắt đầu, kết thúc), dùng Clock và TIMESTAMPTZ. Mua mới tính
  từ khi xác nhận, gia hạn sớm nối sau hạn cuối còn hiệu lực, kể cả Trial. Khóa theo
  tài khoản ngay cả khi chưa có kỳ nào. Hai đơn hợp lệ đồng thời phải nối tiếp nhau.
  Cộng 1 hoặc 12 tháng lịch theo Asia/Ho_Chi_Minh, giữ giờ và ngày gốc của chuỗi gia hạn,
  kẹp về ngày cuối tháng khi cần. Ví dụ 31/01 → 28/02 → 31/03 trong năm thường.
- [ ] Phân biệt gói hiện tại, kỳ đã trả trước, hạn cuối và quyền A2 ngoại lệ. Lưu căn cứ
  cấp ngoại lệ theo user và khóa nếu chủ dự án giữ A2 cho người cũ. Chốt tiêu chí như đã
  hoàn thành ít nhất một bài A2 trước ngày công bố, lập danh sách một lần, kiểm lại số lượng.
- [ ] Chặn phía server ở cả lộ trình, bài mới, test-out, Today, luyện tập và AI theo unit.
  Thử truy cập bằng ID trực tiếp. Hết Pro giữ tiến độ, thẻ đã tạo và sổ lỗi để ôn tiếp.
  Lọc gợi ý bài bị khóa và cho phép học lại từ vị trí cũ sau khi mua lại.
- [ ] Chốt báo cáo Pro tối thiểu gồm so sánh 4 tuần gần nhất về thời lượng học và điểm
  bốn kỹ năng theo ngôn ngữ. Hiện trạng thái thiếu dữ liệu, giữ báo cáo cơ bản của Free.

## B. Quota tuần D97–D99

- [ ] Chuyển AiUsageService từ tổng theo ngày địa phương sang các cửa sổ 7 × 24 giờ theo
  tài khoản. Mốc gốc là lượt hợp lệ đầu tiên sau khi bật chính sách mới. Lưu mốc và số
  lượt theo cửa sổ trong DB. Giữ lịch sử ngày cũ để tra cứu. Đổi múi giờ, đổi ngôn ngữ
  hoặc đổi gói giữ mốc và số lượt đã dùng.
- [ ] Giữ chỗ trước khi gọi AI, gắn với kỳ và request, giải phóng khi lỗi, chỉ ghi một lần
  khi có câu trả lời hợp lệ, kể cả streaming. Chốt kỳ theo lúc bắt đầu gọi. Xử lý cả hai
  request đầu tiên đồng thời và request vắt qua ranh giới tuần. Không giữ transaction khi
  chờ AI. D97 hiện giữ chỗ trong RAM một instance, chuyển sang cơ chế dùng chung có hạn
  giữ chỗ trước khi chạy nhiều instance.
- [ ] Ví dụ Free đã dùng 24 lượt, lên Pro còn 176. Dùng 45 rồi về Free thì còn 0 tới kỳ mới.
  429 kèm thời điểm reset. Cập nhật phản hồi usage, AiUsageMeter, AiQuotaNotice, mock và
  cảnh báo còn 5 lượt. Chọn mô hình theo quyền từ server, đo chi phí từng loại.
- [ ] Cho phép kiểm thử theo nhóm. Giữ chính sách hiện hành cho người dùng ngoài nhóm đến
  lúc mở bán và đã thông báo. Phân biệt cờ áp dụng hạn mức với cờ nhận đơn mới.

## C. Nghiệm thu

- [ ] Unit test Clock.fixed cho cuối tháng, 29/02, sát hạn, đổi gói giữa tuần và lỗi AI.
- [ ] Integration test khóa đồng thời, cùng tài khoản trên hai thiết bị, người học cũ,
  truy cập bài A2 trực tiếp, hết hạn rồi mua lại. Mock AIProvider, kiểm tra ArchUnit.
- [ ] Đối chiếu số lượt và quyền trả về trên cả ba ngôn ngữ. Lưu bằng chứng vào PR.
