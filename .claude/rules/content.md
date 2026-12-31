---
paths:
  - "backend/src/main/resources/content/**"
  - "scripts/content/**"
  - "backend/src/main/resources/exam/**"
---

# Content rules (nội dung học, đa ngôn ngữ — D18)

Nguồn yêu cầu: `plan/2026-11-17-japanese-learning-path-refactor.md` §3. File này là mô tả duy nhất
của định dạng nội dung; đổi định dạng thì sửa ở đây cùng PR với `ContentBundle`.

## Vị trí và cách import

- Nội dung nằm ở `backend/src/main/resources/content/` (quyết định D11), vào jar cùng backend.
- `ContentImporter` đọc mọi `**/*.yaml` khi khởi động, kiểm tra bằng `ContentBundle`, rồi upsert theo
  `key` trong một transaction. Nội dung sai thì app **không khởi động** và không ghi gì.
- `app.content.include-drafts`: `true` ở profile `local` và `test`, `false` ở prod.
- `ContentBundleTest.shippedContent_isValidWithAndWithoutDrafts` kiểm nội dung thật ở cả hai chế độ (CI).
- Xoá mục khỏi YAML **không** xoá khỏi DB (tiến độ người dùng có thể trỏ tới). Không đổi `key` đã import.

## Định dạng

Mỗi file có thể chứa bất kỳ phần nào: `sources`, `courses`, `units`, `kana`, `words`, `characters`, `grammar`,
`sentences`, `passages`. Tham chiếu được trỏ sang file khác. Enum viết chữ thường (`draft`, `hiragana`, `n5`).
Mỗi phần map sang một bảng riêng (D13); DB có CHECK, nên `ContentBundle` báo lỗi trước để dễ đọc.

```yaml
sources:
  - { key: jmdict, name: JMdict, license: CC BY-SA 4.0, url: …, licenseUrl: …, attribution: … }
courses:
  - { key: ja.course.n5, language: ja, level: n5, title: Sơ cấp N5, position: 2, status: draft }
units:
  - key: ja.n5.u01
    course: ja.course.n5
    position: 1
    title: Chào hỏi
    canDo:                        # tuỳ chọn: câu "bây giờ bạn có thể…" (D34), mở đầu "<động từ> được"
      - 'Chào được theo thời điểm trong ngày, cảm ơn và xin lỗi.'
    task:                         # nhiệm vụ cuối chương (D115), xem bên dưới
      steps: ['Bạn gặp một người mới. Chào và nói tên.']
      listen: [ja.sentence.…]     # tuỳ chọn: câu phải nghe trước khi làm
      model: [ja.sentence.…]      # câu mẫu, hiện sau khi làm xong
    status: draft
    lessons:                      # vị trí bài = thứ tự trong list
      - key: ja.n5.u01.l01
        title: Lời chào hằng ngày
        status: draft
        items: [ja.word.konnichiha, …]   # key của kana/word/character/grammar/sentence, không lặp
words:
  - key: ja.word.taberu
    status: draft                 # draft | reviewed
    source: jmdict                # key trong sources
    sourceRef: 1358280            # id ở nguồn (tuỳ chọn)
    written: 食べる               # bỏ trống nếu từ chỉ viết bằng kana
    reading: たべる
    meaningsVi: [ăn]
    examples: [ja.sentence.…]     # key câu ví dụ (tuỳ chọn)
sentences:
  - key: ja.sentence.kore-wa-nan-desu-ka
    status: draft
    source: ai
    text: これは何ですか。
    reading: これはなんですか。
    furigana: これは何[なん]ですか。   # tuỳ chọn (D45), xem bên dưới
    translationVi: Cái này là cái gì?
passages:                         # hội thoại / bài đọc của một bài (D44)
  - key: ja.passage.n5.u02.l01
    lesson: ja.n5.u02.l01         # passage tự trỏ tới bài; mỗi bài tối đa một passage
    kind: dialogue                # dialogue | reading | listening (nghe trước, D122)
    title: Trong lớp học
    gist: [Hỏi tên đồ vật, Mua đồ, Hẹn nhau]     # ý chính; đáp án đúng đứng đầu, app tự trộn
    question: Mai hỏi về cái gì?                 # một chi tiết, đi cùng answers
    answers: [Quyển từ điển, Cái ô, Cái cặp]
    status: draft
    source: ai
    lines:                        # mỗi dòng là một câu; dialogue: mọi dòng có speaker; reading: không có
      - { speaker: 'Mai', sentence: ja.sentence.kore-wa-nan-desu-ka }
```

