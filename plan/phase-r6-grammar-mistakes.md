# Phase R6 — Ngữ pháp, sổ lỗi tự động, AI theo ngữ cảnh

> Liên quan: `plan/2026-11-17-japanese-learning-path-refactor.md` §4.7, §4.8, §7 (dòng R6), D20, D24, D49–D59.
> Mục tiêu: **vòng học khép kín**. Cái gì làm sai thì app tự nhớ và đưa quay lại đúng lúc; ngữ pháp được ôn như
> từ vựng; AI biết người học đang ở đâu, đã biết gì, hay sai gì.
> Xong khi:
> - Một câu làm sai hôm nay (bài học, luyện tập, nhập vai) xuất hiện lại trong phiên ôn ngày mai.
> - Sau khi làm đúng hai lần ở hai lần ôn khác nhau, câu đó rời sổ lỗi.
> - Mỗi điểm ngữ pháp đã học có thẻ ôn riêng, hỏi bằng câu điền chỗ trống hoặc sắp xếp câu.
> - Menu có trang "Grammar" xem lại mọi điểm ngữ pháp N5, có nút "Ask AI".
> - AI Tutor dùng đúng cấp, từ đã học, ngữ pháp đã học và lỗi gần đây của người học. Hội thoại theo một unit đã học.
>   Lỗi AI tìm thấy được lưu vào sổ lỗi.
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-15). Quyết định D60–D67 trong decision log.

## Hiện trạng (sau R5b)

| Đã có | Vấn đề |
|---|---|
| `skill_attempt` ghi điểm từng câu/kana ở bài học, luyện tập, nhập vai; `source=mistakes` (D55) lấy lượt gần nhất < 50 trong 30 ngày | Lỗi chỉ được **suy ra** khi người học tự mở "My mistakes". Không có gì đưa lỗi quay lại trong phiên ôn, không biết khi nào lỗi đã "sửa xong" |
| SRS cho kana, từ, chữ Hán; trả lời sai thì SM-2 tự xếp lại | Đủ cho từ. Ngữ pháp **chưa có thẻ** (D24 để dành cho R6) dù `srs_card.grammar_point_id` đã có từ V34 (D20) |
| 8 điểm ngữ pháp N5 (unit 1–3), mỗi điểm có cấu trúc, giải thích, ví dụ; hiện trong bài học | Học xong bài thì không còn chỗ nào xem lại; không có trang ngữ pháp |
| AI Tutor: giải thích ngữ pháp, sửa câu, hội thoại theo tình huống, tóm tắt cuối hội thoại có danh sách lỗi (`ConversationMistake`) | `AIContextBuilder` vẫn là bản tạm: ai cũng là "N5", không có từ yếu, không biết bài đang học. Lỗi trong tóm tắt chỉ hiện ra rồi mất. Tình huống tiếng Nhật dùng lại danh sách của tiếng Trung |

