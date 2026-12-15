# Phase R5b — Luyện tập (trang riêng, nhập vai hội thoại)

> Nguồn yêu cầu: phản hồi của chủ dự án sau khi R5 lên prod (2026-12-15): phần luyện tập "phụ thuộc quá nhiều vào
> phần ôn tập, không có chỗ để bấm vào, không hỗ trợ được người dùng, không có gì nổi bật".
> Liên quan: `plan/2026-11-17-japanese-learning-path-refactor.md` §4.6, §4.9, D29, D48–D52.
> Mục tiêu: luyện tập là **một nơi người học tự tìm đến**, không chỉ là một bước phụ của trang Hôm nay. Có một trải
> nghiệm nổi bật (nhập vai hội thoại), đo kỹ năng bằng bài tập kỹ năng thật, và thời gian luyện được ghi nhận.
> Xong khi:
> - Menu có mục "Practice". Người mới học Kana cũng luyện được ngay.
> - Người học chọn được kỹ năng, độ dài và nguồn câu; cuối phiên luyện lại được các câu yếu.
> - Nhập vai được mọi hội thoại của các bài đã học: nghe nhân vật kia, nói lời của mình, được chấm từng câu.
> - Biểu đồ 4 kỹ năng chỉ tính từ bài tập kỹ năng; kết quả ôn tập hiện riêng là "Ghi nhớ".
> - Phút luyện tập được cộng vào mục tiêu ngày và streak.
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-15). Quyết định D53–D59 trong decision log.
> Làm **trước R6**, vì R6 (sổ lỗi, AI theo ngữ cảnh) sẽ cắm vào trang luyện tập này.

## Hiện trạng (sau R5)

| Đã có | Vấn đề |
|---|---|
| `GET /practice/{skill}`: 5 câu từ các bài đã xong, ưu tiên câu chưa luyện hoặc điểm thấp (`PracticePicker`) | Lối vào duy nhất là bước PRACTICE trên Hôm nay. Bước này chỉ hiện khi mục tiêu ≥ 10 phút, đã xong một bài N5 và có "kỹ năng yếu nhất". Menu không có mục nào; người học Kana không bao giờ thấy |
| `PracticePage` `/practice/:skill`: chạy bài tập của `lib/skillExercises.ts`, màn "Practice done!" | Không chọn được gì: cố định 5 câu, cùng loại bài tập đã gặp trong bài. Màn kết thúc không có điểm từng câu, không luyện lại được |
| Điểm 4 kỹ năng (D49) = `skill_attempt` + câu trả lời ôn tập suy theo `question_type` | Ôn tập chiếm phần lớn số lượt, nên biểu đồ phản ánh việc ôn chứ không phản ánh kỹ năng. "Nói" chỉ có điểm khi đã luyện nói. Kỹ năng yếu nhất (D52) bị lệch theo |
| Passage `DIALOGUE` có `speaker` cho từng dòng (6 hội thoại N5 unit 1–3), TTS, nhận dạng giọng nói, chấm D50 | Hội thoại chỉ để đọc; chưa có chỗ nào cho người học **nói** trong một cuộc hội thoại |
| `activity_log` (LESSON, TEST_OUT) + thời gian trả lời ôn tập → phút học và streak | Thời gian luyện tập **không** được tính, nên luyện 15 phút vẫn không giữ được streak |

