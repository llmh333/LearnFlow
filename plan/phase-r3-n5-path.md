# Phase R3 — Lộ trình N5

> Nguồn yêu cầu: `plan/2026-11-17-japanese-learning-path-refactor.md` §4.3, §4.5, §7 (R3), D14, D18, D20, D23.
> Mục tiêu: học được bài N5 theo lộ trình — từ vựng, chữ Hán, ngữ pháp, câu ví dụ — và ôn từ/chữ Hán bằng nhiều
> kiểu hỏi.
> Xong khi: một người dùng thử học trọn Unit 1 N5 từ đầu tới cuối (giới thiệu → luyện → lưu bài → ôn được các từ
> vừa học).
> Trạng thái: **code đã merge** (PR #62, #63, #64 — 2026-12-05; CI xanh, gồm integration test R3). Còn mở: người
> duyệt nội dung, SVG nét Kana, chạy thật với backend. Quyết định D24–D28 trong decision log.

## Hiện trạng (sau R2)

| Đã có | Chưa có |
|---|---|
| `lesson_progress`, mở khoá tuần tự, test-out (R2, chạy cho mọi khoá) | `LessonContentResponse` chỉ trả kana; bài N5 không chơi được |
| `srs_card` có sẵn cột `word_id`, `han_character_id`, `grammar_point_id` (D20) | Tạo thẻ và hỏi thẻ cho từ, chữ Hán; `review_log.question_type` chỉ có 3 kiểu kana |
| N5 Unit 1–3 (6 bài, 51 từ, 103 kanji, 8 điểm ngữ pháp, 24 câu), đều `draft` | Unit dạy っ, ー, Katakana mở rộng (D23) |
| Trang `/kana`, `LessonPlayer` cho kana, `/review` cho thẻ kana | Trang lộ trình chung cho mọi khoá; furigana; ô gõ kana |
| Từ điển `/vocabulary` | Nút "Thêm vào ôn tập" cho từ trong từ điển |

## Quyết định đã chốt (2026-12-05)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D24 | Mục nào của bài N5 thành thẻ ôn? | **Từ và chữ Hán** thành thẻ khi hoàn thành bài. Ngữ pháp và câu ví dụ không có thẻ ở R3; thẻ ngữ pháp làm ở R6 cùng sổ lỗi | Hỏi ngữ pháp cần bài tập riêng (điền trợ từ, ghép câu: R5–R6). Từ và chữ Hán hỏi được ngay bằng trắc nghiệm/gõ. |
| D25 | Kiểu hỏi cho từ và chữ Hán | Từ: `NEW`/`LEARNING`/`RELEARNING` → nhìn từ (có furigana) chọn nghĩa; `REVIEW` dưới 6 ngày → nghe chọn nghĩa; từ 6 ngày → nghĩa gõ kana, xen kẽ (theo id thẻ) với nhìn chữ Hán chọn cách đọc nếu từ có chữ Hán. Chữ Hán: chưa thuộc → nhìn chữ chọn nghĩa (kèm âm Hán Việt); `REVIEW` → nhìn chữ chọn cách đọc | Đúng §4.5 "từ mới bắt đầu bằng kiểu dễ"; người Việt nhớ chữ Hán qua âm Hán Việt. |
| D26 | Ô gõ kana | Người dùng gõ **romaji hoặc kana**; client đổi romaji → hiragana (hàm thuần `lib/romajiToKana`), so khớp sau khi chuẩn hoá (katakana → hiragana, bỏ khoảng trắng). Client gửi `correct` như R2 | Không phải ai cũng có bàn phím tiếng Nhật trên điện thoại; không thêm dependency. |
| D27 | Hoãn gì ra khỏi R3 | `user_word` ("Từ của tôi" tự nhập) → **R5** cùng "chạm từ để thêm vào ôn tập" trong bài đọc. `activity_log` → **R4** cùng streak. Không khoá chéo giữa khoá Kana và N5; xếp lớp ở onboarding là R4 | R3 tập trung vào "học trọn Unit 1 N5"; mỗi mục hoãn đều có phase nhận rõ ràng. |
| D28 | Điều hướng và furigana | Route chung `/courses/:courseKey` và `/lessons/:lessonKey` (route `/kana/lessons/:key` cũ chuyển hướng sang); `/kana` giữ làm trang bảng chữ. Furigana ở R3 là `<ruby>` cho **cả từ**; căn furigana theo từng chữ Hán để R5 | Một trình phát bài cho mọi khoá; căn theo chữ cần dữ liệu tách chữ chưa có. |

D23 làm theo cách: unit mới `ja.n5.u00` "Âm ngắt, trường âm và Katakana mở rộng" đứng đầu khoá N5 (đổi `position`
của u01–u03, key giữ nguyên), dạy bằng từ thật (きって, コーヒー, パーティー…), không thêm chữ vào bảng `kana`.

## Thiết kế

### Nội dung
- `content/ja/n5/unit-00.yaml`: 3 bài — っ/ッ, trường âm (ー và nguyên âm dài trong hiragana), Katakana mở rộng;
  mỗi bài 6–8 từ N5 có sẵn trong danh sách V22 nếu được (key trùng để YAML ghi đè), `status: draft`.
- Đổi `position` u01–u03 thành 2–4. Qua `content-reviewer`.

### Backend
- **Migration** `V37__widen_question_type_review_log.sql`: thay CHECK `question_type` bằng danh sách mới:
  `WORD_TO_MEANING`, `AUDIO_TO_MEANING`, `MEANING_TO_KANA`, `WORD_TO_READING`, `KANJI_TO_MEANING`,
  `KANJI_TO_READING` (giữ 3 kiểu kana).
- **curriculum**: `LessonContentResponse` thêm `words`, `characters`, `grammar`, `sentences` (DTO mới
  `WordItemResponse`, `HanCharacterItemResponse`, `GrammarItemResponse`, `SentenceItemResponse`); đọc từ/chữ Hán
  theo id và theo cấp (cho đáp án nhiễu).
- **srs**: `createWordCards`, `createHanCharacterCards`; `due` hỏi được cả 3 loại thẻ (`ReviewCardResponse` thêm
  `word`, `character`, nullable như `kana`); `QuestionPicker.forWord`, `forHanCharacter` (D25); đáp án nhiễu lấy
  từ cùng cấp, không trùng nghĩa/cách đọc với đáp án.
- **learning**: hoàn thành bài tạo thẻ cho kana, từ, chữ Hán; test-out cũng vậy. `kanaChart` giữ nguyên.
- **API mới**: `POST /api/v1/reviews/words/{wordId}` — thêm một từ của từ điển vào ôn tập (idempotent, 201/200).

### Frontend
- `lib/romajiToKana.ts` (+ test đủ bảng, âm ghép, っ từ phụ âm đôi, `n'`), `lib/furigana.ts` nếu cần.
- Component: `RubyText` (furigana cả từ), `TypingAnswer` (ô gõ romaji/kana, đổi trực tiếp khi gõ),
  `WordCard`, `HanCharacterCard`, `GrammarCard`, `SentenceCard` cho phần giới thiệu.
- `LessonPlayer` chung: phần giới thiệu theo loại mục → phần luyện (từ: chọn nghĩa; chữ Hán: chọn nghĩa; câu ví
  dụ: đọc câu chọn nghĩa — kiểm tra ngữ pháp vừa học) → tổng kết. Bài kana giữ luồng R2.
- Trang `CoursePage` (`/courses/:courseKey`) dựng từ code của `KanaPage`; mục menu "Lộ trình" liệt kê khoá
  (Kana, N5) kèm tiến độ; `LessonPage` chuyển sang `/lessons/:lessonKey`.
- `/review` hỏi được 6 kiểu mới; từ điển có nút "Thêm vào ôn tập".

## Branch

Từ `dev`, mỗi branch một PR, merge theo thứ tự:
1. `phase/r3-n5-path/content`: `unit-00.yaml`, đổi vị trí unit.
2. `phase/r3-n5-path/backend`: migration, curriculum/srs/learning, API, test.
3. `phase/r3-n5-path/frontend`: bước 6–10.

## Checklist

### A. Nội dung
- [x] `content/ja/n5/unit-00.yaml`: 3 bài っ, trường âm, Katakana mở rộng; `ContentBundleTest` xanh
- [x] Đổi `position` u01–u03 → 2–4 (key giữ nguyên)
- [x] `content-reviewer` cho unit-00
- [ ] (Người làm) duyệt N5 Unit 0–1 sang `reviewed` (kèm Kana, Waller — R1/R2 còn mở)

### B. Schema
- [x] `V37__widen_question_type_review_log.sql`

### C. curriculum + srs
- [x] `LessonContentResponse` đủ 5 loại mục; DTO mục; repository đọc theo id/cấp
- [x] `QuestionPicker.forWord`, `forHanCharacter` + test (mọi trạng thái, xen kẽ theo id, từ không có chữ Hán)
- [x] Đáp án nhiễu cho nghĩa/cách đọc: không trùng đáp án, cùng cấp + test
- [x] `SrsService`: tạo thẻ từ/chữ Hán, `due` 3 loại thẻ + unit test

### D. learning + API
- [x] Hoàn thành bài/test-out tạo thẻ cho cả từ và chữ Hán + unit test
- [x] `POST /api/v1/reviews/words/{wordId}` (404 từ không tồn tại, gọi lại không tạo thẻ thứ hai)
- [x] Integration test: chơi bài N5 Unit 1 bài 1 → thẻ từ đến hạn với kiểu `WORD_TO_MEANING`; 401; 404 — chạy bằng bài
      `ja.n5.u00.l01` (bài N5 đầu tiên sau khi thêm unit 0)

### E. Frontend
- [x] `types/domain.ts`, `api/learning.ts`, `api/reviews.ts`, hooks; mock cho bài N5 và thẻ từ
- [x] `lib/romajiToKana.ts` + test
- [x] `RubyText`, `TypingAnswer`, thẻ giới thiệu 4 loại mục; `LessonPlayer` chung
- [x] `CoursePage`, trang danh sách khoá ("Lộ trình"), `LessonPage` ở `/lessons/:key` (+ chuyển hướng route cũ)
- [x] `/review` hỏi 6 kiểu mới; từ điển "Thêm vào ôn tập"
- [x] Test: gõ romaji ra kana và chấm đúng, bài N5 đi qua đủ 4 loại mục, ôn thẻ từ gửi đúng dữ liệu — đủ loại mục kiểm
      ở `lessonQuiz.test.ts`; `LessonPlayer.test.tsx` chơi trọn một bài từ vựng

### F. Việc R2 còn mở
- [x] Vendor SVG nét chữ Kana (2026-12-28, người dùng đồng ý; 126 file còn thiếu)
- [ ] Chạy thật với backend: người dùng mới học hết Hiragana, ôn được (cần Docker cho Postgres local)

### G. Cổng kiểm tra và đóng phase
- [x] `./mvnw verify` (CI) + `npm run format:check && npm run lint && npm run build && npm run test`
- [ ] Chạy thật: học trọn N5 Unit 1, ôn được từ vừa học
- [x] Cập nhật decision log nếu D24–D28 đổi trong lúc làm

## Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Nghĩa tiếng Việt AI dịch sai sắc thái làm đáp án nhiễu gây nhầm | Đáp án nhiễu chỉ lấy nghĩa đầu của từ khác; nội dung vẫn qua người duyệt |
| Romaji có nhiều cách viết (si/shi, tu/tsu, ou/oo) | `romajiToKana` nhận cả Hepburn và Kunrei; so khớp sau chuẩn hoá |
| Bài N5 dài (10–17 mục) vượt ~10 phút | Phần luyện lấy tối đa 10 câu hỏi; giới thiệu cho phép lướt |
| Nội dung N5 chưa duyệt → prod trống | Duyệt Unit 0–1 trước; local/test vẫn chạy với `draft` |
