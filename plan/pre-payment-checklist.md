# Việc cần làm trước khi thu tiền (2026-12-28)

> Rút từ `plan/2026-12-28-product-review.md`. 🔴 phải xong trước khi viết phần thanh toán, 🟡 phải xong trước đồng
> tiền đầu tiên. "Chờ merge" nghĩa là đã có PR nhưng chưa vào `dev`; merge xong mới tick.

## Việc của chủ dự án

- [ ] 1. 🔴 Chọn khoá bán trước. Đề xuất: tiếng Nhật N5.
- [ ] 2. 🔴 Chọn gói theo tháng hay theo kỳ thi. Đề xuất: theo kỳ thi, vì chuyển khoản không tự gia hạn.
- [ ] 3. 🔴 Chọn phần miễn phí và phần trả phí.
- [ ] 4. 🔴 Người đang học A2 miễn phí có giữ quyền không.
- [ ] 5. 🔴 Ai đứng tên bán: cá nhân, hộ kinh doanh hay công ty.
- [ ] 12b. 🔴 Lập nhóm Zalo hoặc Facebook, rồi điền `COMMUNITY_URL` trong `frontend/src/lib/site.ts`.
- [ ] 15. 🟡 Thuê giáo viên hoặc người bản ngữ duyệt nội dung. Mọi lần duyệt tới nay đều do AI làm.
- [ ] 21b. 🔴 Tạo khoá thông báo đẩy bằng `node scripts/generate-vapid-keys.mjs` rồi đặt vào môi trường máy chủ.
- [ ] 23. 🔴 Chuyển Groq sang gói trả phí và đặt trần chi.
- [ ] 25. 🟡 Thử trên điện thoại thật: đăng ký, học, nghe, nói, nhận thông báo.
- [ ] 27b. 🔴 Đọc và duyệt trang Quyền riêng tư và Điều khoản; nên nhờ người có chuyên môn pháp lý xem.
- [ ] 30. 🟡 Hỏi người có chuyên môn về thuế và nghĩa vụ của website có thu tiền.
- [ ] 31. 🟡 Lập email hỗ trợ, điền `SUPPORT_EMAIL` trong `frontend/src/lib/site.ts`.
- [ ] 32. 🔴 Mời 20 người dùng thử, phỏng vấn ít nhất 8 người.
- [ ] 33. 🔴 100 người, giữ chân ngày 1/7/30 đạt 35% / 15% / 8%.
- [ ] 34. 🔴 10 người trả tiền thật, thu và kích hoạt bằng tay.

## Việc đã có PR, chờ merge

- [ ] 6. 🔴 Trang giới thiệu tiếng Việt và ảnh chia sẻ (#205).
- [ ] 7. 🔴 Học thử không cần tài khoản (#205).
- [ ] 8. 🔴 Giao diện tiếng Việt (#205, #207).
- [ ] 9. 🔴 Onboarding 3 bước, bỏ lời hứa "tùy biến riêng" (#207).
- [ ] 10. 🟡 Xác minh email (#209). Đăng nhập Google chưa làm: cần client ID từ tài khoản Google của chủ dự án.
- [ ] 11. 🔴 Số liệu đăng ký, xong bài 1, giữ chân: `scripts/metrics.sql`.
- [ ] 12. 🔴 Nút gửi góp ý (#206).
- [ ] 13. 🔴 Đo token thật mỗi lượt AI (#206). Có số sau khi chạy thật vài ngày, xem mục 5 của `scripts/metrics.sql`.
- [ ] 14. 🔴 Điểm thấp thì gợi ý học lại, không chúc mừng (#207).
- [ ] 16. 🟡 Kiểm tra giấy phép dữ liệu: `plan/data-licences.md`. Còn việc phải sửa, xem trong đó.
- [ ] 18. 🟡 Dạy đủ 103 chữ Hán N5 (#210).
- [ ] 21. 🔴 Thông báo đẩy nhắc học, hỏi sau bài đầu tiên (#208).
- [ ] 22. 🟡 Kéo người nghỉ học quay lại bằng buổi ôn ngắn (#208).
- [ ] 26. 🟡 Script thử khôi phục bản sao lưu: `scripts/restore-check.sh`. Cần chạy trên máy chủ.
- [ ] 27. 🔴 Trang Quyền riêng tư (#205).
- [ ] 28. 🔴 Tự xoá tài khoản (#206).
- [ ] 29. 🟡 Trang Điều khoản (#205). Chính sách hoàn tiền mới là bản nháp ở cuối tệp này.

## Đã có sẵn

- [x] 24. 🟡 Hiện số lượt AI còn lại, đổi màu khi đã dùng 80%.

## Chưa làm, chờ quyết định

- 17\. 🟡 Âm thanh tạo sẵn: cần chọn nhà cung cấp giọng đọc và ngân sách.
- 19\. 🟡 Tăng từ N5 từ 193 lên khoảng 700, và 20. 🟡 đề thi thử N5: chỉ nên làm khi đã chọn bán N5 (việc 1).

## Xem số liệu và thử khôi phục

```bash
docker exec -i learnflow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < /opt/learnflow/scripts/metrics.sql
/opt/learnflow/scripts/restore-check.sh
```

`metrics.sql` chỉ đọc. `restore-check.sh` nạp bản sao lưu mới nhất vào một container tạm rồi xoá đi, không đụng vào
cơ sở dữ liệu thật.

## Bản nháp chính sách hoàn tiền

Chưa đưa lên trang. Chủ dự án chốt số ngày và nhờ người có chuyên môn xem trước khi dùng.

> **Hoàn tiền.** Bạn được hoàn toàn bộ tiền nếu báo trong vòng **7 ngày** kể từ lúc mở gói và đã dùng không quá
> **20 lượt AI**. Sau thời hạn đó, LearnFlow không hoàn tiền, trừ khi lỗi thuộc về chúng tôi: gói không mở được, bị
> trừ tiền hai lần, hoặc dịch vụ ngừng quá 3 ngày liền.
>
> Gửi yêu cầu tới email hỗ trợ, kèm email đăng ký và mã giao dịch. Chúng tôi trả lời trong 3 ngày làm việc và chuyển
> lại vào đúng tài khoản đã gửi. Gói hết hạn thì tự dừng, không tự gia hạn và không tự trừ tiền. Tiến độ học của bạn
> vẫn được giữ.
