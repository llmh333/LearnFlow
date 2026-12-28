# Phase R9 — Tiếng Trung phổ thông (HSK 1)

> Liên quan: `plan/2026-11-17-japanese-learning-path-refactor.md` §7 ("Sau R7: … tiếng Anh/Trung theo cùng khung"),
> D18, D24, D49–D67, D68–D78; `plan/phase-r8-english.md` (R9 dùng lại gần hết nền tảng của R8).
> Mục tiêu: người Việt học **tiếng Trung phổ thông từ con số 0 đến HSK 1** trên đúng bộ khung đang có: lộ trình
> unit/bài, Hôm nay, SRS, bốn kỹ năng, luyện tập, ngữ pháp, sổ lỗi, AI Tutor. Chữ **giản thể**, **Pinyin có dấu thanh**,
> nghĩa và giải thích tiếng Việt.
> Xong khi: người mới đăng ký chọn Chinese, học trọn unit 1 HSK 1, hôm sau thấy từ và ngữ pháp của unit đó trong Review;
> mỗi bài có bài tập cho cả 4 kỹ năng với giọng đọc và nhận giọng nói `zh-CN`; người học tiếng Nhật/Anh không thấy gì đổi.
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-23). Quyết định D81–D88.

## Hiện trạng (sau R8)

| Đã có | Còn thiếu cho tiếng Trung |
|---|---|
| `language_id` trên mọi bảng nội dung, `LanguageRules` (Japanese, English), `user_profile.study_language_id`, mọi trang học lọc theo ngôn ngữ (D70) | Dòng `zh` (`enabled = false`), cấp HSK trong `proficiency_level`, `ChineseRules` |
| `speech_locale` theo ngôn ngữ, `useStudyLanguage()`, onboarding chọn ngôn ngữ (D76, D77) | `zh-CN`, bước xếp lớp cho tiếng Trung |
| Kiểu hỏi `READING` (gõ cách đọc) và `SPELLING` (gõ chính tả); tra từ theo từ dài nhất (Nhật) hoặc theo khoảng trắng (Anh) | Gõ **Pinyin** có dấu hoặc số thanh; tra từ theo từ dài nhất trong câu không có khoảng trắng |
| `GrammarCloze` cho Nhật (chuỗi con) và Anh (ranh giới từ) | Lớp từ ngữ pháp tiếng Trung (的 了 吗 …) |