## Quyết định đã chốt (2026-12-15)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D60 | Sổ lỗi lưu ở đâu | Bảng mới **`mistake`**, module mới `mistake`. Một dòng là một lỗi của một người học: `source` (`EXERCISE` \| `AI_CONVERSATION`); mục tiêu theo exclusive arc `sentence_id` / `kana_id` / `grammar_point_id` (nhiều nhất một cột; lỗi AI có thể không gắn mục nào); `skill` (bắt buộc với `EXERCISE`); `original`, `corrected`, `explanation` (lỗi AI); `times_wrong`, `fixes` (0–2), `last_wrong_at`, `due_on DATE` (null = không đưa vào phiên ôn), `resolved_at`. Mỗi (người học, mục tiêu, kỹ năng) chỉ có **một** dòng chưa xong (unique index một phần): sai lại thì cập nhật dòng đó. **Ghi lỗi `EXERCISE`** khi một lượt `skill_attempt` có điểm < 50; bỏ qua (null) không phải lỗi. Việc ghi đi qua `SkillService.record` → `MistakeService` trong cùng transaction. Trả lời sai khi ôn **thẻ** không ghi vào sổ, vì SM-2 đã tự xếp lại thẻ đó | Một nơi duy nhất cho mọi lỗi, biết lỗi nào còn mở, khi nào cần ôn, khi nào đã sửa xong. Không nhân đôi việc SM-2 đã làm cho từ vựng. |
| D61 | Khi nào lỗi quay lại, khi nào xong | Lịch kiểu Leitner, đơn giản và tách khỏi SM-2. Sai (< 50): `fixes = 0`, `due_on` = ngày mai theo giờ người học. Lượt 50–79 khi đến hạn: giữ `fixes`, `due_on` = ngày mai. Lượt ≥ 80 khi đến hạn: `fixes + 1`; lần đầu thì `due_on` + 3 ngày, lần thứ hai thì `resolved_at` = bây giờ (xong). Chỉ lượt làm **khi đã đến hạn** (`due_on ≤ hôm nay`) mới được tính là sửa, nên "luyện lại ngay" trong cùng phiên (D59) không xoá lỗi. **Sửa D55**: `source=mistakes` và thẻ "N to practise again" trên trang luyện tập lấy các lỗi đang mở trong sổ, không suy từ `skill_attempt` nữa | Lỗi chỉ coi là sửa xong khi người học còn nhớ sau vài ngày; quy tắc đủ đơn giản để giải thích trên màn hình. |
| D62 | Lỗi quay lại trong phiên ôn | Trang Review: ôn xong thẻ đến hạn (hoặc khi không có thẻ) thì chạy vòng **"Fix your mistakes"** gồm tối đa 10 lỗi đến hạn, cũ nhất trước. Bài tập dựng lại theo kỹ năng của lỗi (`buildPracticeExercises` / `buildKanaExercises`; câu NÓI thì shadowing). Kết quả gửi qua `POST /practice/sessions` (D58): thời gian được tính, sổ lỗi tự cập nhật theo D61. `GET /api/v1/mistakes/due` trả lỗi đến hạn kèm câu/kana. Bước REVIEW của Hôm nay tính cả lỗi đến hạn ("12 cards · 3 mistakes"); bước chỉ "xong" khi hết cả hai | Đúng điều kiện "xong" của R6. Người học không phải tự nhớ vào trang luyện tập. |
| D63 | Thẻ ôn ngữ pháp | `CardTarget.GRAMMAR_POINT`. Hoàn thành bài thì mỗi điểm ngữ pháp của bài thành một thẻ (như từ, D24). Migration bù thẻ cho các bài **đã hoàn thành** trước R6 (trạng thái NEW, đến hạn hôm nay). Hai kiểu hỏi mới: **`GRAMMAR_CLOZE`**: một câu ví dụ bị che phần ngữ pháp, chọn 1 trong 4; **`GRAMMAR_BUILD`**: sắp xếp lại câu ví dụ (dùng lại `SentenceBuilder`). Dựng câu che **tự động** trong `srs/engine/GrammarCloze`: phần cố định của cấu trúc (`N1 は N2 です` → `は`, `です`) có mặt đúng một lần trong câu thì được che; phương án nhiễu lấy từ phần cố định của các điểm ngữ pháp khác cùng cấp và một danh sách trợ từ N5 (`が を に で へ と も の か`). Thẻ đang học hỏi CLOZE; khoảng ôn ≥ 6 ngày thì luân phiên với BUILD; câu ví dụ đổi theo số lần ôn. Có unit test chạy qua **mọi** điểm ngữ pháp N5 trong nội dung: điểm nào cũng phải dựng được ít nhất một câu che | Ngữ pháp được ôn đúng nhịp SRS như từ vựng mà không cần viết thêm nội dung. Câu che tự sinh nên có test bao hết nội dung và được `content-reviewer` duyệt. |
| D64 | Trang ngữ pháp | Mục menu **"Grammar"** (📘) sau "Từ vựng & Tra cứu". `/grammar`: các điểm ngữ pháp của ngôn ngữ đang học, nhóm theo cấp rồi theo unit, nhãn trạng thái theo thẻ ("Not learned yet" / "Learning" / "Familiar" / "Mastered" — dùng lại `MasteryRule`), tìm theo cấu trúc hoặc nghĩa. Điểm chưa học vẫn đọc được (là tài liệu tra cứu) nhưng hiện mờ. `/grammar/:key`: cấu trúc, nghĩa, giải thích, ví dụ có furigana, TTS và tra từ (`WordLookupPopover`), các bài dạy điểm này, số lỗi đang mở có gắn điểm này, nút "Ask AI" (D66). API `GET /api/v1/learning/grammar` và `GET /api/v1/learning/grammar/{key}` trong `learning` (đã ghép nội dung với tiến độ người học). Thẻ ngữ pháp trong bài học có thêm liên kết "Open in grammar book" | Học xong vẫn xem lại được. Lối vào nằm trong menu, rút kinh nghiệm từ R5b (D53). |
| D65 | AI nhận ngữ cảnh thật | Viết lại `AIContextBuilder` để đọc dữ liệu thật qua Service công khai (`LearningService`, `SrsService`, `MistakeService`; không repository, đúng luật ArchUnit). `LearnerContext` gồm: cấp của khoá đang học; tên unit đang học; tối đa 40 từ đã học gần nhất (chữ viết, cách đọc, nghĩa); tối đa 15 điểm ngữ pháp đã học (key + cấu trúc); tối đa 5 lỗi đang mở (câu gốc, kỹ năng). Giới hạn tổng ~2.000 ký tự, cắt theo thứ tự ưu tiên trên; có unit test cho việc cắt. Prompt (`AIPrompts`) thêm luật: dùng chủ yếu từ và ngữ pháp đã học, từ mới phải kèm cách đọc và nghĩa tiếng Việt | Nguyên tắc "chỉ gửi ngữ cảnh liên quan" (PROJECT.md §7) vẫn giữ, nhưng ngữ cảnh giờ là thật. AI nói đúng trình độ thay vì nói chung chung. |
| D66 | "Ask AI" về ngữ pháp | Nút "Ask AI" ở thẻ ngữ pháp trong bài, trang chi tiết ngữ pháp và mỗi lỗi trong sổ. Mở ngăn kéo (`Drawer`) hỏi–đáp: câu gợi ý sẵn ("Explain more simply", "More examples", "Compare with…", với lỗi: "Why is this wrong?") và ô hỏi tự do. `POST /ai/grammar/explain` thêm `grammarKey` (tuỳ chọn) và `mistakeId` (tuỳ chọn, phải là lỗi của chính người học): prompt nhận cấu trúc, giải thích, ví dụ của điểm đó, câu sai/câu đúng nếu có, cùng ngữ cảnh D65. Trả lời bằng tiếng Việt, ví dụ dùng từ đã học. Quota như hiện tại (`AiFeature.GRAMMAR_EXPLAIN`) | "Hỏi AI khi chưa hiểu" ngay tại chỗ đang học (§4.7), không phải sang trang AI Tutor và gõ lại ngữ cảnh. |
| D67 | Hội thoại AI theo unit; lỗi AI vào sổ | Tình huống mới **`UNIT`** với `unitKey` (chỉ unit đã học xong): AI đóng một cảnh dùng từ và ngữ pháp của unit đó. Tiếng Nhật có danh sách tình huống riêng (không dùng lại của tiếng Trung). Trang luyện tập có thẻ "Talk with AI about a unit". Cuối hội thoại, mỗi `ConversationMistake` thành một dòng `mistake` với `source = AI_CONVERSATION`, `due_on = NULL`; gắn `grammar_point_id` khi AI trả về đúng một key trong danh sách ngữ pháp đã gửi (D65), ngoài danh sách thì bỏ qua. Lỗi AI **không bao giờ** được đưa vào phiên ôn (CHECK ở DB: `source = 'EXERCISE' OR due_on IS NULL`). Trong sổ chúng chỉ có "Ask AI" và liên kết tới điểm ngữ pháp | Giữ tinh thần luật 3: AI không xếp lịch ôn, và nhận định của AI (có thể sai) không thành bài ôn tự động. Người học vẫn thấy và hỏi lại được lỗi đó. |

