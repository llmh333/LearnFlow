# Sản phẩm học tiếng Anh trả phí — phân tích và quyết định

> Ngày 2026-12-24. Chủ dự án giao toàn quyền quyết định các mục bị chặn chờ duyệt, định hướng: web học tiếng Anh
> cho người Việt, sau này có thanh toán và gói dịch vụ; mục tiêu là một người dùng **sẵn sàng bỏ tiền**.
> Liên quan: D1, D8, D37 (quota AI), R8 (`plan/phase-r8-english.md`), D68–D78.

## 1. Người dùng trả tiền vì điều gì

| Nỗi đau của người học Việt | Việc sản phẩm phải làm được | Hiện trạng |
|---|---|---|
| Học mãi vẫn quên | Ôn tập lặp lại ngắt quãng đúng hạn, nhắc học đúng giờ, giữ chuỗi ngày | **Có**: SM-2, streak, email nhắc (R7) |
| Phát âm sai, không biết sai ở đâu | IPA Mỹ, nghe, nhại giọng (shadowing), tự đánh giá | **Có** (R8) |
| Không biết bắt đầu từ đâu, học lan man | Lộ trình theo unit có mục tiêu "Can-do", bài Hôm nay tự chọn việc | **Có**: A1 10 unit |
| Không có ai sửa lỗi | AI Tutor sửa câu, hội thoại, giải thích bằng tiếng Việt, nêu lỗi người Việt hay mắc | **Có** (R6, D78); giới hạn quota/ngày |
| Lỗi lặp lại | Sổ lỗi, tự đưa lỗi đến hạn vào luyện tập | **Có** (R6) |
| Học xong A1 không có gì tiếp | Lộ trình tiếp (A2…) | **Thiếu** — rào cản lớn nhất cho gói trả phí dài hạn |
| Không thấy tiến bộ | Tiến độ, số từ đã thuộc, mục tiêu | Có ở mức cơ bản |

Kết luận: tính năng học đã đủ để thử; điều quyết định việc trả tiền là **độ sâu nội dung (A2 trở đi)**, **chất lượng
nội dung đã được người bản ngữ/giáo viên duyệt** và **AI đủ dùng nhưng có trần** (đó là thứ bán).

## 2. Quyết định (chủ dự án giao toàn quyền, 2026-12-24)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D89 | Mở tiếng Anh | Mở cho người dùng ngay (migration V60), nhãn "Beta"; A1 unit 1–10 đánh dấu `reviewed` dựa trên `content-reviewer` + chủ dự án giao quyền. **Chưa có người bản ngữ duyệt**; việc đó là điều kiện để bỏ nhãn Beta và để bán gói | Có người dùng thật sớm để lấy phản hồi; không bán nội dung chưa duyệt bởi người |
| D90 | Mô hình giá | Freemium: **Miễn phí** = toàn bộ A1, ôn tập SRS, sổ lỗi, nhắc học, AI mức thấp (`daily-quota` hiện tại). **Gói Pro** = A2 trở đi, AI nhiều lượt/ngày bằng mô hình mạnh hơn (D37), luyện nói/hội thoại không giới hạn hợp lý, báo cáo tiến độ | Người học phải thấy giá trị thật trước khi trả; AI là chi phí biến đổi duy nhất nên là thứ có trần |
| D91 | Giá và thanh toán | **Chưa chốt giá** (cần số liệu chi phí AI/người dùng và thị trường). Hướng: thuê bao tháng + gói năm giảm giá, cổng thanh toán trong nước (VNPay/MoMo/PayOS) hoặc Stripe; có dùng thử 7 ngày. Việc cần làm khi triển khai: bảng `subscription`, webhook, quota theo gói, trang giá, hoá đơn | Đụng tiền thật và nhà cung cấp; cần quyết định của chủ dự án về thuế/pháp nhân. **Không triển khai trong đợt này** |
| D92 | Nội dung kế tiếp | Ưu tiên **A2 (10 unit)** theo cùng quy trình R8 (Wiktionary/CEFR-J/Tatoeba + AI nháp + `content-reviewer`), rồi mới tới tiếng Trung/N5. Mỗi 2–3 unit một PR | Tiếng Anh là sản phẩm chính; A1 không đủ để giữ thuê bao |
| D93 | Điều kiện bán gói | (1) A1 + A2 duyệt bởi người bản ngữ hoặc giáo viên tiếng Anh; (2) uptime/sao lưu DB; (3) điều khoản + chính sách riêng tư; (4) phương thức hoàn tiền; (5) đo được tỉ lệ giữ chân ngày 7/30 từ người dùng Beta | Tránh bán sản phẩm chưa đạt chất lượng |

## 3. Việc triển khai ngay (đợt này)

- [x] Mở tiếng Anh (V60) + `reviewed` cho A1 unit 1–10; test chuyển sang dùng `zh` làm ngôn ngữ chưa mở.
- [x] Nhãn "Beta" trên khoá tiếng Anh ở bộ chọn khoá.
- [ ] Thu thập chỉ số dùng thử (đã có `review_log`/`study_session`): ghi vào plan khi có người dùng.

## 4. Câu hỏi còn lại cho chủ dự án (không chặn công việc kỹ thuật)

1. Giá bán và đơn vị thu tiền (cá nhân hay công ty).
2. Có người bản ngữ/giáo viên nào duyệt nội dung không, hay thuê ngoài?
3. Có muốn thêm tính năng "kèm 1–1 với giáo viên" làm gói cao cấp không?

## Tiến độ A2 (cập nhật 2026-12-24)

- [x] `en.course.a2` + 10 unit (khoảng 150 từ, 30 điểm ngữ pháp, ~330 câu, 30 hội thoại/bài đọc) đã merge vào `dev`
  (#141–#146), mỗi cụm qua `content-reviewer`, rồi một lượt duyệt cuối toàn khoá.
- [x] Chủ sản phẩm uỷ quyền Claude duyệt A1 và A2 (2026-12-24): A2 chuyển `reviewed` với căn cứ là các lượt
  `content-reviewer` + sửa lỗi. **Đây không phải người bản ngữ duyệt**; D93 (1) vẫn mở.
- [ ] Người bản ngữ/giáo viên tiếng Anh duyệt A1 + A2 trước khi bán gói Pro (D93) — cần chủ sản phẩm.
- [x] Đối chiếu mức CEFR-J với bản 1.5 gốc (2026-12-28): 495/506 từ có trong danh sách, 479 từ khớp cấp. 14 từ A1
  (`salt`, `cheap`, `sometimes`…) được khoá xếp sớm hơn có chủ ý (`data/*.fixes.tsv`); `exercise` và `little` lệch do từ loại.
  Từ gán `a1` trong khoá A2 là đúng theo CEFR-J. Ký âm thống nhất `ɔɹ` và `ɝ`.
