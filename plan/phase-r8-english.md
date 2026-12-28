# Phase R8 — Tiếng Anh (CEFR A1)

> Liên quan: `plan/2026-11-17-japanese-learning-path-refactor.md` §7 ("Sau R7: … tiếng Anh/Trung theo cùng khung"),
> D18 (nội dung đa ngôn ngữ), D24, D32, D49–D67; `plan/2026-11-20-multilingual-content.md`,
> `plan/2026-11-20-multilingual-frontend.md`.
> Mục tiêu: người Việt học **tiếng Anh từ con số 0 đến hết A1** trên đúng bộ khung đang có cho tiếng Nhật: lộ trình
> unit/bài, Hôm nay, SRS, bốn kỹ năng, luyện tập, ngữ pháp, sổ lỗi, AI Tutor. Không làm một app thứ hai.
> Xong khi:
> - Người mới đăng ký chọn **English**, học trọn unit 1 A1, hôm sau thấy từ và ngữ pháp của unit đó trong Review.
> - Mỗi bài A1 có bài tập cho cả 4 kỹ năng, giọng đọc và nhận giọng nói là `en-US`, từ có phiên âm IPA.
> - Người học tiếng Nhật không thấy gì thay đổi: Hôm nay, Review, luyện tập, sổ lỗi, ngữ pháp vẫn chỉ là tiếng Nhật.
> - Đổi sang ngôn ngữ kia thì mọi trang học đổi theo; streak và phút học vẫn là một.
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-19). Quyết định D68–D78 trong decision log.

## Hiện trạng (sau R6)

| Đã có | Vấn đề khi thêm tiếng Anh |
|---|---|
| D18: bảng nội dung dùng chung có `language_id`, cấp độ là dữ liệu (`proficiency_level`), luật riêng nằm trong `LanguageRules` (chỉ có `JapaneseRules`), key nội dung có tiền tố ngôn ngữ | Bảng `language` chỉ có dòng `ja`; chưa seed CEFR; chưa có `EnglishRules`. Đây là phần đã được thiết kế sẵn để mở rộng |
| Lộ trình, Hôm nay, tiến độ, luyện tập, ngữ pháp, sổ lỗi lấy **mọi** khoá học (`CurriculumService.listCourses`) và **mọi** thẻ của người học | Có hai ngôn ngữ thì Hôm nay trộn bài Nhật với bài Anh, Review trộn thẻ, "khoá đang học" (D32) là khoá đầu tiên còn bài, không phân biệt ngôn ngữ |
| Ngôn ngữ đang học chỉ nằm ở frontend (`uiStore.selectedLanguageCode`, mặc định `'en'`), chỉ dùng cho từ điển và AI Tutor | Server không biết người học đang học ngôn ngữ nào |
| Kiểu hỏi của từ: `WORD_TO_MEANING`, `AUDIO_TO_MEANING`, `MEANING_TO_KANA` (gõ kana), `WORD_TO_READING`; tra từ (`WordMatcher`) và câu che ngữ pháp (`GrammarCloze`) so khớp theo chuỗi con | Tiếng Anh không có "cách đọc" riêng để hỏi, gõ từ là gõ chính tả; so khớp chuỗi con sai với chữ cách nhau bằng dấu cách (`a` nằm trong `cat`) |
| Frontend: khoảng 30 chỗ viết cứng `lang="ja"`, `speak(text, 'ja')`, `useLookup('ja', …)`; furigana, bảng kana, `romajiToKana` | Giọng đọc, nhận giọng nói, font và tra từ đều đang là tiếng Nhật |
| AI Tutor: `ScenarioCatalog` đã có danh sách tình huống `en`; `AIContextBuilder` lấy ngữ cảnh thật (D65) | Cấp và prompt mới viết cho tiếng Nhật |

