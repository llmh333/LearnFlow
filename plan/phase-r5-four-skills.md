# Phase R5 — Nghe, Nói, Đọc (đủ 4 kỹ năng)

> Nguồn yêu cầu: `plan/2026-11-17-japanese-learning-path-refactor.md` §4.3, §4.4, §4.6, §4.9, §7 (R5), D5, D27, D28,
> D29, D31.
> Mục tiêu: mỗi bài N5 luyện đủ **nghe, nói, đọc, viết** — không chỉ thuộc nghĩa từ — và trang Hôm nay/tiến độ biết
> người học yếu kỹ năng nào.
> Xong khi: học một bài N5 bất kỳ thì gặp đủ 4 loại bài tập (chép chính tả, shadowing, đọc hội thoại có furigana và
> chạm từ để tra, ghép câu); trang tiến độ hiện biểu đồ 4 kỹ năng; trang Hôm nay có bước "luyện kỹ năng yếu nhất".
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-13). Quyết định D44–D52 trong decision log.

## Hiện trạng (sau R4)

| Đã có | Chưa có |
|---|---|
| N5 unit 0–3: 9 bài, mỗi bài 6–11 mục (từ, chữ Hán, 1 điểm ngữ pháp, câu ví dụ) | Hội thoại/bài đọc (`passage` mới chỉ là tên trong thiết kế DB) |
| `sentence`: `text`, `reading` (cả câu), `translationVi/En` | Furigana theo từng chữ Hán (D28 hoãn sang R5); chạm từ để tra |
| `LessonPlayer`: giới thiệu mục → quiz (`lib/lessonQuiz.ts`: kana/từ/chữ Hán/câu) | Bài tập nghe chép, nói, đọc hiểu, ghép câu |
| TTS `ja-JP` (`lib/speech.ts`), `romajiToKana`, `TypingAnswer`, `RubyText` (furigana cả từ) | Nhận dạng giọng nói, chỉnh tốc độ đọc |
| `review_log.question_type` (9 kiểu), `activity_log` (bài/test-out), streak, `TodayPlanner` 3 bước | Điểm theo kỹ năng, biểu đồ 4 kỹ năng, bước "kỹ năng yếu nhất" (D29, D31 hoãn) |
| Thêm từ của từ điển vào ôn tập (`useAddWordToReview`) | "Từ của tôi" `user_word` (D27 hẹn R5 — xem D47) |