| Phần | Bắt buộc | Tuỳ chọn |
|---|---|---|
| `kana` | `character` (1–2 chữ đúng bảng), `script` (`hiragana`/`katakana`), `romaji` (a–z), `group` (`basic`/`dakuten`/`handakuten`/`yoon`), `row`, `position` | |
| `words` | `reading` (đúng luật ngôn ngữ: `ja` chỉ kana), `meaningsVi` (≥ 1) | `written`, `meaningsEn`, `partOfSpeech`, `level` (cấp của ngôn ngữ, viết thường: `n5`), `note`, `examples`, `sourceRef` |
| `characters` | `character` (đúng 1 chữ Hán: kanji/hán tự), `meaningsVi` (≥ 1) | `hanViet` (âm Hán Việt, viết hoa), `meaningsEn`, `readings` (`{on: [...], kun: [...]}` với `ja`; `pinyin` với `zh`; okurigana trong ngoặc: `まな(ぶ)`), `strokeCount`, `level`, `sourceRef` |
| `grammar` | `pattern`, `explanationVi` | `meaningVi`, `level`, `examples`, `clozes` |
| `sentences` | `text`, `translationVi` | `reading`, `furigana`, `translationEn`, `sourceRef`, `sourceAuthor` (bắt buộc với Tatoeba) |
| `passages` | `lesson`, `kind`, `title`, `lines` (≥ 1, mỗi dòng có `sentence`; `speaker` bắt buộc với `dialogue`, cấm với `reading`, tuỳ ý với `listening`) | |

**Furigana (D45):** viết cách đọc trong ngoặc vuông ngay sau cụm chữ cần chú thích: `先生[せんせい]はあそこよ。`,
`食[た]べる`, `CD[シーディー]`. Cụm được chú thích là dãy chữ liền trước `[` không phải kana, khoảng trắng hay dấu câu
(chữ Hán, 々, chữ Latin, số), nên okurigana tự nằm ngoài. Bộ nạp kiểm: bỏ phần `[...]` phải ra đúng `text`; mọi chữ
Hán đều có cách đọc; ghép cách đọc phải ra đúng `reading` (bỏ qua dấu câu, khoảng trắng, khác biệt hiragana/katakana).
Câu chỉ có kana không cần `furigana`.

**Passage (D44):** passage nêu `lesson` của nó (bài không liệt kê passage), nên passage `draft` bị bỏ ở prod mà bài
`reviewed` vẫn chạy. Passage `reviewed` chỉ được trỏ tới bài và câu `reviewed`. Câu được lặp trong cùng passage
(hai người cùng nói よろしくお願いします). Chỉ dùng từ và ngữ pháp đã dạy tới bài đó.

**Câu hỏi đọc hiểu (D115):** mọi passage đều có `gist`, `question`, `answers`, viết bằng tiếng Việt (test CI kiểm). Trả
lời được chỉ từ bài đọc; mỗi phương án sai phải sai rõ ràng theo bài đọc, và đáp án đúng không được luôn dài nhất.

**Câu điền khuyết viết sẵn (D122):** `clozes` của một mẫu ngữ pháp là danh sách câu ví dụ có phần cần giấu trong ngoặc
vuông, đáp án đúng đứng đầu: `"本を[読んで|読みて|読って|読いて]ください。"`. Bỏ ngoặc phải ra đúng `text` của một câu trong
`examples` (test CI kiểm); từ 3 phương án trở lên, khác nhau. Câu viết sẵn được dùng thay câu app tự sinh từ `pattern`.
Bắt buộc khi `pattern` không có phần cố định để giấu; nên viết cho mẫu mà cái khó là chia động từ chứ không phải trợ từ.
Học viên thấy cả bản dịch, nên phương án sai phải sai ngữ pháp hoặc khác nghĩa rõ ràng so với bản dịch đó.