## Quyết định đã chốt (2026-12-15)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D53 | Lối vào luyện tập | Mục menu **"Practice"** (giữa Review và Từ vựng), route `/practice` là **trang luyện tập**. Trang gồm thẻ "Nhập vai hội thoại" (D57) ở trên cùng; 4 thẻ kỹ năng (điểm 30 ngày, số lượt, nút "Luyện ngay"), thẻ kỹ năng yếu nhất được đánh dấu "Gợi ý"; thẻ "Câu cần luyện lại" khi có câu sai (D55). `/practice/:skill` vẫn là phiên luyện. Bước PRACTICE của Hôm nay giữ nguyên điều kiện D52 nhưng bỏ yêu cầu "khoá có cấp" (D56) | Người học tự tìm được chỗ luyện; Hôm nay chỉ còn là lối tắt. |
| D54 | Điểm kỹ năng tách khỏi ôn tập | **Sửa D49/D52**: điểm 4 kỹ năng và kỹ năng yếu nhất chỉ tính từ `skill_attempt` (phần kỹ năng trong bài + luyện tập), không suy từ `review_log` nữa. Kỹ năng chưa có lượt nào: điểm `null`, xếp **trước** mọi kỹ năng có điểm khi chọn kỹ năng yếu nhất (hoà theo thứ tự D52). Trang tiến độ thêm chỉ số riêng **"Ghi nhớ"** = tỉ lệ trả lời đúng của ôn tập 30 ngày (`SrsService.answerCountsSince` đã có) | Biểu đồ phản ánh đúng kỹ năng đã luyện; ôn tập vẫn được ghi nhận nhưng ở đúng chỗ. |
| D55 | Tuỳ chọn phiên luyện | `GET /api/v1/practice/{skill}?size=&source=&unit=`. `size` 5 / 10 / 20 (mặc định 10). `source`: `mixed` (mặc định, như `PracticePicker`), `unit` (chỉ các bài đã xong của một unit, `unit=<unitKey>`), `mistakes` (câu có lượt **gần nhất** của kỹ năng đó < 50 điểm trong 30 ngày). Thiếu câu thì trả ít hơn `size`; `mistakes` rỗng thì trang báo "Không có câu nào cần luyện lại". `GET /api/v1/practice` trả tóm tắt cho trang luyện tập: mỗi kỹ năng có điểm, số lượt, có mở chưa (D56), số câu cần luyện lại; danh sách unit đã học | Người học chọn được thứ mình cần; "luyện lại câu sai" là cách hỗ trợ cụ thể nhất. |
| D56 | Luyện tập cho người học Kana | Nguồn của phiên mở rộng sang **kana đã học** (bài Kana đã xong): **Nghe**: nghe một chữ rồi chọn trong 4 chữ; **Đọc**: chữ → chọn romaji; **Viết**: romaji → gõ kana (`TypingAnswer` đã có). **Nói** cần câu, nên chỉ mở khi đã xong một bài có câu; khi chưa mở, thẻ ghi "Mở sau bài N5 đầu tiên". Lượt kana ghi `skill_attempt` với `kana_id` (cột mới, xem Backend); `sentence_id` và `kana_id` không cùng có giá trị | Người mới đăng ký luyện được ngay ngày đầu. Nhận dạng giọng nói cho từng chữ kana đơn lẻ không đáng tin, nên không làm. |
| D57 | Nhập vai hội thoại (điểm nhấn) | Route `/practice/roleplay`: danh sách hội thoại (`DIALOGUE`) của các bài đã xong, kèm bài, số dòng, điểm cao nhất. Chọn hội thoại → chọn vai → chọn mức: **"Có chữ"** (hiện câu tiếng Nhật có furigana) hoặc **"Thử thách"** (chỉ hiện nghĩa tiếng Việt, phải tự nhớ câu). Luồng: các dòng của vai kia hiện dạng tin nhắn và được đọc bằng TTS; tới lượt mình thì bấm mic và nói, được chấm theo D50 rồi hội thoại đi tiếp. Mỗi dòng được thử lại một lần; không hỗ trợ mic thì tự đánh giá (như shadowing). Cuối bài: điểm từng dòng, nút "Nghe lại cả hội thoại" và "Đổi vai". Mỗi dòng của người học ghi một lượt `SPEAKING` (`sentence_id`) | Dùng lại toàn bộ hạ tầng R5 (passage, TTS, nhận dạng, chấm điểm), không cần nội dung mới. Đây là trải nghiệm "nói chuyện được" đầu tiên, sát với mục tiêu §1. Hội thoại mới ở R7 tự có mặt ở đây. |
| D58 | Thời gian luyện tập | `activity_log` thêm loại **`PRACTICE`** (V44 nới CHECK, `lesson_id`/`course_id` để trống). `POST /api/v1/practice/sessions` `{ skill, durationSeconds, attempts[] }`: ghi các lượt (qua `SkillService`) và một dòng `PRACTICE` (qua `LearningService`) trong cùng transaction. Phiên kết thúc sớm vẫn gửi những gì đã làm. Phần kỹ năng **trong bài** không ghi riêng, vì thời gian của bài đã tính khi hoàn thành bài | Luyện tập giữ được streak và đủ mục tiêu ngày như học bài. |
| D59 | Màn kết quả phiên | Hiện điểm trung bình, thời gian, danh sách câu kèm điểm (≥ 80 xanh, 50–79 vàng, < 50 đỏ, bỏ qua xám). Nút **"Luyện lại N câu yếu"** chạy ngay một vòng với các câu < 80 trong phiên (gửi như một phiên mới). Nút "Về trang luyện tập" | Người học thấy mình sai ở đâu và sửa được ngay. |

