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
- [x] Xếp lớp A1 cho người đã học tiếng Anh, không lấy câu của chương đánh giá cuối khoá vào đề xếp lớp (D124).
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
- [x] Hỏi đáp thiếu thông tin; bài đọc không hiện Pinyin ngay (làm trong chương cuối khoá, Q5).

## Q5. Đánh giá cuối khoá và đa dạng hoá

- [x] Bài cuối khoá độc lập cho A1, A2, N5, N4, HSK 1: nghe và đọc chưa từng gặp.
- [x] Thông báo, tin nhắn, bảng lịch, hướng dẫn nhiều bước (nhất là N4: 80 đoạn đều 4–5 dòng).
- [x] Thêm phần nghe cho nhiệm vụ cuối chương: N4 1/19, A2 1/10, A1 3/10, N5 8/20. Nay mọi nhiệm vụ đều có.

## Q6. Kết thúc

- [x] Kiểm lại ranh giới miễn phí (D109, D119) với số bài mới: A1 24/49 (49,0%), N5 49/99 (49,5%), HSK 1 10/22 (45,5%), Kana
      miễn phí hết. Vẫn sát "một nửa khoá" nên giữ nguyên. Phần khoá bài và thu tiền chưa có trong code (#196).
- [x] Phát hiện khi đo lại: 12 bài chỉ có chữ Hán của N5 (U01–U10) không có câu nào, nên không có phần nghe, nói, đọc.
      Thêm vào mỗi bài 3–7 câu đã học ở bài trước có chứa chữ đang học.
- [x] Chạy lại mọi phép đo của báo cáo, cập nhật `report/`, ghi PR, vấn đề còn lại, GO/NO-GO (kết quả ở dưới).

### Kết quả (2026-12-30)

PR: #236, #237, #238, #239, #240, #241, #242, #243, và PR xếp lớp (D124). Khoá học nay có 76 chương, 353 bài, 3.693 câu mẫu, 292 đoạn.

**NO-GO cho việc mở bán gói 59.000đ.** Lỗi học liệu và lỗi chấm trong báo cáo đã xử lý xong, nhưng còn ba việc chặn:

1. Chưa có gói, thanh toán và khoá bài trong code; kế hoạch SePay còn là bản nháp (#196).
2. Chưa có người có chuyên môn duyệt nội dung (D93 (1)). Mọi lượt duyệt đến nay là của AI.
3. Chưa thử với người học thật, chưa thử micro và giọng đọc trên điện thoại.

## Không làm, và lý do

| Đề xuất trong báo cáo | Vì sao không làm | Thay bằng |
|---|---|---|
| Ảnh, sơ đồ, bản đồ (A1 U07, U08, U09; N5 U17, U18; N4 U07, U12; HSK U02) | App chưa có ảnh trong bài, và ảnh cần nguồn có giấy phép | Tả tình huống bằng lời trong đề, hoặc bắt người học tự vẽ sơ đồ từ câu nghe được (A1 U07, HSK U05) |
| Đổi kiểu chữ và cỡ chữ cho シ／ツ, ソ／ン (Kana U04) | Phải tải thêm phông chữ Nhật (mỗi phông vài MB) chỉ cho bốn chữ | Ghi chú cách phân biệt nét, xem nét viết từng chữ, nhiệm vụ đọc bốn chữ này trong từ mới |
| Tách nhỏ bài nhiều thẻ (A1 U04 L01, HSK U01 L02, N5 U11 L06) | Đổi bài của mục đã học làm sai tiến độ; chèn bài vào giữa khoá lại bài người học đang mở (D112) | Chuyển thirty, hundred sang bài 13–100; giới hạn mục mới mỗi ngày vẫn giãn tải. Bài nhiều nhất còn 15 thẻ |
| Đổi dữ kiện ở "lượt hai" của cùng nhiệm vụ | Cần sinh đề động hoặc viết hai bộ cho 76 nhiệm vụ | Mọi nhiệm vụ có phần nghe, phần lớn dùng dữ kiện khác phần nói và viết; chương cuối khoá là tình huống hoàn toàn mới |
| Dạy đếm đồ uống 一杯 ở N5 U07 | Người học khi đó mới học ～つ; ～杯 đã có thẻ và câu mẫu ở U16 | Giữ ở U16 |
| Mọi mẫu ngữ pháp đều có câu điền khuyết | Chính báo cáo cũng khuyên không đặt mục tiêu này cho thanh điệu | Mọi mẫu có câu điền, trừ thanh điệu và thanh mẫu tiếng Trung (hỏi bằng nghe) |
| Hạ cấp hoặc xoá thẻ B1 ở A2, thẻ A2 ở A1 | Báo cáo cũng khuyên không tự động làm vậy; xoá thẻ làm mất lịch ôn | Bổ sung câu ví dụ cho các thẻ còn thiếu (Q4) |
| Thử với người học, thử micro và giọng đọc trên máy thật | Cần người thật và thiết bị thật, AI không làm thay được | Ghi ở phần việc còn lại của báo cáo; không coi là đã kiểm |
| Giáo viên hoặc người bản ngữ duyệt (D93) | Chủ dự án chưa có người duyệt | Mọi khoá đã qua hai lượt AI duyệt; ghi rõ là AI, D93 (1) vẫn mở |