**Đoạn nghe (D122):** passage `listening` ở phần Nghe của bài: học viên nghe, trả lời `gist` và `question`, rồi mới thấy
chữ. Dùng cho bài đánh giá, với câu chưa xuất hiện ở đâu khác.

**Chương đánh giá cuối khoá (D123):** chương cuối của mỗi khoá gồm bài có `items: []` và một passage (hai `listening`, hai
`reading`). Bài không có mục nào chỉ hợp lệ khi có passage; điểm của bài là điểm trung bình các phần kỹ năng. Câu có key
`<lang>.sentence.final.<cấp>.<bài>.<số>`, không dùng lại ở bài nào khác; chỉ dùng từ và ngữ pháp đã dạy trong khoá. Thêm
chương mới vào khoá thì đặt trước chương này.

**Nhiệm vụ cuối chương (D115):** mọi unit đều có `task` (test CI kiểm). Tình huống và dữ kiện phải mới, không chép lại
bài đã học; đủ dữ kiện để làm mà không phải đoán; chỉ dùng từ và ngữ pháp đã dạy tới hết unit. Câu riêng của nhiệm vụ
có key `<lang>.sentence.task.<cấp>.<unit>.<số>`; câu nào đã có trong nội dung thì trỏ tới câu đó. Nếu mọi câu là từ đơn
(không dấu câu cuối) thì app cho đánh dấu từng từ thay vì chấm 4 mục.

**Câu một từ (D114):** trong bài phát âm (Kana, thanh điệu), mục `sentences` có thể là một từ, **không có dấu câu cuối**
(`きょう`, `马`). App nhận ra nhờ dấu câu: hỏi nghe từ dễ nhầm, không bắt nói, không đưa vào trang Luyện tập, không tạo
thẻ ôn hay mục từ điển. Câu thật luôn phải có dấu câu cuối.

**Chuyển passage sang bài khác:** không đổi `lesson` của một passage đã import (mỗi bài một passage, DB kiểm ngay từng
dòng nên app không khởi động được). Giữ `key` ở bài cũ và đổi `title`, `kind`, `lines`; bài mới dùng key mới.

Mọi mục đều cần `key`, `status`, `source`. Course cần `language`; `level` để trống với khoá ngoài khung cấp
(Kana). Unit có thể có `canDo`: danh sách câu tiếng Việt mô tả người học làm được gì sau unit (D34), hiện trên trang
tiến độ khi mọi bài của unit đã xong; viết cụ thể, đo được, mở đầu bằng "<động từ> được", và ví dụ chỉ dùng
chữ/âm đã dạy tới unit đó (không vượt nội dung unit dạy).

## Đa ngôn ngữ (D18)

- **Ngôn ngữ của một mục là đoạn đầu của key**: `ja.word.taberu` → `ja`. Key không bắt đầu bằng mã ngôn ngữ
  đã có luật là lỗi import. Thư mục nội dung theo ngôn ngữ: `content/<lang>/`.
- Bảng dùng chung mọi ngôn ngữ: `word`, `han_character` (+ `han_character_reading`), `grammar_point`,
  `example_sentence`, `course`. Chỉ thứ thật sự riêng một ngôn ngữ mới có bảng riêng (`kana`).
- **Cấp độ là dữ liệu**, không phải enum: bảng `proficiency_level` (JLPT, HSK, CEFR). YAML ghi mã cấp viết
  thường (`n5`, `hsk1`, `a1`).
- Luật riêng từng ngôn ngữ nằm trong `curriculum/engine/LanguageRules` (cách đọc hợp lệ, loại cách đọc của chữ
  Hán, danh sách cấp). Thêm ngôn ngữ = một `LanguageRules` + dòng `language` + seed `proficiency_level`
  (test `languageRuleLevels_matchTheSeededLevels` kiểm hai bên khớp). Không thêm bảng, enum hay API.