## Thiết kế

### Backend
- **Migration** (tiếp sau V45):
  - `V46__create_mistake_table.sql`:
    - bảng `mistake` theo D60;
    - CHECK `num_nonnulls(sentence_id, kana_id, grammar_point_id) <= 1`;
    - CHECK `source = 'EXERCISE' OR due_on IS NULL`;
    - CHECK `source <> 'EXERCISE' OR (skill IS NOT NULL AND num_nonnulls(sentence_id, kana_id) = 1)`;
    - hai unique index một phần cho lỗi đang mở: `(user_id, sentence_id, skill) WHERE sentence_id IS NOT NULL AND
      resolved_at IS NULL` và `(user_id, kana_id, skill) WHERE kana_id IS NOT NULL AND resolved_at IS NULL`;
    - index `(user_id, due_on) WHERE resolved_at IS NULL`.
  - `V47__widen_question_type_review_log.sql`: thêm `GRAMMAR_CLOZE`, `GRAMMAR_BUILD` vào CHECK của `review_log.question_type`.
  - `V48__backfill_grammar_srs_card.sql`: thẻ `GRAMMAR_POINT` cho mọi điểm ngữ pháp của các bài `lesson_progress` đã hoàn thành (hoặc test-out), bỏ qua thẻ đã có.