## Quyết định đã chốt (2026-12-19)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D68 | Tiếng Anh nằm ở đâu trong lộ trình | Phase mới **R8**, bắt đầu ngay sau R6 (đã merge), **làm song song với R7**. R7 chủ yếu là duyệt nội dung N4, còn R8 chủ yếu là code nền + nội dung A1, nên hai phase ít đụng nhau. Sửa dòng "Sau R7" ở §7. Tiếng Trung vẫn để sau | Người dùng muốn có tiếng Anh sớm. Khung D18 đã sẵn; phần việc lớn nhất là "phạm vi theo ngôn ngữ" (D70), làm sớm thì R7 và tiếng Trung đều hưởng |
| D69 | Khung cấp độ và phạm vi nội dung | **CEFR**. Seed đủ A1, A2, B1, B2, C1, C2 trong `proficiency_level`, nhưng R8 chỉ làm khoá **`en.course.a1`**: 10 unit × 4 bài, khoảng 500 từ, 25–30 điểm ngữ pháp, mỗi bài một hội thoại hoặc bài đọc. **Không có khoá khởi đầu** kiểu Kana: người Việt đã đọc được chữ Latin; phát âm được dạy qua IPA ở từng từ và bài phát âm lồng trong unit (âm cuối, /θ/ /ð/, trọng âm). Mở cho người dùng khi **unit 1–3** đã `reviewed`, gắn nhãn "Beta"; unit 4–10 bổ sung dần như N5 | Đúng khung đã dùng cho N5. Mở sớm với 3 unit để có phản hồi thật thay vì chờ đủ cả khoá |
| D70 | Ngôn ngữ đang học | Cột mới **`user_profile.study_language_id`** (NOT NULL, `ja` cho tài khoản cũ). Đổi qua `PATCH /api/v1/account/profile { studyLanguage: "en" }` đang có, chỉ nhận ngôn ngữ `enabled` (sai → 400 `errors.studyLanguage`); `GET /account/profile` trả `studyLanguage`. **Mọi** API học tập lọc theo ngôn ngữ này ở server: danh sách khoá và khoá đang học (D32), Hôm nay, tiến độ, Review (`/reviews/due` chỉ thẻ của ngôn ngữ đó), luyện tập, sổ lỗi (đến hạn và danh sách), sổ ngữ pháp, ngữ cảnh AI. **Dùng chung** giữa các ngôn ngữ: streak, phút học, ngày nghỉ bù. Giới hạn từ mới mỗi ngày tính **theo từng ngôn ngữ**. Không thêm tham số `lang` vào API học tập. Frontend bỏ `uiStore.selectedLanguageCode`, đọc ngôn ngữ từ profile | Một nguồn sự thật ở server; không phải sửa chữ ký của hàng chục endpoint; người học đổi máy vẫn đúng ngôn ngữ. Streak là thói quen học của một người, không phải của một ngôn ngữ |
| D71 | Từ tiếng Anh trong mô hình dữ liệu | Dùng lại bảng `word`: **`written`** = từ (bắt buộc với `en`); **`reading`** = phiên âm **IPA kiểu Mỹ** không có dấu `/` (`ˈæp.əl`), `EnglishRules.isValidReading` chỉ nhận ký tự IPA. `partOfSpeech` bắt buộc với `en`. Thêm trường YAML tuỳ chọn **`forms`** (`[went, gone]`) cho dạng bất quy tắc; dạng có quy tắc (-s, -es, -ed, -ing, -er, -est) tính bằng luật trong `EnglishRules`. `han_character`, `kana`, furigana không dùng cho `en` | Không thêm bảng (đúng D18). Giọng đọc và nhận giọng nói của trình duyệt phổ biến nhất là `en-US`, nên IPA cũng theo giọng Mỹ để khớp với cái người học nghe |
| D72 | Nguồn dữ liệu và giấy phép | Ứng viên: **CEFR-J Wordlist** (xếp cấp A1–B2) hoặc **Octanove Vocabulary Profile**; **Wiktionary** qua bản trích kaikki.org (IPA, từ loại, dạng từ; CC BY-SA); **Tatoeba** cặp câu Anh–Việt (CC BY 2.0 FR). Việc đầu tiên của phase là **xác minh giấy phép** từng nguồn và ghi vào bảng nguồn ở §6 của plan chính, như đã làm với JLPT ở R1. Nguồn nào không cho dùng thương mại thì bỏ và tự gán cấp bằng AI, đối chiếu nhiều danh sách. Nghĩa tiếng Việt, câu ví dụ và bài đọc: AI viết nháp, `content-reviewer` và người duyệt như tiếng Nhật. **Không** dùng Oxford 3000/5000 hay English Vocabulary Profile (giấy phép đóng) | Cùng quy trình nội dung đã chạy được với N5; rủi ro giấy phép được xử lý trước khi viết nội dung |
| D73 | Kiểu hỏi của từ tiếng Anh | Hai kiểu mới: **`MEANING_TO_SPELLING`** (thấy nghĩa, gõ từ) và **`AUDIO_TO_SPELLING`** (nghe, gõ từ). Không hỏi `WORD_TO_READING`, `MEANING_TO_KANA`. Thẻ đang học: `WORD_TO_MEANING` / `AUDIO_TO_MEANING`; khoảng ôn ≥ 6 ngày thì chuyển sang gõ chính tả (cùng ngưỡng `WRITE_FROM_DAYS` của tiếng Nhật). Chấm chính tả: bỏ hoa/thường và khoảng trắng hai đầu; chấp nhận biến thể Anh–Mỹ khi YAML có (`colour` cho `color`, qua `forms`). `QuestionPicker` nhận một "hồ sơ từ" của ngôn ngữ (`LanguageRules.wordQuestions()`), không tự kiểm mã ngôn ngữ | Với người Việt học tiếng Anh, viết đúng chính tả là kỹ năng thật cần ôn; dùng chung engine SRS, chỉ khác bộ kiểu hỏi |
| D74 | Bốn kỹ năng với tiếng Anh | **Nghe**: chép chính tả bằng TTS `en-US`. **Nói**: shadowing bằng Web Speech `en-US`; điểm = tỉ lệ từ khớp sau khi chuẩn hoá (thường hoá, bỏ dấu câu, `don't` = `do not`), thay cho so kana. **Đọc**: bài đọc không có furigana, chạm vào từ để tra; `WordMatcher` tách từ theo khoảng trắng và đưa dạng từ về từ gốc theo D71. **Viết**: sắp xếp câu và gõ câu ngắn; bỏ bước gõ romaji → kana. Mã giọng nói lưu ở cột mới **`language.speech_locale`** (`ja-JP`, `en-US`), frontend đọc từ `/languages` | Đúng D49–D52; phần riêng của ngôn ngữ nằm trong `LanguageRules` (backend) và một chỗ đọc `speech_locale` (frontend) |
| D75 | Câu che ngữ pháp cho tiếng Anh | Dùng lại `GrammarCloze` (D63), thêm luật **ranh giới từ**: với ngôn ngữ viết cách nhau bằng dấu cách (`LanguageRules.separatesWords()`), một phần cố định chỉ được che khi đứng thành từ riêng, và đếm số lần xuất hiện theo từ. Lớp từ trong `EnglishRules.grammarClozeClasses()`: mạo từ (`a an the`), giới từ (`in on at to from with for of`), `be` (`am is are was were`), trợ động từ (`do does did can`), đại từ (`I you he she it we they`), từ để hỏi (`what where who when how`). Loại trừ cặp mà câu dịch tiếng Việt không phân biệt được (dự kiến `in`/`at`/`on` với thời gian, `a`/`the`); danh sách cuối do `content-reviewer` chốt khi duyệt câu che A1 | Thẻ ngữ pháp tiếng Anh có ngay mà không viết thêm nội dung; bài học về cloze tiếng Nhật (phương án nhiễu cùng lớp từ, cặp loại trừ) dùng lại được |
| D76 | Frontend theo ngôn ngữ | Hook **`useStudyLanguage()`** trả `{ code, speechLocale, script }` từ profile và `/languages`; mọi chỗ đang viết cứng `lang="ja"`, `speak(…, 'ja')`, `useLookup('ja', …)` dùng hook này. Thành phần riêng tiếng Nhật (`RubyText`/furigana, `KanaGrid`, bảng kana, `romajiToKana`, cách đọc on/kun) chỉ hiện khi `code === 'ja'`. Thẻ từ tiếng Anh hiện IPA dưới từ và nút nghe. Đổi ngôn ngữ ở `CourseSwitcher` gọi `PATCH /account/profile` rồi **xoá cache** react-query của các khoá học tập. Không thêm dependency | Một chỗ quyết định thay vì 30 chỗ viết cứng; người học tiếng Nhật không đổi giao diện |
| D77 | Onboarding và xếp lớp | Bước đầu tiên của onboarding: **chọn ngôn ngữ** (chỉ ngôn ngữ `enabled`). Tiếng Nhật giữ nguyên D32. Tiếng Anh: "Mới bắt đầu" → unit 1 A1; "Đã biết cơ bản" → bài xếp lớp 15 câu lấy từ unit 1–5, ≥ 80% thì unit 1–5 được `TESTED_OUT` (dùng lại test-out unit). "Đã học A1" để R7+ khi có A2 | Dùng lại cơ chế test-out đã có, không cần thuật toán xếp lớp mới |
| D78 | AI Tutor với tiếng Anh | `AIContextBuilder` lấy cấp từ khoá đang học của ngôn ngữ đang học (bỏ `case "ja" -> "N5"`). Prompt theo ngôn ngữ: với `en`, từ mới kèm IPA và nghĩa tiếng Việt; sửa lỗi theo kiểu người Việt hay mắc (thiếu `-s`, thiếu mạo từ, sai thì). Tình huống `en` hiện có được rà lại cho A1; tình huống `UNIT` (D67) chạy cho unit tiếng Anh. Lỗi AI vào sổ lỗi như D67. Quota như hiện tại | Toàn bộ khung AI đã làm ở R6 dùng lại được; chỉ prompt và cấp là theo ngôn ngữ |

