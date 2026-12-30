# Hoàn thiện chất lượng trước khi mở bán (2026-12-30)

> Nguồn: ba báo cáo `report/dev-c4e2c4a/` (bản review tổng, 71 unit, sổ 333 bài), đánh giá trên `dev` tại `c4e2c4a`.
> Sau mốc đó `dev` chỉ có thêm #234 (câu 夢の中で空を飛んだよ ở N4 U06 L02), nên mọi phát hiện khác vẫn còn nguyên.
> Mọi lượt duyệt ở đây do AI làm. **Chưa có giáo viên hay người bản ngữ nào duyệt**; D93 (1) vẫn mở.

## Cách chia và thứ tự

| Phase | Nội dung | Phụ thuộc |
|---|---|---|
| Q1 (P0) | Hàm chấm nói và nghe chép | – |
| Q2 (P0) | Lỗi nội dung ở mục 5 của báo cáo và 13 unit "Sửa" | – |
| Q3 (P1) | Khung đánh giá: câu ngữ pháp viết riêng, nghe trước khi đọc, phân biệt âm, bài kiểm tra | – |
| Q4 (P1) | Từng khoá: duyệt lại mọi unit, câu hỏi cho mẫu còn thiếu, phương án nhiễu, 41 unit "Củng cố" | Q3 |
| Q5 (P1–P2) | Đánh giá cuối khoá, bài đọc thực tế, nhiệm vụ có phần nghe | Q3, Q4 |
| Q6 | Audit lại `dev`, cập nhật `report/`, GO/NO-GO | tất cả |

## Q1. Chấm nói và nghe chép (báo cáo mục 2, 3)

- [x] Phủ định dạng rút gọn (wouldn't, hasn't…), nháy cong và nháy thẳng; không đổi mọi 'd thành would.
- [x] 13/30, 20/30 và mọi số khác: báo rõ số sai, không khen "Rất tốt".
- [x] しなくてもいい và してもいい: so cả cụm phủ định.
- [x] 一二三 với "1 2 3" và "123"; 两点 với "2点"; số tiếng Trung và tiếng Nhật trên 99.
- [x] Lỗi cùng loại tự tìm: `$30`, `7:00`, `June 10`, 3時30分／三時半, 他／她 đồng âm bị trừ điểm, trợ từ, thì, đuôi động từ.
- [x] Hiện riêng chỗ khác nhau trên màn hình (điểm khớp câu tách khỏi thông tin quan trọng bị sai).
- [x] Nghe chép tiếng Anh dùng cùng luật rút gọn và chữ số.

## Q2. Lỗi nội dung P0 (mục 5) và 13 unit "Sửa"

- [x] `en.passage.a1.u02.l04`: "chồng của chị gái Lan". A1 U02 L02: students cần bối cảnh đại học.
- [x] `en.passage.a1.u04.l06`: nêu 10/6 là thứ mấy. A1 U04 L05: cặp 13/30 cạnh tranh trong cùng bài (Q3).
- [x] A1 U06: học cụm I would like trước khi gặp trong hội thoại L03.
- [x] `ja.n5.u00.l02`: nghe phân biệt おばさん／おばあさん trước khi hiện chữ; nhiệm vụ cuối ẩn phần vỗ nhịp (Q3).
- [x] N4 U02: nhiệm vụ hỏi uống nước mà lời đáp chỉ nói chuyện ăn.
- [x] N4 U03 L04: までに là "chậm nhất lúc 5 giờ hôm nay".
- [x] N4 U06 L04: hỏi "Mai chưa báo cho ai?".
- [x] N4 U11 L03: thêm thời điểm chuyển nhà.
- [x] N4 U14 L01: どちら／どっち theo vai giao tiếp.
- [x] N4 U15 L05: し với một lý do. L01: 休講 là "buổi học bị huỷ".
- [x] N4 U17 L01: "không quá 40 km/h". L03: bối cảnh phân biệt bắt làm và cho phép.
- [x] N4 U18 L01: trạng thái của Suzuki. L04: 死 đặt đúng ngữ cảnh.
- [x] HSK U00: chuỗi số (Q1), nghe riêng thanh nhẹ 吗.

## Q3. Khung đánh giá

- [x] Câu hỏi ngữ pháp viết riêng trong YAML (`clozes`), dùng cho bài học, ôn tập, bài kiểm tra; test CI buộc mọi mẫu có câu
      hỏi, hoặc nằm trong danh sách "đánh giá bằng tai" (thanh điệu, thanh mẫu).