## Quyết định đã chốt (2026-12-23)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D81 | Phiên bản HSK và phạm vi | **HSK 2.0 cấp 1** (150 từ, danh sách 2012) cho khoá `zh.course.hsk1`: 6 unit × 4 bài (unit 0 là phát âm Pinyin và thanh điệu), khoảng 150 từ, 15–20 điểm ngữ pháp, mỗi bài một hội thoại hoặc bài đọc. HSK 3.0 cấp 1 (500 từ) và các cấp cao hơn để sau: seed `HSK1`–`HSK6` (`framework = 'HSK'`) nhưng chỉ làm HSK 1. Mở cho người dùng khi unit 0–3 `reviewed`, nhãn "Beta" | Danh sách 150 từ đủ nhỏ để duyệt kỹ, đúng quy mô N5 unit 1–3 → 6 unit; HSK 3.0 còn đang đổi |
| D82 | Nguồn dữ liệu và giấy phép (xác minh 2026-12-23) | Danh sách cấp và Pinyin: **drkameleon/complete-hsk-vocabulary** (MIT; cột `level` `old-1` = HSK 2.0 cấp 1, 150 từ; dữ liệu Pinyin/từ loại/nghĩa Anh gốc từ **CC-CEDICT**, CC BY-SA 4.0). Câu ví dụ: **Tatoeba** cặp `cmn`–`vie` (CC BY 2.0 FR) hoặc AI viết nháp. Nghĩa tiếng Việt, giải thích, hội thoại: AI nháp + `content-reviewer` + người duyệt như các ngôn ngữ trước. Mọi mục ghi `source` và trang "Nguồn & giấy phép" thêm CC-CEDICT, Tatoeba cmn–vie. **Rủi ro còn lại:** danh sách HSK là tài liệu của Hanban/CLEC; dùng như danh sách sự kiện (từ, cấp) chứ không chép giải thích; nếu bị phản đối thì chuyển sang xếp cấp bằng tần suất | Cùng quy trình R1/R8: xác minh trước, script lặp lại được |
| D83 | Từ tiếng Trung trong mô hình dữ liệu | Bảng `word`: `written` = chữ giản thể (bắt buộc), `reading` = **Pinyin có dấu thanh**, chữ thường, các âm tiết cách nhau bằng dấu cách (`nǐ hǎo`), `partOfSpeech` bắt buộc, `forms` cho chữ phồn thể tuỳ chọn. `ChineseRules.isValidReading` chỉ nhận chữ latin có dấu thanh (ā á ǎ à … ü), không số thanh. Không dùng bảng `han_character`, kana, furigana trong R9 | Không thêm bảng (D18). Chữ Hán riêng lẻ (nét, bộ) để sau, không cần cho HSK 1 |
| D84 | Kiểu hỏi | `WordQuestions.PINYIN`: thẻ đang học `WORD_TO_MEANING` / `AUDIO_TO_MEANING`; khoảng ôn ≥ 6 ngày chuyển sang **`WORD_TO_READING`** (thấy chữ, gõ Pinyin) và **`MEANING_TO_WRITTEN`** (thấy nghĩa, chọn chữ). Chấm Pinyin: bỏ hoa/thường và khoảng trắng thừa; chấp nhận dấu thanh **hoặc số thanh** (`ni3 hao3`) **hoặc** không thanh khi người học chọn "dễ" (không mặc định). Gõ chữ Hán bằng IME chỉ là tuỳ chọn trong bài viết, không bắt buộc | Người Việt không có bàn phím Pinyin sẵn; số thanh là cách gõ phổ biến; chọn chữ tránh phụ thuộc IME |
| D85 | Bốn kỹ năng | **Nghe**: chép chính tả bằng TTS `zh-CN`, gõ Pinyin hoặc chọn chữ. **Nói**: shadowing bằng Web Speech `zh-CN`, điểm = tỉ lệ chữ khớp sau khi bỏ dấu câu (kết quả nhận giọng là chữ Hán). **Đọc**: bài đọc có dòng Pinyin bật/tắt dưới mỗi câu (`sentence.reading`), chạm vào chữ tra **từ dài nhất** từ vị trí chạm (`WordMatcher` như tiếng Nhật, `separatesWords() = false`). **Viết**: sắp xếp từ thành câu, gõ Pinyin. Không có ruby từng chữ trong R9 | Dùng lại D49–D52; ruby từng chữ cần dữ liệu căn chữ–âm tiết, làm sau |
| D86 | Câu che ngữ pháp | `GrammarCloze` kiểu chuỗi con (như Nhật), lớp từ trong `ChineseRules.grammarClozeClasses()`: trợ từ (的 了 吗 呢 吧), giới từ (在 从 到 跟), phó từ (不 没 很 都 也 就 还), đại từ (我 你 他 她 它 们), động từ nối (是 有), từ để hỏi (什么 谁 哪 怎么 几 多少). Cặp loại trừ (不/没, 的/得) do `content-reviewer` chốt khi duyệt | Dùng lại thiết kế D63, không viết bài tập mới |
| D87 | Frontend | `useStudyLanguage()` trả `script = 'hans'`, `speechLocale = 'zh-CN'`; mọi `lang="…"` lấy từ đó (`zh-Hans`); font hệ thống có Hán tự (đã có cho tiếng Nhật); bàn phím Pinyin: ô nhập có nút chèn dấu thanh hoặc cho gõ số thanh rồi tự đổi (`ni3` → `nǐ`). Ẩn furigana/kana. Onboarding: "Mới bắt đầu" → unit 0; "Đã biết cơ bản" → bài xếp lớp 15 câu từ unit 1–3, ≥ 80% thì unit 1–3 `TESTED_OUT` (D77) | Một chỗ quyết định, như D76 |
| D88 | AI Tutor tiếng Trung | `AIContextBuilder` lấy cấp `HSK 1`; prompt theo ngôn ngữ: mỗi từ mới kèm Pinyin và nghĩa Việt; sửa lỗi người Việt hay mắc (thanh điệu, thứ tự từ, thiếu lượng từ, nhầm 不/没); tình huống `zh` hiện có rà lại cho HSK 1; `UNIT` chạy cho unit tiếng Trung | Khung AI R6 dùng lại (D78) |

