# Việc cần làm trước khi thu tiền (2026-12-28)

> Rút từ `plan/2026-12-28-product-review.md`. 🔴 phải xong trước khi viết phần thanh toán, 🟡 phải xong trước đồng
> tiền đầu tiên.

## Việc của chủ dự án

- [ ] 1. 🔴 Chọn khoá quảng bá trước. Một gói mở tất cả các khoá (D109). Đề xuất quảng bá: tiếng Nhật N5.
- [x] 2. 🔴 Chọn gói theo tháng hay theo kỳ thi: **theo tháng** (D109).
- [x] 3. 🔴 Chọn phần miễn phí và phần trả phí: nửa đầu A1, HSK 1, N5 và toàn bộ Kana miễn phí (D109).
  Riêng N5 đã chốt lại: miễn phí hết chương 12, tức 49/95 bài (D119).
- [x] 4. 🔴 Người đã học quá nửa một khoá có giữ quyền không: **có**, với khoá đó (D109). Người đang học A2 cũng được giữ A2,
  dù chưa quá nửa (D125).
- [ ] 5. 🔴 Ai đứng tên bán: cá nhân, hộ kinh doanh hay công ty.
- [ ] 12b. 🔴 Lập nhóm Zalo hoặc Facebook, rồi điền `COMMUNITY_URL` trong `frontend/src/lib/site.ts`.
- [ ] 15. 🟡 Thuê giáo viên hoặc người bản ngữ duyệt nội dung. Mọi lần duyệt tới nay đều do AI làm.
- [ ] 21b. 🔴 Tạo khoá thông báo đẩy bằng `node scripts/generate-vapid-keys.mjs` rồi đặt vào môi trường máy chủ.
- [ ] 23. 🔴 Chuyển Groq sang gói trả phí và đặt trần chi.
- [ ] 25. 🟡 Thử trên điện thoại thật: đăng ký, học, nghe, nói, nhận thông báo.
- [ ] 27b. 🔴 Đọc và duyệt trang Quyền riêng tư và Điều khoản; nên nhờ người có chuyên môn pháp lý xem.
- [ ] 30. 🟡 Hỏi người có chuyên môn về thuế và nghĩa vụ của website có thu tiền.
- [ ] 31. 🟡 Lập email hỗ trợ, điền `SUPPORT_EMAIL` trong `frontend/src/lib/site.ts`.
- [ ] 32. 🔴 Mời 20 người dùng thử, phỏng vấn ít nhất 8 người. Sau 48–72 giờ cho làm lại
  "Nhiệm vụ cuối chương" (D115) mà không xem câu mẫu, để biết họ nhớ được gì.
- [ ] 33. 🔴 100 người, giữ chân ngày 1/7/30 đạt 35% / 15% / 8%.
- [ ] 34. 🔴 10 người trả tiền thật, thu và kích hoạt bằng tay.

## Đã xong và đã lên trang thật (2026-12-28)

- [x] 6. 🔴 Trang giới thiệu tiếng Việt và ảnh chia sẻ (#205).
- [x] 7. 🔴 Học thử không cần tài khoản (#205).
- [x] 8. 🔴 Giao diện tiếng Việt (#205, #207).
- [x] 9. 🔴 Onboarding 3 bước, bỏ lời hứa "tùy biến riêng" (#207).
- [x] 10. 🟡 Xác minh email (#209). Đăng nhập Google chưa làm: cần client ID từ tài khoản Google của chủ dự án.
- [x] 11. 🔴 Số liệu đăng ký, xong bài 1, giữ chân: `scripts/metrics.sql`.
- [x] 12. 🔴 Nút gửi góp ý (#206).
- [x] 13. 🔴 Đo token thật mỗi lượt AI (#206). Có số sau khi chạy thật vài ngày, xem mục 5 của `scripts/metrics.sql`.
- [x] 14. 🔴 Điểm thấp thì gợi ý học lại, không chúc mừng (#207).
- [x] 16. 🟡 Kiểm tra giấy phép dữ liệu: `plan/data-licences.md`. Việc còn lại xem trong đó (D110).
- [x] 18. 🟡 Dạy đủ 103 chữ Hán N5 (#210).
- [x] 21. 🔴 Thông báo đẩy nhắc học, hỏi sau bài đầu tiên (#208).
- [x] 22. 🟡 Kéo người nghỉ học quay lại bằng buổi ôn ngắn (#208).
- [ ] 26. 🟡 Script thử khôi phục bản sao lưu: `scripts/restore-check.sh`. Cần chạy trên máy chủ.
- [x] 27. 🔴 Trang Quyền riêng tư (#205).
- [x] 28. 🔴 Tự xoá tài khoản (#206).
- [x] 29. 🟡 Trang Điều khoản (#205). Phần huỷ gói còn là bản nháp ở cuối tệp này.

## Đã có sẵn

- [x] 24. 🟡 Hiện số lượt AI còn lại, đổi màu khi đã dùng 80%.

## Chưa làm, chờ quyết định

- 17\. 🟡 Âm thanh tạo sẵn: chủ dự án chưa cần (2026-12-28); app dùng giọng tốt nhất của trình duyệt (D108).
- [x] 19. 🟡 Tăng từ N5 từ 193 lên 820: danh sách mới (D111), 55 bài dạy ở unit 11–19 (D112). Chưa có người biết tiếng Nhật duyệt.
- [x] 20. 🟡 Đề thi thử N5: một đề 67 câu (D127, #264). Chưa có người biết tiếng Nhật duyệt.

## Xem số liệu và thử khôi phục

```bash
docker exec -i learnflow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < /opt/learnflow/scripts/metrics.sql
/opt/learnflow/scripts/restore-check.sh
```

`metrics.sql` chỉ đọc. `restore-check.sh` nạp bản sao lưu mới nhất vào một container tạm rồi xoá đi, không đụng vào
cơ sở dữ liệu thật.

## Bản nháp chính sách huỷ gói

Chưa đưa lên trang. Theo D109: huỷ gói thì không hoàn tiền. Đoạn "lỗi thuộc về chúng tôi" là đề xuất thêm, chủ dự án
chưa duyệt. Nhờ người có chuyên môn pháp lý xem trước khi dùng.

> **Huỷ gói.** Gói không tự gia hạn và không tự trừ tiền. Khi bạn huỷ, LearnFlow không hoàn lại tiền của tháng đã trả;
> bạn vẫn dùng gói tới hết tháng đó. Tiến độ học của bạn được giữ nguyên.
>
> **Khi lỗi thuộc về chúng tôi** (bạn đã chuyển tiền mà gói không mở được, hoặc chuyển trùng hai lần), LearnFlow mở gói
> hoặc trả lại khoản đó. Gửi email đăng ký và mã giao dịch tới email hỗ trợ.
