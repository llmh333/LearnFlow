# Phase R16 — Đề thi thử JLPT N5

> Liên quan: D127 trong `plan/2026-11-17-japanese-learning-path-refactor.md`; `plan/2026-12-28-product-review.md` bậc 3 mục 18.
> Mục tiêu: người học N5 biết mình đã đủ sức thi chưa và yếu ở dạng bài nào.

## Đề theo cấu trúc nào

Dạng bài theo tài liệu chính thức của JLPT ([n5_e.pdf](https://www.jlpt.jp/e/guideline/pdf/n5_e.pdf)); thời gian 20, 40, 30 phút áp
dụng từ tháng 12/2020; đạt khi tổng từ 80/180, phần ngôn ngữ và đọc từ 38/120, phần nghe từ 19/60
([cách tính điểm](https://jlpt.jp/e/guideline/results.html)).

| Phần | Phút | Dạng bài (số câu) |
|---|---|---|
| Chữ và từ vựng | 20 | đọc Kanji 7, viết 5, từ hợp ngữ cảnh 6, câu gần nghĩa 3 |
| Ngữ pháp và đọc | 40 | chọn ngữ pháp 9, ghép câu ★ 4, ngữ pháp trong đoạn 4, đoạn ngắn 2, đoạn vừa 2, tìm thông tin 1 |
| Nghe | 30 | làm theo yêu cầu 7, ý chính 6, chọn câu nên nói 5, đáp lại ngay 6 |

Số câu mỗi dạng là **ước chừng**: JLPT chỉ công bố số gần đúng và mỗi kỳ một khác.

## Quyết định

| Câu hỏi | Chọn | Lý do |
|---|---|---|
| Đề lấy ở đâu | Tự viết 67 câu, không chép đề thật hay sách luyện thi | Đề thật có bản quyền |
| Đề nằm ở đâu | `backend/src/main/resources/exam/*.yaml`, đọc và kiểm khi khởi động, không vào database | Đề là một khối đọc nguyên, không có gì khác trỏ tới từng câu |
| Lưu gì | Một bảng `exam_attempt`: đáp án đã chọn, điểm, thời gian làm | Đủ để xem lại kết quả và so các lần thi |
| Điểm | Tỉ lệ câu đúng quy ra 120 và 60, ghi rõ là ước lượng | JLPT thật quy đổi theo độ khó từng câu, không tính lại được |
| Đáp án | Gửi cùng đề, giao diện chỉ hiện sau khi nộp | Giống bài kiểm tra chương; tự xem trước chỉ hại chính người thi |
| Hết giờ | Phần đó tự đóng, chuyển sang phần sau | Như thi thật |
| Thoát giữa chừng | Bài làm giữ trên máy đó, đồng hồ vẫn chạy | Tải lại trang không mất bài |
| Nghe | Giọng đọc của trình duyệt, mỗi câu một lần, nam nữ khác cao độ; không nghe được thì bỏ phần này và không kết luận đạt hay không | Chưa có file ghi âm |
| Dạng "chọn câu nên nói" | Đề thật có tranh, ở đây là một dòng tiếng Việt tả tình huống | Chưa có tranh |
| Gói | Thuộc phần Pro của khoá N5: khi mở bán, ai còn bài N5 bị khoá thì chưa mở được đề. Hiện chưa mở bán nên ai cũng làm được | "Thứ đáng trả tiền nhất" trong bản đánh giá sản phẩm |

## Checklist

Đã lên trang thật ngày 2026-12-31 (#264, #265). Mọi lượt duyệt đề do AI làm.

- [x] V75 `exam_attempt`.
- [x] Đề số 1 (67 câu) có giải thích tiếng Việt, qua `content-reviewer`.
- [x] `GET /exams`, `GET /exams/{key}`, `POST /exams/{key}/attempts`.
- [x] Trang thi: ba phần có đồng hồ, giữ bài khi tải lại, nghe một lần, bỏ phần nghe được.
- [x] Kết quả: điểm ước lượng, đạt hay chưa, đúng sai theo dạng bài kèm cách luyện, xem lại từng câu.
- [x] Thẻ đề thi ở trang Luyện tập.

## Không làm trong R16

- Đề số 2 trở đi, đề N4, file ghi âm thật, tranh minh hoạ, đưa câu sai vào sổ lỗi, lưu bài đang làm trên máy chủ.
- Người biết tiếng Nhật vẫn cần đọc lại đề trước khi bán gói (như D89, D94).