- [x] Bài kiểm tra chương: mỗi mẫu ngữ pháp có một câu; không bù bằng câu ghép của mẫu khác mà không báo.
- [x] Nghe từ dễ nhầm cho cả từ có dạng viết Kanji khi chúng khác nhau ở độ dài hoặc âm ngắt.
- [x] Đoạn nghe trước khi đọc: ẩn chữ tới khi trả lời xong.
- [x] Xếp lớp và bài kiểm tra: ghi rõ kỹ năng chưa đánh giá khi tắt phần Nghe.
- [x] Phương án đúng không dài nhất quá mức ngẫu nhiên: test CI theo khoá.
- [x] Nhiệm vụ cuối chương: ẩn dữ kiện chỉ được xem sau khi nghe.
- [x] Từ đơn lẻ trong bài (作る ở N5 U10 L02, bài A1 U06 L03) vẫn có câu hỏi: câu điền khuyết viết sẵn chứa từ đó (Q4); lần ôn
      đầu tiên đã hỏi nghĩa với phương án lấy từ cả cấp.
- [x] Lỗi tự tìm: câu sinh tự động cắt で ra khỏi です (おいしい＿＿す).

## Q4. Từng khoá

Mỗi khoá một PR: duyệt lại mọi unit (kể cả 17 unit "Giữ"), làm các mục dưới, rồi qua `content-reviewer`.

### Tiếng Anh A1
- [x] U01: câu đáp ngắn "Lan." cũng đúng; U03: watch danh từ và động từ; U05: đuôi -s; U07: between có câu trong bài;
      U09: sơ đồ, at the corner; U10: read hai âm.
- [x] U04 L01 17 thẻ; 1 mẫu chưa có câu điền (past simple); 43 thẻ chưa khớp câu cùng bài.
### Tiếng Anh A2
- [x] U01: is/are going to; U02: yet; U03: đổi thông số; U04: might và lời hứa; U05: feel, hai biển báo; U06: kể ngôi thứ nhất;
      U07: for/since; U08: công thức cần mấy quả trứng; U09: bối cảnh lời mời; U10: the girl who.
- [x] 4 mẫu chưa có câu điền; nhiệm vụ có nghe (1/10).
### Kana và N5
- [x] Kana U01, U02, U03, U05 (Giữ); U04: kiểu chữ シ／ツ, ソ／ン; U06: quy ước ー.
- [x] N5 U01, U03, U04, U06, U07, U10, U11, U13, U14, U17, U18, U19 (Củng cố); U02, U05, U08, U09, U12, U15, U16 (Giữ).
- [x] 13 mẫu chưa có câu điền; 46 lượt thẻ chưa khớp câu; bài chữ Hán chưa có câu (10 bài).
### N4
- [x] 64 mẫu chưa có câu điền; 51/80 câu ý chính có đáp án đúng dài nhất.
- [x] 9 Kanji thiếu ngữ cảnh: 昼 低 頭 肉 牛 黒 死 弱 村.
- [x] U01, U04, U05, U07, U09, U10, U12, U13, U16, U19 (Củng cố); U08 (Giữ); đọc lại toàn bộ 18 chương mới.
### HSK 1
- [x] Ghi rõ HSK 2.0; U01: tên Xiao Ming; U02: ví dụ đầu của 的; U03: 分钟, 每天; U04: 五块 là giá nào; U05: 能／了.
- [x] 6 mẫu chưa có câu điền.
- [ ] Hỏi đáp thiếu thông tin; bài đọc không hiện Pinyin ngay (làm trong chương cuối khoá, Q5).

## Q5. Đánh giá cuối khoá và đa dạng hoá

- [ ] Bài cuối khoá độc lập cho A1, A2, N5, N4, HSK 1: nghe và đọc chưa từng gặp.
- [ ] Thông báo, tin nhắn, bảng lịch, hướng dẫn nhiều bước (nhất là N4: 80 đoạn đều 4–5 dòng).
- [ ] Thêm phần nghe cho nhiệm vụ cuối chương: N4 1/19, A2 1/10, A1 3/10, N5 8/20. Mỗi nhiệm vụ của A1, A2 và N4 đã có phần nghe.

## Q6. Kết thúc

- [ ] Kiểm lại ranh giới miễn phí (D109, D119) với số bài mới.
- [ ] Chạy lại mọi phép đo của báo cáo trên `dev`, cập nhật `report/`, ghi PR, vấn đề còn lại, GO/NO-GO.

## Không làm, và lý do

(Ghi trong lúc làm.)