## Thiết kế

### Backend (`phase/r8-english/platform`)
- **Migration** (tiếp sau V49):
  - `V50__add_speech_locale_language.sql`: cột `speech_locale VARCHAR(10)`; `ja` = `ja-JP`; thêm dòng `en` (`English`, `en-US`, **`enabled = false`**).
  - `V51__seed_cefr_proficiency_level.sql`: CEFR A1–C2 cho `en` (`framework = 'CEFR'`, `rank` 1–6).
  - `V52__add_study_language_user_profile.sql`: `user_profile.study_language_id SMALLINT NOT NULL REFERENCES language`
    (thêm nullable → gán `ja` → đặt NOT NULL); không cần index (luôn đọc theo `user_id`).
  - `V53__widen_question_type_review_log.sql`: thêm `MEANING_TO_SPELLING`, `AUDIO_TO_SPELLING`.
- **account**: `AccountService.studyLanguage(userId)`; `updateProfile` nhận `studyLanguage` (gọi `LanguageService`
  để kiểm `enabled`); profile trả `studyLanguage`.
- **Phạm vi theo ngôn ngữ (D70)** — mỗi chỗ lấy mã ngôn ngữ qua `AccountService`, không tự đọc bảng:
  - `CurriculumService.listCourses(language)`; `LearningService` (khoá đang học, `practicePool`, test-out),
    `ProgressService` (Hôm nay, tiến độ), `GrammarBookService`;
  - `SrsService.due/dueCount/newToday` lọc theo ngôn ngữ của nội dung thẻ (join `word`/`han_character`/
    `grammar_point`/`kana` → `language_id`); giới hạn từ mới theo ngôn ngữ;
  - `MistakeService.due/dueCount/list/openCounts/openTargets` lọc theo ngôn ngữ của câu/kana/điểm ngữ pháp;
  - streak, phút học (`activity_log`, `review_log`) **không** lọc.