## Quyết định đã chốt (2026-12-13)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D44 | Mô hình hội thoại/bài đọc | Bảng `passage` (`key`, `kind` `DIALOGUE`/`READING`, `title`, `status`, `source`) + `passage_line` (`passage_id`, `position`, `speaker` tuỳ chọn, `sentence_id` FK). Mỗi dòng **là một `sentence`** nên có sẵn cách đọc, nghĩa, TTS. **Passage nêu bài của nó** (`passage.lesson_id` UNIQUE), bài không liệt kê passage — prod bỏ mục `draft`, nên bài `reviewed` liệt kê passage nháp sẽ làm app không khởi động. Mỗi bài N5 unit 1–3 **một** passage 4–8 dòng chỉ dùng từ/ngữ pháp đã học tới bài đó; unit 0 (chỉ luyện phát âm, chưa có ngữ pháp) không có passage, phần đọc của nó dùng từ của bài | §4.3 "1 hội thoại ngắn hoặc đoạn đọc mỗi bài"; dùng lại `sentence` thay vì lặp cột. |
| D45 | Furigana theo chữ Hán | Câu có thêm trường `furigana` dạng ngoặc: `先生[せんせい]はあそこよ。` (cột `sentence.furigana TEXT NULL`). Bộ nạp nội dung **kiểm tất định**: bỏ phần `[...]` phải ra đúng `text`; ghép cách đọc phải ra đúng `reading` (bỏ dấu câu). Bản nháp do `scripts/content/enrich-ai.ts` sinh, qua `content-reviewer` rồi người duyệt. Không thêm thư viện tách từ | Thoả D28 mà không thêm dependency; sai lệch bị bộ nạp chặn chứ không lọt lên UI. Câu chưa có `furigana` vẫn hiện ruby cả câu như R3. |
| D46 | Chạm từ để tra | Chạm một chữ trong câu → backend tìm **từ dài nhất phủ** vị trí đó trong `word` (so `written` rồi `reading`; từ `draft` chỉ hiện nơi bật `include-drafts`): `GET /api/v1/dictionary/lookup?text=…&offset=…`. Thuật toán thuần `curriculum/engine/WordMatcher`. Popover hiện cách đọc, nghĩa tiếng Việt, nút nghe và "Thêm vào ôn tập" | Không phải chú thích tay từng từ trong mọi câu; từ điển đã có 1.385 từ N5–N4. Không khớp → popover "Chưa có trong từ điển". |
| D47 | "Từ của tôi" (`user_word`) | **Hoãn sang sau R7** (sửa D27). R5 chỉ làm "chạm từ → thêm vào ôn tập" bằng thẻ của `jp_word` đã có | Nội dung là dữ liệu đã duyệt (D4); từ tự nhập không có nghĩa/cách đọc được kiểm, và chưa ai cần khi mọi từ của bài đã có trong từ điển. |
| D48 | Bài tập 4 kỹ năng trong bài | Sau quiz hiện tại, `LessonPlayer` thêm các phần, sinh **tất định** từ nội dung bài (`lib/skillExercises.ts`, không cần nội dung mới ngoài passage): **Nghe** — nghe câu rồi gõ kana (chép chính tả, tốc độ 0.7× / 1×) và nghe dòng hội thoại rồi chọn nghĩa; **Nói** — shadowing 2–3 câu (nghe → nói → chấm mềm, D50); **Đọc** — đọc passage (bật/tắt furigana và bản dịch, chạm từ), rồi 2 câu hỏi chọn nghĩa của một dòng; **Viết** — ghép câu từ các mảnh xáo trộn (cắt theo `furigana`/dấu câu) và gõ kana như quiz hiện có. Mỗi phần có thể "Bỏ qua" (mic không có, đang ở nơi công cộng) | Đạt "mỗi bài N5 có bài tập cho cả 4 kỹ năng" chỉ với dữ liệu đã duyệt (D4: không sinh nội dung lúc học). |
| D49 | Ghi điểm kỹ năng | Bảng `skill_attempt` (`user_id`, `occurred_at`, `local_date`, `skill` `LISTENING`/`SPEAKING`/`READING`/`WRITING`, `lesson_id` FK tuỳ chọn, `sentence_id` FK tuỳ chọn, `score` 0–100, `skipped`). Bỏ qua thì `skipped = true`, không tính điểm. Lượt ôn **không** chép vào đây; điểm kỹ năng của ôn tập suy từ `review_log.question_type` (`AUDIO_*` → nghe, `MEANING_TO_KANA`/`WRITE_KANA` → viết, còn lại → đọc) | Giống D29: không lặp dữ liệu suy ra được. Biểu đồ = điểm trung bình 30 ngày mỗi kỹ năng (ôn tập: tỉ lệ trả lời đúng). |
| D50 | Chấm phát âm | Web Speech API `ja-JP` (D5). Chuẩn hoá cả hai phía (katakana → hiragana, bỏ dấu câu và khoảng trắng), so với **cả** `text` và `reading`, lấy điểm cao hơn: `score = 100 × (1 − khoảng cách Levenshtein / độ dài câu mẫu)`. ≥ 80 "Tốt", 50–79 "Gần đúng", < 50 "Thử lại". Trình duyệt không hỗ trợ (Firefox) → tự đánh giá 3 mức. Ghi âm `MediaRecorder` chỉ giữ trong trình duyệt để nghe lại, **không** tải lên server | Miễn phí, chấm mềm để người học không sợ sai (§1.4). Nhận dạng hay trả chữ Hán nên phải so cả `text`. |
| D51 | Quyền riêng tư khi dùng mic | Lần đầu bật mic: hộp thoại nói rõ Chrome gửi âm thanh tới Google để nhận dạng, LearnFlow không lưu âm thanh; đồng ý lưu ở `localStorage`. Trang quyền riêng tư (nếu có) thêm một dòng | Lưu ý ở §4.6. |
| D52 | Bước "kỹ năng yếu nhất" của Hôm nay | `TodayPlanner` thêm bước 4 khi `dailyMinutes ≥ 10` và đã xong ≥ 1 bài của khoá có cấp (không tính Kana): luyện kỹ năng có điểm 14 ngày thấp nhất (chưa có điểm nào coi là 0; hoà thì theo thứ tự nói → nghe → đọc → viết). Phiên 5 câu lấy từ các bài đã xong, route `/practice/:skill`. Module mới `practice` (§5) chỉ đọc `curriculum`/`learning` qua Service | Hoàn thành D31; nói xếp trước vì người học thường né luyện nói nhất. |