- Quy ước key: `ja.<loại>.<slug>`, kana `ja.kana.hira.<romaji>` / `ja.kana.kata.<romaji>` (ぢ/づ dùng `di`/`du`),
  từ `ja.word.<romaji cách đọc>` (đồng âm thêm `-2`, `-3`, số nhỏ nhất còn trống),
  chữ Hán `<lang>.kanji.<chữ>` (`zh` dùng `zh.hanzi.<chữ>`), câu Tatoeba `<lang>.sentence.tatoeba-<id>`.
  Key là duy nhất trên mọi loại mục.
- YAML ở đây không có boolean: `no`, `on`, `off` được đọc là chuỗi, không cần bọc nháy.
- Mục `reviewed` chỉ được trỏ tới mục `reviewed` (course của unit, item của lesson, câu ví dụ); vi phạm là
  lỗi import.

## Tiếng Anh (R8, D71–D75)

- Thư mục `content/en/`; khoá `en.course.a1`, unit `en.a1.u01`, bài `en.a1.u01.l01`, passage `en.passage.a1.u01.l01`.
- Key từ `en.word.<từ viết thường, cách bằng ->` (`en.word.good-morning`, `en.word.i`); hai từ loại cùng chữ thêm
  `-n`/`-v`/`-adj` (`en.word.book-n`, `en.word.book-v`). Câu tự viết `en.sentence.<slug câu>`, câu Tatoeba
  `en.sentence.tatoeba-<id>`.
- `written` bắt buộc (từ đúng chính tả Mỹ); `reading` là **IPA giọng Mỹ, dạng mạnh**, không có `/`, không dấu chấm
  âm tiết, không dấu dài `ː`, không dấu nối `͡` (`ˈwɔtɚ`, `ðæt`), âm "or" ghi `ɔɹ`, âm "er" có trọng âm ghi `ɝ`; `partOfSpeech` bắt buộc; `forms` chỉ ghi dạng bất
  quy tắc và biến thể Anh–Anh (`[went, gone]`, `[children]`, `[colour]`) — dạng có quy tắc do `EnglishRules` tính.
- Không có `furigana`, `kana`, `characters`; câu không cần `reading`.
- Mẫu ngữ pháp viết theo ký hiệu D75: chỗ trống viết hoa (`S`, `N`, `Adj`, `V-ing`), phần cố định viết thường
  (trừ `I`), `+` nối các phần, `／` cho phương án, `・` cho mẫu thay thế: `S + am／is／are + from + N`.
- Nguồn: IPA, từ loại, dạng từ từ Wiktionary (`source: wiktionary`, script `scripts/content/en/`); cấp theo CEFR-J,
  từ CEFR-J không có (tên nước, cụm cố định) thì LearnFlow tự gán, ghi trong `data/*.fixes.tsv`. Câu Tatoeba ghi
  cả tác giả câu Anh và câu Việt: `sourceAuthor: CK; vi tucm`.

## Tiếng Trung (R9, R17, HSK 1)

- Thư mục `content/zh/`; khoá `zh.course.hsk1`, unit `zh.hsk1.u00`…, chữ Hán giản thể, cấp `hsk1`. Danh sách từ theo đề
  cương HSK công bố 11/2025 (300 từ, D128); `zh.hsk1.u06` là chương đánh giá cuối khoá nên luôn đứng cuối.
- `reading` là **Pinyin có dấu thanh**, âm tiết cách nhau một khoảng trắng (`nǐ hǎo`); không có `furigana`/`kana`.
  Chữ Hán đơn dùng key `zh.hanzi.<chữ>`, `readings` có `pinyin`.
- Nghĩa Việt viết tay hoặc AI nháp, `status: draft` đến khi có người duyệt. Nguồn và giấy phép: bảng §3 của plan chính.

## Đề thi thử (R16, D127)