- **mistake** (module mới):
  - `domain/Mistake`, `MistakeSource`; `MistakeRepository`;
  - `MistakeService`:
    - `onAttempts(userId, attempts, today)`: ghi hoặc cập nhật lỗi theo D60–D61;
    - `due(userId, today, limit)`, `dueCount(userId, today)`, `openCount(userId, skill)`, `openTargets(userId, skill)` (cho D55);
    - `list(userId, status, page)`;
    - `recordAiMistakes(userId, conversationId, mistakes)` (D67);
    - `recent(userId, limit)` (D65).
  - Engine thuần `engine/MistakeSchedule` (D61) + unit test đủ các nhánh.
  - Controller `mistake/api/v1/MistakeController`:
    - `GET /mistakes?status=open|resolved&page=`;
    - `GET /mistakes/due`.
  - Hằng số trong `ApiPaths`.
- **learning**:
  - `SkillService.record` gọi `MistakeService.onAttempts`.
  - `ProgressService` / `TodayPlanner`: bước REVIEW tính cả lỗi đến hạn (D62).
  - `LearningService.grammarBook(userId)` và `grammarPoint(userId, key)` (D64).
  - Hoàn thành bài thì tạo thẻ ngữ pháp (D63).
- **practice**: `source=mistakes` và số lỗi trên trang luyện tập lấy từ `MistakeService` (sửa D55).
- **srs**:
  - `CardTarget.GRAMMAR_POINT`; `QuestionType.GRAMMAR_CLOZE`, `GRAMMAR_BUILD`;
  - `engine/GrammarCloze` (D63); `QuestionPicker` chọn kiểu hỏi cho thẻ ngữ pháp;
  - `DueCardsResponse` có phần ngữ pháp (câu che, phương án, các mảnh câu);
  - `SrsService.learnedGrammar(userId, limit)`, `recentWords(userId, limit)` cho D65.
- **ai**:
  - `AIContextBuilder` theo D65; `LearnerContext` thêm `unitTitle`, `knownWords`, `knownGrammar`, `openMistakes`;
  - `GrammarExplainApiRequest` thêm `grammarKey`, `mistakeId`;
  - tình huống `UNIT` + `unitKey`; danh sách tình huống tiếng Nhật riêng;
  - cuối hội thoại gọi `MistakeService.recordAiMistakes`.
  - Mọi test vẫn mock `AIProvider`.
- **ArchitectureTest**: thêm luật `mistake` không phụ thuộc `ai`; giữ hai luật `ai` ↛ `srs` hiện có.

### Frontend
- `types/domain.ts`, `api/mistakes.ts`, `hooks/useMistakes.ts` (`mistakeKeys`), `api/learning.ts` thêm grammar book;
  `useFinishPractice` vô hiệu cả `mistakeKeys`.
- `AppLayout`: mục menu "Grammar" (📘).
- `GrammarPage` (`/grammar`) và `GrammarPointPage` (`/grammar/:key`) theo D64.
- `MistakesPage` (`/mistakes`): tab Open / Fixed; mỗi lỗi hiện câu hoặc kana, kỹ năng, số lần sai, ngày ôn tới, tiến độ sửa
  (0/2, 1/2); lỗi AI hiện câu gốc → câu đúng và giải thích. Nút "Practise now" và "Ask AI". Lối vào: trang Me & Progress,
  thẻ lỗi trên trang luyện tập, màn cuối của Review.
- `ReviewPage`: vòng "Fix your mistakes" sau thẻ (D62), dùng lại `SkillPartRunner` và `PracticeResults`. Hai kiểu hỏi
  thẻ ngữ pháp: `GrammarClozeQuestion` (dùng `ChoiceQuestion`) và BUILD (dùng `SentenceBuilder`).
- `AskAiDrawer` (D66): ở `LessonPlayer` (thẻ ngữ pháp), `GrammarPointPage`, `MistakesPage`.
- `AiTutorPage`: chọn tình huống "A unit I learned" kèm `Select` unit; màn tóm tắt ghi "N mistakes saved to your mistake
  book" và liên kết `/mistakes`.
- `TodayPage`: bước Review hiện "· N mistakes".
- Mock mode: sổ lỗi (dùng lại các lượt luyện tập mock), grammar book, thẻ ngữ pháp trong Review, Ask AI.

## Branch