## Thiết kế

### Backend (`phase/r9-chinese/platform`)
- **Migration** (tiếp sau V57): `V58__seed_chinese_language.sql` (dòng `zh`, `speech_locale zh-CN`, `enabled = false`),
  `V59__seed_hsk_proficiency_level.sql` (HSK1–HSK6), `V60__widen_question_type_chinese.sql` (`MEANING_TO_WRITTEN`).
- `ChineseRules` (đăng ký trong `LanguageRules.ALL`): `levels` HSK1…HSK6, `isValidReading` = Pinyin có dấu,
  `separatesWords() = false`, `wordQuestions() = PINYIN`, `inflections` rỗng, `grammarClozeClasses` (D86).
- `QuestionPicker` thêm hồ sơ `PINYIN`; chấm đáp án Pinyin ở frontend (backend chỉ nhận `correct`).
- `ContentBundle`: không bắt `written` khác `reading`; cấm kana/characters/furigana cho `zh`.
- AI: `AIPrompts.languageNote("zh")`, `AIContextBuilder` cấp `HSK 1`.

### Nội dung (`phase/r9-chinese/content-u00-03`, rồi `u04-05`)
- `content/zh/hsk1/`: `course.yaml`, `unit-00.yaml` (phát âm), `unit-01.yaml` … ; key `zh.word.<pinyin-không-dấu>` (`zh.word.ni-hao`, đồng âm khác nghĩa thêm `-2`).
- `scripts/content/zh/`: lấy danh sách `old-1` từ `complete.json`, Pinyin, từ loại, nghĩa Anh; câu Tatoeba `cmn`–`vie`.
- Khung HSK 1 (có thể chỉnh): 0 Phát âm, thanh điệu · 1 Chào hỏi, tên, quốc tịch (你好, 我叫, 是) · 2 Gia đình và đại từ ·
  3 Số, tuổi, giờ, ngày · 4 Ăn uống, mua sắm (多少钱, 吗) · 5 Nơi chốn, đi lại, thời tiết, sở thích.
- `.claude/rules/content.md` + `content-reviewer.md`: thêm mục tiếng Trung.

### Frontend (`phase/r9-chinese/frontend`)
- `useStudyLanguage()` thêm `zh`; chấm Pinyin (số thanh ↔ dấu); `WordLookupPopover` theo từ dài nhất; onboarding nhánh tiếng Trung; mock mode unit 0–1.

## Checklist