## Thiết kế

### Nội dung
- `passages:` trong YAML (`content/ja/n5/passages.yaml`; định dạng ở `.claude/rules/content.md`):
  ```yaml
  passages:
    - key: ja.passage.n5.u01.l02
      kind: DIALOGUE
      title: Gặp bạn mới
      status: draft
      source: ai
      lesson: ja.n5.u01.l02
      lines:
        - { speaker: 'Mai', sentence: ja.sentence.hajimemashite-mai-desu }
        - { speaker: 'Tanaka', sentence: ja.sentence.hajimemashite-tanaka-desu }
  ```
- 6 passage cho N5 bài u01.l01–u03.l02 (câu mới AI nháp, chỉ dùng từ và ngữ pháp đã học tới bài đó).
- Thêm `furigana` cho mọi câu N5 hiện có và câu mới của passage.
- Mọi nội dung mới qua subagent `content-reviewer`, rồi chủ dự án duyệt sang `reviewed` (D40).

### Backend
- **Migration** (số theo thứ tự merge, tiếp sau V39):
  - `V40__create_passage_table.sql` (`lesson_id` UNIQUE), `V41__create_passage_line_table.sql`
    (PK `(passage_id, position)`).
  - `V42__add_furigana_example_sentence.sql`: `example_sentence.furigana TEXT NULL`.
  - `V43__create_skill_attempt_table.sql`: CHECK `skill`, `score BETWEEN 0 AND 100`; index `(user_id, local_date)`.
- **curriculum**: `Passage`, `PassageLine` entity + repository; `ContentBundle`/`ContentImporter` đọc `passages`,
  `furigana` và kiểm D45; `LessonDetailResponse` thêm passage (các dòng kèm câu đầy đủ) và `furigana` của câu;
  `engine/FuriganaParser` (tách ngoặc thành đoạn `{text, reading}`, kiểm khớp) + `engine/WordMatcher` (D46) + test;
  `GET /api/v1/dictionary/lookup`.
- **learning**: `SkillAttempt` entity; `POST /api/v1/learning/skill-attempts` (lô nhiều lượt khi xong một phần bài);
  `TodayPlanner` thêm bước D52; `GET /learning/progress` thêm `skills` (4 điểm 30 ngày).
- **srs**: `SrsService` thêm thống kê đúng/sai theo `question_type` trong khoảng ngày (learning không đọc repository
  của srs).
- **practice** (module mới): `GET /api/v1/practice/{skill}` → 5 câu từ bài đã xong, ưu tiên câu điểm thấp/chưa luyện.

### Frontend
- `RubyText` nhận `furigana`: ruby theo từng chữ Hán; không có thì như cũ.
- `lib/furigana.ts` (đọc ngoặc), `lib/japaneseText.ts` (chuẩn hoá, Levenshtein, điểm D50), `lib/skillExercises.ts`
  (sinh bài tập D48) — hàm thuần, có test.
- `lib/speechRecognition.ts`: bọc `SpeechRecognition`/`webkitSpeechRecognition` (khai báo kiểu tay, không thêm
  dependency); `speak()` nhận `rate`.
