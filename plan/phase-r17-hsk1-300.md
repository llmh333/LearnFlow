# Phase R17 — HSK 1 theo chuẩn mới (300 từ)

> Liên quan: D128 trong `plan/2026-11-17-japanese-learning-path-refactor.md`; thay phần "HSK 2.0 cấp 1" của D81.
> Mục tiêu: học xong khoá là đã gặp đủ từ của HSK 1 theo đề cương mới, vì kỳ thi HSK 2.0 đã ngừng từ tháng 12/2026.

## Chuẩn nào

Đề cương 《中文水平考试 HSK 考试大纲》 (công bố 11/2025, thi chính thức từ 13/12/2026): HSK 1 có **300 từ**.
Danh sách trong app lấy từ `drkameleon/complete-hsk-vocabulary` (`wordlists/exclusive/newest/1.json`, MIT, 294 từ), đối
chiếu từng từ với bảng từ của đề cương; đề cương có thêm 6 mục: 你好, 这个, 那个, 哪个, 一下, 没事.

| | Số từ |
|---|---|
| Đề cương HSK 1 | 300 |
| Đã dạy ở unit 0–5 | 144 |
| Dạy thêm ở unit 7–12 | 156 |
| Từ của HSK 2.0 không còn ở HSK 1 mới, vẫn giữ | 7 (前面, 后面, 饭馆, 小姐, 北京, 没, 火车站) |

## Quyết định

| Câu hỏi | Chọn | Lý do |
|---|---|---|
| Đặt bài mới ở đâu | 6 unit mới (7–12), 18 bài, sau unit 5 và trước chương đánh giá cuối khoá | Chèn vào giữa sẽ khoá lại bài đang học dở (như D112) |
| 7 từ cũ | Giữ | Người học đã có thẻ ôn, và vẫn là từ thông dụng |
| Ngữ pháp | Thêm 27 điểm mà đề cương HSK 1 có và khoá chưa dạy | Câu trong đề dùng cả ngữ pháp, không chỉ từ |
| Phần miễn phí | Unit 0–5 (18/40 bài), trước là unit 0–2 | Chủ dự án chốt; giữ nguyên tắc "gần một nửa" của D109 |
| Mốc giữ cả khoá miễn phí | 21 bài xong trước ngày mở bán, trước là 12 | Chủ dự án chốt; phải lớn hơn 18 bài miễn phí |
| Pinyin | Ghi thanh gốc (`yī xià`), chấp nhận cả cách đọc biến điệu (`yí xià`) khi gõ từ | Đề cương in thanh đã biến điệu, khoá thì ghi thanh gốc |

## Khung bài

| Unit | Chủ đề | Bài | Ngữ pháp mới |
|---|---|---|---|
| 7 | Người quanh tôi | Anh chị em · Các bạn, mọi người · Trường học các cấp | 也, 口, 们, câu hỏi V不V |
| 8 | Một ngày của tôi | Buổi sáng · Đi làm, đi học · Buổi tối và ngày nghỉ | 点半／分, 上课／下班, 个小时 |
| 9 | Ngày tháng và hẹn gặp | Năm nay, năm sau · Muốn và được phép · Hẹn nhau | 年月号, 第, 要, 可以, 吧, 一下 |
| 10 | Ăn ngoài và mua sắm | Gọi món · Đắt hay rẻ · Chọn đồ | 给, 一点儿／一些, 百／千, 这些, 非常／真 |
| 11 | Quanh thành phố | Ở đây, ở đó · Đi bằng gì · Mưa, tuyết và thú vật | 这儿／哪儿, nơi chốn + 有, 去…V, 有点儿, 有的 |
| 12 | Học tập, sức khoẻ, sở thích | Học tiếng Trung · Không khoẻ · Đang làm gì? | 还, 了 đổi trạng thái, 不要, 正在…呢 |

## Checklist

- [ ] Từ, ngữ pháp, câu, bài đọc, nhiệm vụ cuối chương của unit 7–12
- [ ] `content-reviewer` đọc toàn bộ, sửa hết lỗi
- [ ] Nhãn "HSK 2.0" ở trang giới thiệu, chọn khoá, onboarding
- [ ] Phần miễn phí của HSK 1: unit 0–5
- [ ] Hình nét chữ cho chữ Hán mới
- [ ] Cổng kiểm tra xanh, PR vào `dev`

## Chưa làm

- Người biết tiếng Trung duyệt: khoá vẫn mang nhãn "Beta" (D94).
- Chương đánh giá cuối khoá giữ nguyên, chỉ dùng từ của unit 0–5.
- Đề thi thử HSK 1.