### A. Nền tảng backend — `phase/r9-chinese/platform`
- [x] Xác minh giấy phép nguồn (D82); ghi bảng nguồn tiếng Trung ở §3 plan chính
- [x] V58–V60 + test DB: cấp HSK khớp `ChineseRules` (`languageRuleLevels_matchTheSeededLevels`) — V58–V59 (không cần V60: không thêm kiểu hỏi mới, #119)
- [x] `ChineseRules` + `ContentBundle` (Pinyin, cấm kana/furigana) + unit test (#119; ContentBundle không cần đổi)
- [x] `QuestionPicker` cho tiếng Trung — đổi thiết kế: dùng lại `WORD_TO_READING` và `MEANING_TO_KANA` (gõ Pinyin ở frontend), bỏ `MEANING_TO_WRITTEN`
- [x] `GrammarCloze` cho tiếng Trung (lớp từ D86) + `GrammarClozeContentTest` chạy cả nội dung `zh`
- [x] `WordMatcher` tra từ dài nhất cho `zh` + unit test — khớp theo chữ Hán, test `chinese_prefersTheLongestWrittenWord_andIgnoresPinyinReadings`
- [x] Integration test: người học ba ngôn ngữ chỉ thấy thẻ/bài của ngôn ngữ đang học (`StudyLanguageIntegrationTest`, ja/en/zh); lỗi và streak chung chưa có test riêng

### B. Nội dung HSK 1 — `phase/r9-chinese/content-*`
- [ ] `scripts/content/zh/` + test script — đề nghị bỏ: nội dung HSK 1 đã có trong YAML; làm khi có HSK 2
- [x] Unit 0–3 (từ, ngữ pháp, câu, hội thoại/bài đọc, `canDo`) + `content-reviewer` — đã merge ở trạng thái draft (#120), duyệt ở #164
- [x] Unit 4–5 — đã merge ở trạng thái draft (#122, #125), duyệt ở #164
- [x] `content.md`, `content-reviewer.md` có mục tiếng Trung

### C. Frontend — `phase/r9-chinese/frontend`
- [x] `useStudyLanguage` cho `zh`; TTS/nhận giọng `zh-CN` (`lib/speech.ts`, `speech.test.ts`); font chưa kiểm
- [x] Gõ và chấm Pinyin (dấu/số thanh), kiểu hỏi `WORD_TO_READING` + test (#121); nghe chép, gõ cách đọc cả câu và ghép câu chữ Hán. Bỏ `MEANING_TO_WRITTEN`: `MEANING_TO_KANA` gõ Pinyin đã kiểm cùng kiến thức
- [x] Dòng Pinyin bật/tắt ở bài đọc/hội thoại (`PassageReader`: công tắc đổi nhãn thành Pinyin cho `zh`) + test; tra từ dài nhất (xem WordMatcher)
- [x] Onboarding nhánh tiếng Trung + bài xếp lớp + test
- [ ] Mock mode unit 0–1 — đề nghị bỏ: mock mode chỉ có bài tiếng Nhật, tiếng Anh cũng không có

### D. AI — `phase/r9-chinese/ai`
- [x] Prompt tiếng Trung (Pinyin, nghĩa Việt, lỗi người Việt hay mắc), cấp `HSK 1`, `UNIT` cho unit tiếng Trung + test (prompt, cấp HSK 1: #119; `UNIT` cho unit tiếng Trung: `AiContextIntegrationTest.chineseUnitConversation_*`)

### E. Mở cho người dùng
- [x] Unit 0–5 `reviewed` và V61 bật `zh`, nhãn "Beta" (#164) — do AI duyệt theo uỷ quyền của chủ dự án (D94), chưa có người biết tiếng Trung duyệt
- [ ] Release dev → main; trên prod: tài khoản mới chọn Chinese → học unit 1 → hôm sau Review có thẻ tiếng Trung, không có thẻ ngôn ngữ khác
- [ ] Người học tiếng Nhật/Anh: Hôm nay, Review, luyện tập không đổi sau deploy
- [ ] Người biết tiếng Trung duyệt HSK 1 — điều kiện bỏ nhãn "Beta"
- [ ] Decision log cập nhật nếu có thay đổi; tick checklist sau khi PR cuối merge

## Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Giấy phép danh sách HSK | D82: dùng như danh sách sự kiện, tự viết nghĩa Việt; phương án dự phòng xếp cấp theo tần suất |
| Pinyin của từ nhiều âm/biến điệu (一, 不, thanh nhẹ) | `content-reviewer` kiểm Pinyin từng từ; ghi Pinyin gốc, không ghi biến điệu |
| Web Speech `zh-CN` thiếu giọng trên một số máy | Luôn có phương án tự đánh giá như tiếng Nhật |
| Gõ Pinyin khó với người mới | Nhận số thanh, ô nhập có nút chèn dấu; kiểu chọn đáp án cho thẻ mới |

## Câu hỏi còn mở

1. Ai là người biết tiếng Trung và tiếng Việt duyệt lại HSK 1? AI đã duyệt để mở Beta (D94).
2. HSK 3.0 cấp 1 (500 từ) có thay HSK 2.0 làm khoá chính không? Hiện giữ 2.0; xem lại khi có đề thi 3.0 phổ biến.