## Thiết kế

### Backend
- **Migration** (tiếp sau V43):
  - `V44__add_practice_activity_type.sql`: thay CHECK của `activity_log.activity_type` thành
    `('LESSON', 'TEST_OUT', 'PRACTICE')`.
  - `V45__add_kana_id_skill_attempt.sql`: `skill_attempt.kana_id BIGINT NULL REFERENCES kana (id)`, CHECK không
    cùng lúc có `sentence_id` và `kana_id`.
- **learning**:
  - `ActivityType.PRACTICE`; `LearningService.recordPractice(userId, durationSeconds)`.
  - `SkillAttempt.kana`; `SkillService`: thêm `latestBelow(userId, skill, threshold, since)` (D55) và
    `kanaTotals`.
  - `ProgressService`: điểm kỹ năng chỉ từ `skill_attempt` (D54), thêm `memory`
    `{ correct, total, rate }` vào `ProgressResponse`; `TodayPlanner.Input.weakestSkill` theo D54, `canPractice`
    tính cả Kana (D53).
- **practice**:
  - `PracticeController`:
    - `GET /practice` (tóm tắt, D55);
    - `GET /practice/{skill}` (thêm `size`, `source`, `unit`);
    - `GET /practice/dialogues` (D57);
    - `POST /practice/sessions` (D58).
    - Mọi URL nằm trong `ApiPaths`.
  - `PracticeService`: nguồn câu theo `source`, nguồn kana cho kỹ năng nghe/đọc/viết khi chưa có câu (D56).
  - `engine/PracticePicker` thêm chế độ `mistakes`.
  - Module vẫn **không có bảng riêng**; luật ArchUnit `practice_has_no_data_of_its_own` giữ nguyên.
- Response mới: `PracticeOverviewResponse`, `PracticeSessionResponse` (có thêm `kana[]`),
  `DialogueSummaryResponse`, `PracticeSessionRequest`.

### Frontend
- `AppLayout`: mục menu "Practice" (🎯) ở cả sidebar và menu điện thoại.
- `PracticeHubPage` (`/practice`): thẻ nhập vai, 4 thẻ kỹ năng (`Progress` của antd), thẻ "Câu cần luyện lại".
- `PracticePage` (`/practice/:skill`):
  - màn chọn trước khi bắt đầu: độ dài bằng `Segmented` 5/10/20, nguồn bằng `Radio.Group`, `Select` để chọn unit;
  - màn kết quả theo D59.
- `lib/skillExercises.ts`: `buildKanaExercises(skill, kana, random)`; loại bài mới `kanaListen`, `kanaRead`,
  `kanaWrite`.
- `RoleplayListPage` (`/practice/roleplay`) và `RoleplayPage` (`/practice/roleplay/:passageKey`): component
  `RoleplayChat` (bong bóng tin nhắn, TTS tự đọc vai kia, mic cho lượt mình), dùng lại `listenOnce`,
  `pronunciationScore`, `MicNotice`.