- Một file một đề ở `backend/src/main/resources/exam/` (không nằm trong `content/`, không import vào database):
  `sections` (phần, `minutes`, `listening: true` cho phần nghe) → `groups` (dạng bài: `ask`, `tip`, `text` dùng chung) →
  `questions` (`text`, `script` cho phần nghe, `options`, `answer` đếm từ 1, `why` tiếng Việt). `spoken: true`: lựa chọn chỉ
  được nghe. `ExamPaper` kiểm cấu trúc lúc khởi động.
- Furigana dạng `漢字[かんじ]`, phần gạch chân đặt trong `{ }`. Kanji chưa dạy ở N5 phải có furigana hoặc viết bằng kana.
- Tự viết, không chép đề thật hay sách luyện thi. Đề đã có người thi thì **không thêm, bớt, đổi thứ tự câu** (đáp án lưu theo
  vị trí); cần đổi thì tạo đề mới.

## Nguyên tắc

- **File YAML trong thư mục nội dung là nguồn sự thật.** Duyệt nội dung chính là review PR.
- Mỗi mục có `content_key` ổn định (ví dụ `ja.word.taberu`), không đổi sau khi đã import.
- Mỗi mục có trạng thái `draft` hoặc `reviewed`. Chỉ `reviewed` được import vào môi trường thật.
  Nội dung do AI sinh luôn bắt đầu ở `draft`.
- Mỗi mục ghi **nguồn** (JMdict, KANJIDIC2, Tatoeba, AI, tự viết).
- Nghĩa (`meaning`) luôn là **tiếng Việt**, tự nhiên, nghĩa thông dụng nhất đặt trước. Giữ nghĩa tiếng
  Anh gốc ở trường riêng để đối chiếu.
- Câu ví dụ chỉ dùng từ vựng và ngữ pháp **không vượt cấp** của mục đó.
- Cách đọc (furigana, pinyin…) khớp ngữ cảnh và khớp chữ Hán tương ứng.
- Không chép nội dung từ giáo trình hoặc trang web thương mại không có giấy phép tương thích.

## Giấy phép

| Nguồn | Giấy phép | Phải làm |
|---|---|---|
| JMdict, KANJIDIC2 | CC BY-SA 4.0 | Ghi nguồn; dữ liệu phái sinh giữ CC BY-SA. Không dùng số liệu tần suất của Halpern. Kiểm tra bản mới mỗi tháng: `ja/check-dictionary-updates.ts` (D110); thêm từ JMdict thì chạy lại với `--update yes` |
| Tatoeba | CC BY 2.0 FR (một phần CC0) | Ghi nguồn và link; không dùng audio của Tatoeba |
| Wiktionary (qua kaikki.org) | CC BY-SA 4.0 | Ghi nguồn; dữ liệu phái sinh (IPA, dạng từ) giữ CC BY-SA. Không dùng audio |
| CEFR-J Wordlist 1.5 | Miễn phí cho nghiên cứu và thương mại, có trích dẫn | Trích dẫn: "The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies." |
| Danh sách từ JLPT trên mạng | Không rõ | **Không dùng** (D111): không chép, không đối chiếu. Từ N5 do LearnFlow chọn theo chủ đề, tra JMdict, ở `ja/n5/words-*.yaml`; cấp là ước lượng của LearnFlow |
| AnimCJK | LGPL / Arphic | Giữ dòng giấy phép ở đầu mỗi SVG và hai tệp `LGPL.txt`, `ARPHICPL.TXT` (không sửa) trong `frontend/public/stroke-order/`; Kanji (dạng Nhật) ở thư mục con `ja/`, chữ Hán (dạng Trung) ở ngoài. Thêm từ/chữ mới thì chạy `scripts/vendor-stroke-order-svgs.mjs`; giao diện không còn hiện dòng ghi nguồn (D43) |

## Quy trình

- Script nhập/làm giàu nằm ở `scripts/content/` (TypeScript), chạy tay, không chạy trong app. Phần dùng chung
  ở `lib/` và `enrich-ai.ts`; nguồn riêng từng ngôn ngữ ở `scripts/content/<lang>/`.
- Script làm giàu bằng AI ghi lại model và prompt đã dùng để làm lại được.
- Mọi thay đổi nội dung đi qua subagent `content-reviewer` trước khi mở PR.
