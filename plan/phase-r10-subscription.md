# Phase R10 — Gói Pro: quyền học và hạn mức AI

> Liên quan: D97–D99, D109, D119, D125 trong `plan/2026-11-17-japanese-learning-path-refactor.md`;
> `plan/pre-payment-checklist.md`.
> Mục tiêu: hệ thống biết mỗi tài khoản đang ở gói nào, được học bài nào, còn bao nhiêu lượt AI. Đủ để bán bằng tay cho
> 10 người đầu tiên. **Chưa có thanh toán tự động** (SePay để R11 trở đi).
> Xong khi: đặt ngày mở bán thì tài khoản miễn phí dừng đúng ranh giới, gọi thẳng API cũng không vào được bài thuộc gói;
> chưa đặt ngày thì không ai thấy gì đổi.

## Phần miễn phí và phần thuộc gói

| Khoá | Miễn phí | Giữ miễn phí cả khoá nếu trước ngày mở bán đã xong |
|---|---|---|
| Kana | Toàn bộ | – |
| Tiếng Anh A1 | Unit 1–5 (24/49 bài) | 25 bài (quá nửa) |
| Tiếng Anh A2 | Không | **1 bài** (đang học A2) |
| Tiếng Nhật N5 | Unit 0–12 (49/99 bài) | 50 bài (quá nửa) |
| Tiếng Nhật N4 | Không | 43 bài (quá nửa) |
| HSK 1 | Unit 0–5 (18/40 bài, D128) | 21 bài (quá nửa) |

- Bảng này nằm ở `app.billing.courses` trong `application.yml`. Khoá không có trong bảng thì miễn phí.
- Mốc giữ quyền là **số bài cố định**, tính theo khoá ngày 2026-12-31: thêm bài về sau không làm ai mất quyền.
  Riêng HSK 1 chủ dự án đổi từ 12 lên 21 cùng ngày (D128), khi chưa mở bán.
- "Đã xong" gồm cả bài bỏ qua nhờ bài kiểm tra.

## Luật

- **Khoá bài ở máy chủ.** Bài thuộc gói có trạng thái `PRO`: mở bài, hoàn thành bài, kiểm tra bỏ qua chương đều trả 403.
  Kiểm tra bỏ qua cả khoá chỉ hỏi và chỉ bỏ qua phần đang được học; khoá không còn bài nào được học thì trả 403.
- **Hết gói:** bài đã xong vẫn mở lại được, thẻ ôn, sổ lỗi và luyện tập giữ nguyên. Chỉ khoá bài chưa học.
- **Hạn mức AI:** miễn phí 30, Pro 200 lượt mỗi 7×24 giờ. Khoảng 7 ngày của mỗi người bắt đầu từ câu trả lời hợp lệ đầu
  tiên. Đổi gói giữa tuần thì giữ số lượt đã dùng, chỉ đổi trần. Vẫn chỉ trừ khi AI trả lời hợp lệ (D97).
- **Bật tắt:** `BILLING_STARTS_AT` là thời điểm mở bán, để trống là tắt. `BILLING_TEST_USER_IDS` áp dụng luật ngay cho vài
  tài khoản thử. Khi tắt, AI vẫn tính theo ngày như hiện nay.
- **Mở gói bằng tay:** ở trang quản trị (R15, thay `scripts/grant-pro.sql`), tính theo tháng dương lịch giờ Việt Nam. Gia hạn sớm thì nối vào cuối kỳ
  đang dùng. Một mã giao dịch chỉ dùng được một lần.

## Checklist

Đã lên trang thật ngày 2026-12-31 (#250, #251), luật gói đang tắt.

- [x] V71 bảng `subscription`, V72 bảng `ai_usage_week`.
- [x] Module `billing`: gói của tài khoản, giới hạn của khoá, hạn mức AI; `GET /api/v1/billing/plan`.
- [x] Khoá bài trong `LearningService`, Hôm nay, vị trí học gửi cho AI.
- [x] Hạn mức AI theo tuần, 429 nói thời điểm có lại lượt.
- [x] `scripts/grant-pro.sql` (đã bỏ ở R15)
- [x] Giao diện: nhãn "Gói Pro" trên bài, thông báo hết phần miễn phí, gói ở trang Cá nhân, lượt AI theo tuần.
- [x] Kiểm thử: ranh giới gói, gọi thẳng API, giữ quyền, hết gói, đổi gói giữa tuần, gia hạn cuối tháng.

## Không làm trong R10

- Thanh toán, trang giá, dùng thử 7 ngày, gói năm tính riêng: để R11 trở đi. Gói năm bán tay bằng cách mở 12 tháng.
- Mô hình AI mạnh hơn cho Pro (D90): chủ dự án đã chọn một mô hình chung.
- Sổ ngữ pháp và từ điển vẫn mở cho mọi người như trước, gồm cả mục thuộc phần trả phí.

## Việc của chủ dự án trước khi đặt ngày mở bán

- [ ] Các mục 🔴 còn mở trong `plan/pre-payment-checklist.md`.
- [ ] Báo trước cho người dùng hiện tại: phần nào thành trả phí, ai được giữ miễn phí, AI chuyển sang tính theo tuần.