- **curriculum/engine**:
  - `EnglishRules` (đăng ký trong `LanguageRules.ALL`): `levels` = a1…c2, `isValidReading` = IPA, `readingRule`,
    `characterReadingKinds` = rỗng, `checkFurigana` = báo lỗi nếu có furigana, `separatesWords() = true`,
    `wordQuestions()`, `inflections(word)` (D71), `grammarClozeClasses`, `grammarClozeExclusions`;
  - `ContentBundle`: `written` và `partOfSpeech` bắt buộc với ngôn ngữ cần; trường `forms`; cấm `kana`/`characters`
    với ngôn ngữ không có;
  - `WordMatcher`: tách từ theo khoảng trắng khi `separatesWords()`, khớp cả dạng từ (`went` → `go`).
- **srs/engine**: `QuestionPicker.forWord` nhận hồ sơ từ (D73); `GrammarCloze` thêm ranh giới từ (D75); chấm chính tả
  là việc của frontend như các kiểu gõ hiện có, backend chỉ nhận `correct`.
- **ai**: `AIContextBuilder` + `AIPrompts` theo D78.
- **API đổi** (chỉ thêm trường, không cần v2): `PATCH`/`GET /api/v1/account/profile` thêm `studyLanguage`;
  `GET /api/v1/languages` thêm `speechLocale`; `ReviewCardResponse.word` thêm `partOfSpeech` (đã có trong
  `WordItemResponse` thì giữ).

### Nội dung (`phase/r8-english/content-u01-03`, rồi mỗi 2–3 unit một branch)
- `backend/src/main/resources/content/en/a1/`: `course.yaml`, `unit-01.yaml` …; key `en.<loại>.<slug>`
  (`en.word.apple`, đồng âm khác loại thêm `-n`/`-v`: `en.word.book-n`, `en.word.book-v`).
