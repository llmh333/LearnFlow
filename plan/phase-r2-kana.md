# Phase R2 — Kana

> Nguồn yêu cầu: `plan/2026-11-17-japanese-learning-path-refactor.md` §4.2, §4.5, §7 (R2), D12, D14, D18.
> Schema: `plan/2026-11-18-database-redesign.md` mục C (`srs_card`, `review_log`, `lesson_progress`).
> Mục tiêu: người mới học xong Kana — bảng chữ, bài theo hàng, nhận diện, viết theo nét, SRS cho Kana.
> Xong khi: một người dùng thử, bắt đầu từ con số 0, học hết các bài Hiragana và đọc được toàn bộ Hiragana
> trong phiên ôn.
> Trạng thái: **code đã merge** (PR #58, #59, #60 — 2026-12-05; CI 167 test xanh). Còn mở: SVG nét Kana, người
> duyệt nội dung, chạy thật với backend. Quyết định D19–D23 trong decision log.

## Hiện trạng (sau R0, R1, D18)

| Đã có | Chưa có |
|---|---|
| Bảng `kana` + 208 chữ trong `content/ja/kana.yaml` (46+46 cơ bản, biến âm, âm ghép), đều `draft` | Unit/bài học cho khoá `ja.course.kana` (khoá đang rỗng) |
| Khoá `ja.course.kana`, `level` = null | Bảng `srs_card`, `review_log`, `lesson_progress`; module `srs`, `learning` |
| `lib/speech.ts` (TTS `ja-JP`), `StrokeOrderDiagram` (AnimCJK) | SVG thứ tự nét: mới có 22/104 Hiragana, 0 Katakana trong `public/stroke-order/` |
| `user_profile.daily_new_items`, `AccountService.today(userId)` | API đọc một bài học, bảng chữ kèm độ thuộc, ôn tập |
| `Sm2Algorithm` cũ trong git (`089131c`) — dựa trên bộ đếm `reviewCount` | SM-2 viết lại theo `state` của thẻ (nguyên tắc 3: không lưu bộ đếm) |

**Phụ thuộc quan trọng:** prod chỉ import mục `reviewed` (`app.content.include-drafts=false`). Kana và các bài
Kana phải được người duyệt chuyển sang `reviewed` (R1 mục G) thì R2 mới dùng được trên prod.

## Quyết định đã chốt (2026-12-05)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D19 | `lesson_progress` (mở khoá tuần tự) làm ở R2 hay đợi R3? | **Làm ở R2** | Bài Kana cần thứ tự (あ → か → …) và "bỏ qua bằng bài kiểm tra" cho người đã biết Hiragana (§4.1). R3 dùng lại nguyên bảng. |
| D20 | `srs_card` tạo cột nào? | `kana_id`, `word_id`, `han_character_id`, `grammar_point_id` ngay; `user_word_id` thêm ở R3 cùng bảng `user_word` | Tránh sửa CHECK exclusive arc nhiều lần; `user_word` chưa tồn tại nên chưa có FK được. |
| D21 | Viết tay ở R2 | Xem nét (animation) → tự viết trên giấy → **tự đánh giá** 4 mức. Không có canvas vẽ | Chấm nét vẽ tự động là việc lớn, không cần để đạt "đọc được Hiragana". Canvas không chấm thì không thêm giá trị so với giấy. Chấm nét để sau R7. |
| D22 | Quy câu trả lời ra điểm SM-2 | Trắc nghiệm: sai → `AGAIN`; đúng nhưng chậm (> 8 s) → `HARD`; đúng → `GOOD`. **Không tự cho `EASY`**. Viết (tự đánh giá): người dùng chọn `AGAIN/HARD/GOOD/EASY` | Trắc nghiệm 4 lựa chọn có 25% đoán trúng, nên `EASY` tự động sẽ đẩy khoảng ôn quá xa. Ngưỡng 8 s là hằng số trong engine, chỉnh được khi có dữ liệu `response_ms`. |

## Thiết kế

### Nội dung
- Khoá Kana chia 6 unit: Hiragana cơ bản · Hiragana biến âm · Hiragana âm ghép · Katakana cơ bản · Katakana
  biến âm · Katakana âm ghép.
- Mỗi bài là một hàng theo trường `row` của `kana.yaml` (あ, か, さ, …; ん đi cùng hàng わ). Âm ghép có 11
  hàng 3 chữ, gộp 2–3 hàng một bài (tối đa 9 chữ). Mỗi bảng chữ 20 bài (10 cơ bản + 5 âm đục/bán đục + 5 âm
  ghép), tổng 40 bài. `items` là key kana.
- Ngoài phạm vi R2 (D23): っ nhỏ (âm ngắt), trường âm ー và Katakana mở rộng (ティ, ファ, ヴ…). Dạy ở unit đầu của
  khoá N5 trong R3, cần thêm mục vào `kana.yaml`.
- File `content/ja/kana-units.yaml`, `status: draft`, qua `content-reviewer`.

### Backend
- **`srs`** (module mới):
  - `engine/Sm2Algorithm`: hàm thuần `(state, intervalDays, easeFactor, rating) → (state, intervalDays,
    easeFactor)`; bước học lại 10 phút; không dùng bộ đếm.
  - `engine/QuestionPicker`: chọn kiểu câu hỏi theo trạng thái thẻ. Thẻ `NEW`/`LEARNING` → nhìn chữ chọn âm;
    `REVIEW` → xen kẽ nghe chọn chữ và viết.
  - `SrsService`: tạo thẻ, lấy thẻ đến hạn, ghi lần ôn.
- **`learning`** (module mới): `lesson_progress`, mở khoá bài kế tiếp, kiểm tra bỏ qua, ghép bảng chữ với độ
  thuộc. Gọi `CurriculumService` và `SrsService`, không gọi repository của module khác (ArchUnit luật 2).
- Giới hạn mục mới mỗi ngày: `user_profile.daily_new_items`, tính theo `AccountService.today(userId)` (D7).
- `review_log.question_type` ở R2: `KANA_TO_ROMAJI`, `AUDIO_TO_KANA`, `WRITE_KANA`. Kiểu khác thêm bằng migration
  ở R3.

### API (đề xuất, chốt khi làm bước 5)
| Endpoint | Việc |
|---|---|
| `GET /api/v1/learning/courses/{courseKey}` | Cây unit → bài kèm trạng thái của người dùng (khoá / mở / đang học / xong) |
| `GET /api/v1/learning/lessons/{lessonKey}` | Nội dung một bài (danh sách kana) |
| `POST /api/v1/learning/lessons/{lessonKey}/complete` | Ghi `COMPLETED` + điểm, tạo thẻ SRS cho các mục, mở bài kế |
| `POST /api/v1/learning/units/{unitKey}/test-out` | Qua bài kiểm tra → `TESTED_OUT` cho các bài trong unit |
| `GET /api/v1/learning/kana?script=hiragana` | Bảng chữ kèm độ thuộc (từ thẻ SRS) |
| `GET /api/v1/reviews/due?limit=20` | Thẻ đến hạn, mỗi thẻ đã kèm kiểu câu hỏi |
| `POST /api/v1/reviews/{cardId}` | Ghi lần ôn: `questionType`, `correct` hoặc `rating`, `responseMs` |

### Frontend
- Trang `/kana`: `KanaGrid` (chạm chữ → nghe âm + xem nét), danh sách unit/bài có trạng thái khoá.
- `LessonPlayer` (bản Kana): giới thiệu từng chữ → luyện nhận diện → viết theo nét → tổng kết.
- `ListeningChoice`, `KanaChoice`, `StrokePractice` (xem nét rồi tự đánh giá).
- Trang `/review`: phiên ôn, một câu mỗi lần, phản hồi đúng/sai ngay, mobile-first.
- Bổ sung đủ 208 SVG thứ tự nét Kana vào `public/stroke-order/` (sửa `scripts/vendor-stroke-order-svgs.mjs`
  để lấy danh sách chữ từ `kana.yaml`; giữ header giấy phép AnimCJK).
- Chưa làm điều hướng 4 mục dưới cùng (§6): việc đó thuộc R4. Ở R2 chỉ thêm 2 mục "Kana" và "Ôn tập" vào menu.

## Branch

Từ `dev`, mỗi branch một PR:
1. `phase/r2-kana/content`: `kana-units.yaml` + SVG nét chữ.
2. `phase/r2-kana/srs-learning`: migration, module `srs` + `learning`, API, test (bước 1–5).
3. `phase/r2-kana/frontend`: bước 6–10.

## Checklist

### A. Nội dung
- [x] `content/ja/kana-units.yaml`: 6 unit, bài theo hàng, `items` trỏ key kana; `ContentBundleTest` xanh
- [x] `content-reviewer` cho file unit Kana
- [x] SVG thứ tự nét đủ 208 chữ Kana (script đọc từ `kana.yaml`) — 2026-12-28: tải thêm 126 file, đủ 148 ký tự tạo nên 208 mục
- [ ] (Người làm) duyệt Kana + unit Kana sang `reviewed` — trùng R1 mục G

### B. Schema (mỗi bảng một migration)
- [x] `V34__create_srs_card_table.sql`: exclusive arc 4 cột FK, unique một phần theo từng loại, CHECK
      `state`, `ease_factor >= 1.3`, `UNIQUE (id, user_id)`, index `(user_id, due_at)`
- [x] `V35__create_review_log_table.sql`: FK kép `(card_id, user_id)`, CHECK `rating`, `question_type`, index
      `(user_id, local_date)`
- [x] `V36__create_lesson_progress_table.sql`: PK `(user_id, lesson_id)`, CHECK `status`,
      `completed_at` bắt buộc khi khác `STARTED`, `score BETWEEN 0 AND 100`

### C. Module `srs`
- [x] Entity `SrsCard`, `ReviewLog`; repository
- [x] `engine/Sm2Algorithm` + `Sm2AlgorithmTest` (mọi rating × mọi state, ease không dưới 1.3, học lại 10 phút)
- [x] `engine/QuestionPicker` + test
- [x] `SrsService`: `createCards`, `due`, `review` (dùng `Clock`, `local_date` theo timezone) + unit test

### D. Module `learning`
- [x] Entity `LessonProgress`; repository
- [x] `LearningService`: trạng thái bài, hoàn thành bài (tạo thẻ, tôn trọng giới hạn mục mới/ngày), mở khoá
      tuần tự, test-out, bảng Kana kèm độ thuộc + unit test
- [x] ArchUnit: `learning`/`srs` không dùng repository của module khác; `ai` không phụ thuộc `srs`

### E. API + integration test
- [x] Hằng số trong `ApiPaths.V1.Learning`, `ApiPaths.V1.Reviews`; controller ở `api/v1/`
- [x] `LearningIntegrationTest`: 401, bài bị khoá → 409, hoàn thành bài tạo thẻ, mở bài kế, test-out
- [x] `ReviewIntegrationTest`: thẻ đến hạn theo `Clock` cố định, ghi lần ôn đổi `due_at`, thẻ của người
      khác → 404, ranh giới ngày theo giờ VN — integration test chạy với đồng hồ thật; ranh giới ngày giờ VN kiểm
      bằng `Clock.fixed` ở `AccountServiceTest` và `SrsServiceTest`

### F. Frontend
- [x] `types/domain.ts`, `api/learning.ts`, `api/reviews.ts`, `hooks/useLearning.ts`, `hooks/useReviews.ts`
      (`learningKeys`, `reviewKeys`)
- [x] Mock cho các endpoint mới
- [x] `KanaGrid`, `KanaChoice`, `ListeningChoice`, `StrokePractice`, `LessonPlayer` (Kana) — nhận diện và nghe gộp
      thành `ChoiceQuestion` + `KanaPrompt`/`ListenPrompt`; thêm `KanaQuiz`
- [x] Trang `/kana`, `/review`; thêm vào menu
- [x] Test: lưới Kana, luyện nhận diện chấm đúng/sai, bài bị khoá không mở được, phiên ôn gửi đúng dữ liệu

### G. Cổng kiểm tra và đóng phase
- [x] `./mvnw verify` (có Docker) + `npm run format:check && npm run lint && npm run build && npm run test`
- [ ] Chạy thật: người dùng mới học hết Hiragana, ôn được, bảng chữ hiện độ thuộc
- [x] Cập nhật decision log nếu D19–D22 đổi trong lúc làm

## Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Kana chưa được duyệt → prod không có dữ liệu | Duyệt Kana trước (ít mục, 208 chữ, dễ duyệt); local/test vẫn chạy với `draft` |
| TTS đọc một chữ kana đơn lẻ không chuẩn trên vài máy | Chấp nhận ở R2 (§8); về sau tạo sẵn file audio |
| AnimCJK thiếu SVG cho vài chữ (âm ghép là 2 chữ) | Âm ghép hiển thị nét của từng chữ thành phần; script báo chữ thiếu |
| Phạm vi lớn cho một phase | Chia 3 branch; nội dung có thể làm song song với backend |