- Component: `DictationExercise`, `ShadowingExercise` (kèm hộp thoại D51), `PassageReader` (ruby, bật/tắt dịch, chạm
  từ → `WordLookupPopover`), `SentenceBuilder` (ghép câu).
- `LessonPlayer`: thêm các phần sau quiz, thanh tiến độ tính cả phần mới; gửi `skill-attempts` khi xong mỗi phần.
- `PracticePage` (`/practice/:skill`); Today hiện bước mới; trang tiến độ có biểu đồ 4 kỹ năng (thanh ngang bằng
  antd `Progress`, không thêm thư viện biểu đồ).

## Branch

Từ `dev`, mỗi branch một PR, merge theo thứ tự:
1. `phase/r5-four-skills/content`: V40–V42, `passages`/`furigana` trong bộ nạp + `content.md`, 6 passage, furigana.
2. `phase/r5-four-skills/backend`: V43, lookup, skill attempts, progress, Today, module `practice`.
3. `phase/r5-four-skills/frontend`: furigana, bài tập 4 kỹ năng, chạm từ, luyện tập, biểu đồ.

## Checklist

### A. Nội dung
- [x] V40–V42; entity `Passage`, `PassageLine`; `ExampleSentence.furigana`
- [x] `ContentBundle`/`ContentImporter`: đọc `passages` + `furigana`, kiểm D45; `content.md` cập nhật định dạng
- [x] `engine/FuriganaParser` + test (khớp, lệch `text`, lệch `reading`, câu không có chữ Hán)
- [x] `furigana` cho mọi câu N5 hiện có (qua `content-reviewer`)
- [x] 6 passage N5 unit 1–3 (qua `content-reviewer`); `ContentBundleTest` xanh
- [ ] (Người làm) duyệt passage + furigana sang `reviewed`

### B. Backend
- [x] `LessonDetailResponse` có passage và `furigana`; integration test
- [x] `engine/WordMatcher` + test; `GET /dictionary/lookup` + integration test (401, không khớp, khớp dài nhất)
- [x] V43 `skill_attempt`; `POST /learning/skill-attempts` + test (401, 400 `errors`, `lesson_id` không tồn tại)
- [x] `SrsService` thống kê theo `question_type`; `progress.skills` (D49) + test
- [x] `TodayPlanner` bước "kỹ năng yếu nhất" (D52) + test đủ nhánh
- [x] Module `practice`: `GET /practice/{skill}` + integration test; luật ArchUnit cho module mới

### C. Frontend
- [x] `types/domain.ts`, `api/`, `hooks/` cho passage, lookup, skill attempts, practice
- [x] `lib/furigana.ts`, `lib/japaneseText.ts`, `lib/skillExercises.ts` + test
- [x] `RubyText` theo từng chữ Hán
- [x] `DictationExercise` (tốc độ 0.7×/1×, gõ romaji ra kana) + test
- [x] `ShadowingExercise` + hộp thoại quyền riêng tư (D51) + tự đánh giá khi không hỗ trợ + test — ghi âm nghe lại (MediaRecorder) hoãn, xem D50
- [x] `PassageReader` + `WordLookupPopover` (thêm vào ôn tập) + test
- [x] `SentenceBuilder` + test
- [x] `LessonPlayer` chạy đủ các phần, gửi `skill-attempts`, "Bỏ qua" từng phần + test
- [x] `PracticePage`, bước mới ở Today, biểu đồ 4 kỹ năng ở trang tiến độ + test

### D. Đóng phase
- [ ] Chạy thật trên Chrome (desktop + Android): học trọn một bài N5 qua đủ 4 phần, mic hoạt động
- [ ] Chạy thật trên Firefox: shadowing rơi về tự đánh giá
- [ ] Decision log cập nhật nếu có thay đổi; tick checklist sau khi PR cuối merge

## Ngoài phạm vi R5
- "Từ của tôi" tự nhập (D47), chấm nét vẽ chữ (D21), chấm phát âm trả phí (D5).
- Thẻ ôn cho ngữ pháp và câu, sổ lỗi tự động: R6 (D24).
- Âm thanh người thật: vẫn TTS của trình duyệt.