- `scripts/content/en/`: lấy IPA, từ loại, dạng từ từ bản trích Wiktionary; câu Anh–Việt từ Tatoeba; xếp cấp theo
  nguồn đã xác minh (D72). Phần dùng chung giữ ở `scripts/content/lib/`.
- Khung A1 (10 unit, có thể chỉnh khi viết): 1 Chào hỏi & giới thiệu · 2 Gia đình · 3 Đồ vật quanh ta (this/that,
  a/an, số nhiều) · 4 Số, giờ, ngày · 5 Thói quen hằng ngày (hiện tại đơn) · 6 Đồ ăn & mua sắm (some/any, how
  much) · 7 Nhà cửa & nơi chốn (there is/are, giới từ chỉ nơi) · 8 Thời tiết & quần áo (hiện tại tiếp diễn) ·
  9 Đi lại & chỉ đường (can, mệnh lệnh) · 10 Hôm qua (quá khứ đơn của be và động từ thường).
- `.claude/rules/content.md`: thêm mục **tiếng Anh** (IPA, `forms`, quy ước key, không furigana).
  `.claude/agents/content-reviewer.md`: thêm tiêu chí cho tiếng Anh (IPA đúng giọng Mỹ, nghĩa tiếng Việt tự nhiên,
  cấp CEFR, lỗi người Việt hay gặp).

### Frontend (`phase/r8-english/frontend`)
- Types/API/hooks: `Language.speechLocale`, `Profile.studyLanguage`; `useStudyLanguage()`.
- Bỏ `uiStore.selectedLanguageCode`; `CourseSwitcher` và onboarding dùng profile; đổi ngôn ngữ → xoá cache học tập.
- Thay ~30 chỗ viết cứng `'ja'` bằng hook; component riêng tiếng Nhật bọc điều kiện `code === 'ja'`.
- `WordCard`/thẻ Review: hiện IPA; kiểu hỏi `MEANING_TO_SPELLING`, `AUDIO_TO_SPELLING` dùng lại `TypingAnswer` (bỏ
  chuyển romaji → kana khi không phải `ja`); chấm chính tả theo D73.
- Shadowing chấm theo tỉ lệ từ khớp khi `separatesWords` (D74); tra từ theo từ (`WordLookupPopover`).
- Onboarding: bước chọn ngôn ngữ, nhánh tiếng Anh với bài xếp lớp (D77).
- Mock mode có đủ khoá A1 unit 1 để chạy toàn bộ luồng trên trình duyệt.

## Checklist

### A. Nền tảng backend — `phase/r8-english/platform`
- [x] Xác minh giấy phép CEFR-J / Octanove / Wiktionary (kaikki) / Tatoeba; ghi bảng nguồn ở §6 plan chính (D72)
- [x] V50–V53 + entity/repository; test DB: levels CEFR khớp `EnglishRules` (`languageRuleLevels_matchTheSeededLevels`)
- [x] `study_language_id` trong `user_profile` + `PATCH /account/profile { studyLanguage }` + integration test (401, 400 `errors.studyLanguage` với ngôn ngữ chưa bật hoặc không có)
- [x] Lọc theo ngôn ngữ ở khoá học, Hôm nay, tiến độ, Review, luyện tập, sổ lỗi, sổ ngữ pháp + integration test:
      một người học hai ngôn ngữ không thấy thẻ/lỗi/bài của ngôn ngữ kia; streak vẫn chung
- [x] `EnglishRules` + `ContentBundle` (IPA, `written`, `partOfSpeech`, `forms`, cấm kana/characters/furigana) + unit test
- [x] `WordMatcher` theo từ và dạng từ + unit test (`went` → `go`, `boxes` → `box`, `a` không khớp trong `cat`)
- [x] `QuestionPicker` theo hồ sơ từ, `MEANING_TO_SPELLING`/`AUDIO_TO_SPELLING` + unit test
- [x] `GrammarCloze` ranh giới từ + unit test
- [x] (`ArchitectureTest.languageCodesAreNamedOnlyByTheirRules`, quét mã nguồn; chừa `ai` theo D78) ArchUnit: không lớp nào ngoài `curriculum.engine` so sánh mã ngôn ngữ dạng chuỗi (`"ja"`, `"en"`) — nếu viết được bằng ArchUnit; không thì grep trong CI

