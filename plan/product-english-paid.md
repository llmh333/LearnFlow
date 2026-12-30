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
| D90 | Mô hình giá | Freemium: **Miễn phí** = toàn bộ A1, ôn tập SRS, sổ lỗi, nhắc học, AI mức thấp (hạn mức: xem D99). **Gói Pro** = A2 trở đi, AI nhiều lượt hơn (D99) bằng mô hình mạnh hơn (D37), báo cáo tiến độ | Người học phải thấy giá trị thật trước khi trả; AI là chi phí biến đổi duy nhất nên là thứ có trần |
| D91 | Giá và thanh toán | Giá: xem D98 (chốt 2026-12-28). Hướng thanh toán: thuê bao tháng + gói năm giảm giá, cổng thanh toán trong nước (VNPay/MoMo/PayOS) hoặc Stripe; có dùng thử 7 ngày. Việc cần làm khi triển khai: bảng `subscription`, webhook, quota theo gói, trang giá, hoá đơn | Đụng tiền thật và nhà cung cấp; cần quyết định của chủ dự án về thuế/pháp nhân. **Không triển khai trong đợt này** |
| D92 | Nội dung kế tiếp | Ưu tiên **A2 (10 unit)** theo cùng quy trình R8 (Wiktionary/CEFR-J/Tatoeba + AI nháp + `content-reviewer`), rồi mới tới tiếng Trung/N5. Mỗi 2–3 unit một PR | Tiếng Anh là sản phẩm chính; A1 không đủ để giữ thuê bao |
| D93 | Điều kiện bán gói | (1) A1 + A2 duyệt bởi người bản ngữ hoặc giáo viên tiếng Anh; (2) uptime/sao lưu DB; (3) điều khoản + chính sách riêng tư; (4) phương thức hoàn tiền; (5) đo được tỉ lệ giữ chân ngày 7/30 từ người dùng Beta | Tránh bán sản phẩm chưa đạt chất lượng |

### Gói Pro (chốt 2026-12-28, chưa triển khai)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D98 | Giá gói Pro | **59.000đ/tháng**; ưu đãi **49.000đ/tháng** cho nhóm đầu (dự kiến 50 người, giữ giá chừng nào còn gia hạn); gói năm **469.000đ** (~39.000đ/tháng) | Sau chi phí AI tối đa vẫn còn ~40.000đ/người/tháng; giảm giá niêm yết dễ hơn tăng giá |
| D99 | Hạn mức AI | Tính **theo tuần** thay cho theo ngày: **miễn phí 30 lượt/tuần, Pro 200 lượt/tuần**. Tuần tính riêng từng người, bắt đầu từ lượt AI đầu tiên của họ. Chỉ trừ khi AI trả lời hợp lệ (D97) | Theo ngày thì chờ sang ngày mới là có lượt, ít lý do mua; theo tuần đủ cho trọn cuộc trò chuyện (~10 lượt). Tuần riêng để không reset cùng lúc |

| Quyền lợi | Miễn phí | Pro |
|---|---|---|
| Khoá học | Tiếng Anh A1, tiếng Nhật N5, tiếng Trung HSK 1 | Thêm tiếng Anh A2 và các cấp sau khi hoàn thiện |
| Ôn tập SRS, sổ lỗi, nhắc học | Đầy đủ | Đầy đủ |
| Lượt AI | 30/tuần | 200/tuần, mô hình mạnh hơn |

Không quảng cáo "AI không giới hạn". Bán cho người học tiếng Anh trước, vì N4 mới viết xong (D120) nhưng chưa có người biết tiếng Nhật duyệt, và chưa có HSK 2.

**Ước tính chi phí AI** (chưa đo thật): ~22đ/lượt với `gpt-oss-120b` trả phí trên Groq ($0,33/$0,71 cho 1 triệu token
vào/ra, 1.500 token vào + 500 token ra, tỷ giá 26.000đ/USD). Dùng hết lượt cả tháng: Pro ~19.000đ/người, miễn phí
~2.900đ/người. Chưa tính phí thanh toán, thuế, máy chủ. Chưa khảo sát giá đối thủ.

**Trước khi mở bán** (cộng thêm vào điều kiện D93):

- [ ] Mời 10–20 người dùng thử 2–4 tuần với hạn mức 30 lượt/tuần: đếm người hết lượt, hỏi có mua ở giá 59.000đ không.
  Gần như không ai hết lượt thì hạ xuống 20 lượt/tuần; phần lớn chê đắt thì xem lại giá.
- [ ] Đo token thật mỗi lượt AI để thay con số ước tính.
- [ ] Chuyển Groq sang gói trả phí, đặt trần chi tiêu. Gói miễn phí chỉ ~100 lượt/ngày cho **cả app** (bảng hạn mức của
  Groq, xem 2026-12-28).
- [ ] Làm bảng `subscription`, quota theo gói và theo tuần, webhook thanh toán, trang giá (D91).
- [ ] Hiện lượt còn lại và ngày reset; báo trước khi còn 5 lượt; khi hết thì nêu ngày có lại lượt và nút nâng cấp.
- [ ] Báo trước cho người dùng hiện tại: họ đang có 20 lượt/ngày và học A2 miễn phí. Chỉ siết cùng lúc mở gói Pro.

## 3. Việc triển khai ngay (đợt này)

- [x] Mở tiếng Anh (V60) + `reviewed` cho A1 unit 1–10; test chuyển sang dùng `zh` làm ngôn ngữ chưa mở.
- [x] Nhãn "Beta" trên khoá tiếng Anh ở bộ chọn khoá.
- [ ] Thu thập chỉ số dùng thử (đã có `review_log`/`study_session`): ghi vào plan khi có người dùng.

## 4. Câu hỏi còn lại cho chủ dự án (không chặn công việc kỹ thuật)

1. Đơn vị thu tiền (cá nhân hay công ty) và cổng thanh toán. Giá đã chốt ở D98.
   Người đang học dở A2 có được giữ quyền học miễn phí khi mở gói Pro không?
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
