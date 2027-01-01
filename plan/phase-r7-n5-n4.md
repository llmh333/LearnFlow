# Phase R7 — Hoàn thiện N5 → N4, PWA, nhắc học

> Liên quan: `plan/2026-11-17-japanese-learning-path-refactor.md` §7 (R7), D3, D32, D34, D40, D44, D52.
> Mục tiêu: người học tiếng Nhật đi hết **N5** và bắt đầu **N4**; app cài được lên Android; có email nhắc học.
> Xong khi: một người học hoàn thành toàn bộ khoá N5 (10 unit), có lối vào N4, cài được app lên màn hình chính và
> nhận được email nhắc khi chưa học trong ngày.
> Trạng thái: **đang làm** (2026-12-23). Quyết định D79–D80 trong decision log.

## Hiện trạng (sau R8)

| Đã có | Còn thiếu |
|---|---|
| N5 unit 0–3 đã `reviewed` (D40); khoá `ja.course.n5` | N5 unit 4–10 (≈ 600 từ, ≈ 70 điểm ngữ pháp, ≈ 90 kanji còn lại) |
| Onboarding: "Chưa biết gì" → Kana, "Đọc được Kana" → xếp lớp Kana (D32) | "Đã học N5" (D32 hoãn sang R7) |
| Chưa có khoá N4 | Khoá `ja.course.n4`, unit mở đầu |
| Trang web chạy trên trình duyệt | PWA cài được lên Android |
| Chỉ có email đặt lại mật khẩu | Email nhắc học theo giờ người học chọn |

## Quyết định (2026-12-23)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D79 | PWA | Manifest + icon (192, 512, maskable) tạo từ favicon + service worker nhỏ (cache vỏ ứng dụng và asset có hash; điều hướng thử mạng trước, offline thì dùng vỏ cache; **không** cache `/api`). Chỉ đăng ký ở bản production. Không thêm dependency (không `vite-plugin-pwa`). Caddy trả `sw.js` và manifest với `no-cache` | Cài được lên Android và mở như app, đủ cho R7. Học offline cần đồng bộ lại SRS: để sau |
| D80 | Nhắc học qua email | Tuỳ chọn **tắt mặc định** (`user_profile.reminder_enabled`), giờ nhắc theo giờ địa phương người học (`reminder_hour`, mặc định 20). Job chạy mỗi giờ (`app.reminder.enabled`, bật ở prod), gửi **tối đa một email mỗi ngày** cho người chưa học phút nào hôm đó; đánh dấu ngày đã xử lý **trước** khi gửi, gửi lỗi không gửi lại. Nội dung nhắc chuỗi ngày và mục tiêu phút. Nhắc ôn lỗi riêng: chưa làm | Streak là thói quen chung (D70); không spam; lỡ một email không mất gì |

## Thiết kế

- **N5 unit 4–10** (nội dung YAML trong `content/ja/n5/`, theo quy trình R1: từ JMdict, kanji KANJIDIC2, câu Tatoeba,
  nghĩa Việt và giải thích do AI nháp, `content-reviewer` rà, người duyệt chuyển `reviewed`): 4 Ăn uống · 5 Mua sắm ·
  6 Thời gian và lịch · 7 Đi lại · 8 Thói quen và sở thích · 9 Quá khứ · 10 Gia đình và bạn bè; mỗi unit 4 bài, mỗi bài một
  hội thoại hoặc bài đọc (D44), `canDo` cho mỗi unit (D34). Thứ tự và tên có thể chỉnh khi viết.
- **N4**: `ja.course.n4`, `status: draft`; unit 1 viết ngay sau khi N5 xong (ngữ pháp thể て, thể từ điển, nhờ vả).
- **Xếp lớp "Đã học N5"**: dùng lại test-out cả khoá như Kana (D32): 15 câu lấy từ unit 1–10, ≥ 80% thì N5 `TESTED_OUT`.
  Chỉ hiện khi N5 có đủ unit `reviewed`.
- **PWA** và **nhắc học**: xem D79, D80.

## Checklist

### A. PWA — `phase/r7-completion/pwa`
- [x] Manifest, icon, service worker, đăng ký ở production, Caddy `no-cache` cho `sw.js` và manifest (#114)
- [ ] Trên prod: cài được từ Chrome Android, mở ở chế độ standalone, mất mạng vẫn thấy vỏ ứng dụng

### B. Nhắc học — `phase/r7-completion/reminders`
- [x] V57, `reminderEnabled`/`reminderHour` trong profile, module `reminder`, cài đặt trong hộp thoại hồ sơ + test (#115)
- [ ] Trên prod: bật nhắc, giờ đến mà chưa học → nhận một email; học rồi → không nhận; có SMTP thật

### C. N5 unit 4–10 — mỗi 2–3 unit một PR `phase/r7-n5-content/u04-06`, …
- [x] Unit 4–6: giờ và thứ, động từ ます, tính từ (#129–#131), đã qua `content-reviewer`, trạng thái `draft`
- [x] Unit 7–8: mua sắm và giá, có/ở và vị trí (#132, #133), `draft`
- [x] Unit 9–10: quá khứ, muốn và rủ (#135, #136), `draft`. Thứ tự chủ đề khác bản thiết kế ở trên (thuận ngữ pháp hơn). Các unit viết tay (câu `source: learnflow`, từ lấy từ danh sách JLPT V22 nhưng ghi `source: ai`), chưa có kanji mới; còn thiếu: kanji N5 còn lại, câu Tatoeba, và giấy phép danh sách Waller chưa xác minh
- [x] Lấy lại từ của unit 4–10 và N4 unit 1 từ JMdict (thay danh sách Waller, V22), chuyển `reviewed` (#167) — do AI duyệt theo uỷ quyền (D94), chưa có người biết tiếng Nhật duyệt; kiểm tra `GrammarClozeContentTest` chạy cả nội dung mới

### D. N4 và xếp lớp — `phase/r7-n4-start`
- [x] `ja.course.n4` + unit 1 nháp (thể て)
- [x] Onboarding "Đã học N5" + bài xếp lớp 15 câu + test (chỉ hiện khi N5 có đủ 11 unit trong catalog)

### D2. N4 đầy đủ — `phase/r7-n4-course` (D120)
- [x] Unit 2–19: 78 bài, 627 từ, 116 điểm ngữ pháp, 181 Kanji, 78 hội thoại hoặc bài đọc; `content-reviewer` đã rà, trạng thái `reviewed` (#231)
- [ ] Hình thứ tự nét cho 181 Kanji mới (`scripts/vendor-stroke-order-svgs.mjs`): đã có 47, còn 134; chưa tải thì trang vẫn lấy từ CDN
- [ ] Người biết tiếng Nhật duyệt unit 2–19

### E. Đóng phase
- [ ] Release dev → main; học trọn một unit N5 mới từ đầu tới cuối trên prod
- [ ] Decision log cập nhật nếu có thay đổi; tick checklist sau khi PR cuối merge

## Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Khối lượng duyệt N5 unit 4–10 lớn | Mỗi PR 2–3 unit; AI làm nháp, `content-reviewer` rà trước; chỉ nội dung đã được người duyệt mới `reviewed` |
| Service worker giữ bản cũ của app | Asset có hash, `sw.js` không cache; đổi `CACHE` khi cần bỏ cache vỏ |
| Email bị coi là thư rác | Chỉ gửi cho người bật, tối đa một thư mỗi ngày, có hướng dẫn tắt trong thư; cấu hình SPF/DKIM ở nhà cung cấp SMTP |