### B. Nội dung A1 unit 1–3 — `phase/r8-english/content-u01-03`
- [x] `scripts/content/en/` (Wiktionary IPA, Tatoeba en–vi) + test script
- [x] `content/en/a1/`: khoá, unit 1–3 (từ, ngữ pháp, câu, hội thoại/bài đọc), `canDo` cho mỗi unit
- [x] `GrammarClozeContentTest` chạy cả nội dung `en`; `content-reviewer` duyệt nội dung và danh sách câu che
- [x] `content.md` + `content-reviewer.md` có mục tiếng Anh

### C. Frontend — `phase/r8-english/frontend`
- [x] Types/API/hooks: `speechLocale`, `studyLanguage`, `useStudyLanguage()`
- [x] Bỏ `selectedLanguageCode`; `CourseSwitcher` đổi ngôn ngữ qua server, xoá cache + test
- [x] Thay mọi `'ja'` viết cứng; ẩn furigana/kana/on-kun khi không phải `ja` + test
- [x] IPA trên thẻ từ; kiểu hỏi chính tả trong Review + test
- [x] Shadowing chấm theo từ; tra từ theo từ + test
- [x] Onboarding chọn ngôn ngữ, nhánh tiếng Anh + bài xếp lớp + test
- [x] Mock mode: khoá A1 unit 1 chạy trọn luồng

### D. AI — `phase/r8-english/ai`
- [x] `AIContextBuilder` lấy cấp theo khoá đang học của ngôn ngữ đang học + unit test
- [x] Prompt tiếng Anh (IPA, nghĩa Việt, lỗi người Việt hay mắc); rà tình huống `en` cho A1; `UNIT` với unit tiếng Anh + test

### E. Mở cho người dùng
- [x] Unit 1–10 `reviewed` (chủ dự án giao quyền, chưa có người bản ngữ duyệt: `plan/product-english-paid.md` D89); migration bật `en` (V60)
- [ ] Release dev → main; trên prod: tài khoản mới chọn English → học unit 1 → hôm sau Review có thẻ tiếng Anh, không có thẻ tiếng Nhật
- [ ] Tài khoản tiếng Nhật cũ: Hôm nay, Review, luyện tập không đổi sau deploy
- [x] Unit 4–10: mỗi 2–3 unit một PR nội dung, qua `content-reviewer` (#113, #117)
- [ ] Decision log cập nhật nếu có thay đổi; tick checklist sau khi PR cuối merge

## Thứ tự và phụ thuộc

1. **A** trước tiên (mọi phần khác cần ngôn ngữ đang học và `EnglishRules`). Bước xác minh giấy phép chạy ngay đầu A,
   vì nó quyết định script của B.
2. **B** và **C** song song sau khi A merge (B chỉ đụng `content/en/` và `scripts/content/en/`; C chỉ đụng `frontend/`).
3. **D** sau A, song song với B/C.
4. **E** khi A–D xong. Trước E, `en` có trong DB nhưng `enabled = false`, nên deploy A–D lên prod không làm người
   dùng thấy gì mới ngoài việc dữ liệu được lọc theo ngôn ngữ (mọi tài khoản hiện là `ja`).

## Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Lọc theo ngôn ngữ (D70) bỏ sót một truy vấn, người học tiếng Nhật thấy thẻ tiếng Anh | Integration test "một người học hai ngôn ngữ" phủ mọi trang học; `en` chỉ bật ở bước E |
| Nguồn xếp cấp CEFR không cho dùng thương mại | Xác minh trước khi viết script (đầu A); phương án dự phòng là AI gán cấp + đối chiếu nhiều danh sách mở |
| IPA của TTS và IPA trong nội dung lệch nhau (Anh/Mỹ) | Chốt giọng Mỹ ở cả hai (D71, D74) |
| Web Speech `en-US` chấm sai giọng người Việt | Điểm theo tỉ lệ từ khớp, luôn có phương án tự đánh giá như tiếng Nhật |
| Khối lượng duyệt 500 từ + 30 điểm ngữ pháp | Mở với unit 1–3; mỗi PR nội dung chỉ 2–3 unit |

## Câu hỏi còn mở

1. Ai là người duyệt nội dung tiếng Anh (cần người dạy hoặc dùng tiếng Anh tốt duyệt nghĩa Việt và câu ví dụ)?
   Câu trả lời quyết định tốc độ của B và của unit 4–10.