Từ `dev`, mỗi branch một PR, merge theo thứ tự:
1. `phase/r6-grammar-mistakes/backend`: V46–V48, module `mistake` (D60–D62), thẻ ngữ pháp (D63), grammar book API (D64).
2. `phase/r6-grammar-mistakes/ai`: D65–D67, cả backend lẫn phần AI Tutor của frontend.
3. `phase/r6-grammar-mistakes/frontend`: trang ngữ pháp, sổ lỗi, vòng sửa lỗi trong Review, thẻ ngữ pháp, Ask AI.

Không có branch nội dung riêng. Danh sách câu che do `GrammarCloze` sinh ra cho 8 điểm ngữ pháp N5 được `content-reviewer` duyệt
trong PR 1.

## Checklist

### A. Backend — sổ lỗi và ngữ pháp
- [ ] V46 `mistake` + entity + repository; `MistakeSchedule` + unit test (sai, 50–79, đúng lần 1, đúng lần 2, chưa đến hạn)
- [ ] `SkillService.record` → `MistakeService.onAttempts`; một lỗi mở cho mỗi mục; integration test: sai hôm nay → đến hạn
  ngày mai → hai lần đúng ở hai ngày → xong
- [ ] `GET /mistakes`, `GET /mistakes/due` + integration test (401, lỗi của người khác không thấy, 400 `errors`)
- [ ] D55 sửa: `source=mistakes` và số lỗi trên trang luyện tập lấy từ sổ lỗi + test
- [ ] Bước REVIEW của Hôm nay tính lỗi đến hạn + test `TodayPlanner`
- [ ] V47, `CardTarget.GRAMMAR_POINT`, `GRAMMAR_CLOZE`/`GRAMMAR_BUILD`; thẻ ngữ pháp khi hoàn thành bài; V48 bù thẻ
- [ ] `GrammarCloze` + unit test; test chạy qua mọi điểm ngữ pháp N5 của nội dung; `content-reviewer` duyệt danh sách câu che
- [ ] `GET /learning/grammar`, `GET /learning/grammar/{key}` + integration test
- [ ] ArchUnit: `mistake` không phụ thuộc `ai`

### B. AI theo ngữ cảnh
- [ ] `AIContextBuilder` đọc dữ liệu thật (D65) + unit test cắt ngữ cảnh; prompt dùng từ đã học
- [ ] `POST /ai/grammar/explain` nhận `grammarKey`, `mistakeId` (lỗi của người khác → 404) + integration test
- [ ] Tình huống `UNIT` (unit chưa học → 400) và danh sách tình huống tiếng Nhật + test
- [ ] Lỗi trong tóm tắt hội thoại → sổ lỗi, `due_on` null, gắn điểm ngữ pháp khi key hợp lệ + test
- [ ] Frontend AI Tutor: chọn unit, thông báo lỗi đã lưu + test

### C. Frontend
- [ ] Types/API/hooks cho sổ lỗi và grammar book
- [ ] Mục menu "Grammar"; `GrammarPage`, `GrammarPointPage` + test
- [ ] `MistakesPage` + lối vào từ Me & Progress, trang luyện tập, Review + test
- [ ] Review: thẻ ngữ pháp (CLOZE, BUILD) và vòng "Fix your mistakes" + test
- [ ] `AskAiDrawer` ở bài học, trang ngữ pháp, sổ lỗi + test
- [ ] Hôm nay hiện số lỗi đến hạn trong bước Review
- [ ] Mock mode đủ để chạy toàn bộ luồng trên trình duyệt

### D. Đóng phase
- [ ] Trên prod: làm sai một câu khi luyện → hôm sau câu đó có trong Review → đúng hai lần ở hai ngày → rời sổ lỗi
- [ ] Tài khoản đã học unit 1 trước R6 có thẻ ngữ pháp sau khi deploy (V48)
- [ ] Hội thoại AI theo unit 1 dùng đúng từ đã học; lỗi trong tóm tắt có trong sổ lỗi
- [ ] Decision log cập nhật nếu có thay đổi; tick checklist sau khi PR cuối merge

## Ngoài phạm vi R6
- Nội dung ngữ pháp cho unit 4 trở đi và N4 (R7).
- Đưa từ hay quên (thẻ bị "Again" nhiều lần) vào sổ lỗi: SM-2 đã xử lý; có thể thêm mục "Từ hay quên" sau.
- AI tự sinh bài tập cho lỗi AI tìm thấy (cần duyệt nội dung; trái tinh thần luật 3).
- Lưu kết quả của công cụ sửa câu (`/ai/sentence/correct`) vào sổ lỗi: người học tự gõ câu đó để thử, không phải bài tập.
- Nhắc ôn lỗi qua email (R7).