- `ProgressPanel`: điểm kỹ năng chưa luyện hiện "Not practised yet" như cũ; thêm thẻ "Memory".
- Mock mode: tóm tắt, phiên theo nguồn, danh sách hội thoại, phiên kana.
- Route `/practice` hiện chuyển về `/today` (#95): đổi thành trang luyện tập.

## Branch

Từ `dev`, mỗi branch một PR, merge theo thứ tự:
1. `phase/r5b-practice/backend`: V44–V45, D54 (điểm kỹ năng, Ghi nhớ), D55, D56, D57 (danh sách hội thoại), D58.
2. `phase/r5b-practice/frontend`: menu, trang luyện tập, tuỳ chọn và kết quả phiên, phiên kana, nhập vai, tiến độ.

Không có branch nội dung: nhập vai dùng 6 hội thoại đã duyệt của R5; hội thoại mới đến cùng nội dung R7.

## Checklist

### A. Backend
- [ ] V44 `PRACTICE` trong `activity_log`; `POST /practice/sessions` ghi lượt + thời gian + integration test (401,
  400 `errors`, phút học và streak tăng sau khi luyện)
- [ ] D54: điểm kỹ năng và kỹ năng yếu nhất chỉ từ `skill_attempt`; `progress.memory`; test `SkillScorer`/`TodayPlanner`
  cập nhật (kỹ năng chưa luyện được ưu tiên)
- [ ] D55: `size`/`source`/`unit` cho `GET /practice/{skill}`; chế độ `mistakes` trong `PracticePicker` + test; 400
  `errors` khi tham số sai
- [ ] `GET /practice` (tóm tắt) + integration test
- [ ] D56: V45 `kana_id`; phiên kana cho nghe/đọc/viết; nói bị khoá khi chưa có câu + test
- [ ] D57: `GET /practice/dialogues` (hội thoại của bài đã xong, điểm cao nhất theo người học) + integration test
- [ ] Bước PRACTICE của Hôm nay tính cả người học Kana (D53) + test

### B. Frontend
- [ ] Types/API/hooks cho tóm tắt, phiên có tuỳ chọn, hội thoại, gửi phiên
- [ ] Mục menu "Practice" (desktop + điện thoại); `PracticeHubPage` + test
- [ ] `PracticePage`: màn chọn (độ dài, nguồn, unit) và màn kết quả D59 với "Luyện lại N câu yếu" + test
- [ ] Bài tập kana (`buildKanaExercises`) + test
- [ ] `RoleplayListPage`, `RoleplayPage`, `RoleplayChat` (hai mức, đổi vai, nghe lại, tự đánh giá khi không có mic)
  + test
- [ ] Trang tiến độ: biểu đồ kỹ năng theo D54, thẻ "Memory" + test
- [ ] Mock mode đủ để chạy toàn bộ luồng trên trình duyệt

### C. Đóng phase
- [ ] Chạy thật trên Chrome desktop + Android: nhập vai trọn một hội thoại N5 ở cả hai mức; luyện "câu cần luyện lại"
- [ ] Tài khoản mới chỉ học Kana: thấy menu Practice, luyện được nghe/đọc/viết kana
- [ ] Luyện 10 phút không học bài → mục tiêu ngày đạt và streak tăng
- [ ] Decision log cập nhật nếu có thay đổi; tick checklist sau khi PR cuối merge

## Ngoài phạm vi R5b
- AI đóng vai và đáp tự do theo câu người học nói: R6 (AI theo ngữ cảnh), dựa trên `RoleplayChat`.
- Sổ lỗi gom từ bài tập, ôn tập và AI: R6. "Câu cần luyện lại" (D55) chỉ là phần luyện tập của việc đó.
- Ghi âm để nghe lại (`MediaRecorder`), vẫn hoãn từ D50.
- Thử thách hằng ngày, bảng xếp hạng, huy hiệu: chưa làm, xem lại sau khi có số liệu dùng thật.
