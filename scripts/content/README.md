# Content scripts (R1 mục F)

Chạy tay, không chạy trong app. Node 22 chạy thẳng file `.ts` (không cần build). Kết quả là YAML ở
`backend/src/main/resources/content/` với `status: draft`; người duyệt mới chuyển sang `reviewed`.
Quy ước nội dung và giấy phép: `.claude/rules/content.md`. Phần dùng chung: `lib/`, `enrich-ai.ts`;
nguồn riêng từng ngôn ngữ: `<lang>/` (`ja/`, `en/`).

## Luồng

```
nguồn (tải về, không commit)  →  import-*.ts  →  candidates.json  →  enrich-ai.ts  →  content/*.yaml
```

| Script | Đầu vào | Ra |
|---|---|---|
| `ja/import-kanjidic.ts --input kanjidic2-en.json --level N5 --out kanji.json` | KANJIDIC2 JSON (jmdict-simplified) | chữ Hán theo cấp, kèm âm Hán Việt, `readings` on/kun, số nét |
| `ja/import-jmdict.ts --input jmdict-eng.json --words words.tsv --out words.json` | JMdict JSON + danh sách từ | id JMdict, từ loại, nghĩa tiếng Anh (nghĩa đầu tiên) |
| `ja/import-tatoeba.ts --sentences … --vie-links … --vie … --eng-links … --eng … --words words.tsv --out s.json` | file per-language của Tatoeba | câu ngắn chứa từ, kèm id + tác giả (CC BY) |
| `ja/check-dictionary-updates.ts --jmdict jmdict-eng.json --kanjidic kanjidic2-en.json --report report.md [--update yes]` | JMdict, KANJIDIC2 JSON mới nhất | từ và chữ Hán đang dạy đã đổi trong từ điển; `--update yes` lưu mốc so sánh mới vào `data/ja-dictionary-snapshot.json` |
| `en/import-wiktionary.ts --fetch <dir> --words words.tsv` | danh sách từ | tải trang từng từ của kaikki.org (bỏ qua file đã có) |
| `en/import-wiktionary.ts --dir <dir> --words words.tsv --cefrj cefrj.csv --fix fixes.tsv --out words.json` | trang kaikki + CEFR-J | IPA giọng Mỹ, từ loại, dạng bất quy tắc, cấp CEFR-J; báo từ thiếu IPA hoặc không phải A1 |
| `en/import-tatoeba.ts --eng … --vie … --links … --words words.tsv --out s.json` | file per-language của Tatoeba | câu Anh ngắn có bản dịch Việt, kèm id + tác giả hai câu |
| `enrich-ai.ts --in x.json --out file.yaml [--vi file.tsv] [--model …]` | candidates | YAML; tiếng Việt lấy từ `--vi` hoặc Claude API |

`words.tsv`: `key<TAB>written<TAB>reading<TAB>level`. File `--vi`: `key<TAB>nghĩa|nghĩa…` (câu: `dịch|cách đọc`;
kanji thêm cột 3 là âm Hán Việt giữ lại; từ thêm cột 3 là nghĩa tiếng Anh giữ lại, cột 4 là ghi chú).
Tiếng Anh: `words.tsv` là `key<TAB>written<TAB>từ loại<TAB>unit`; `fixes.tsv` là `key<TAB>IPA<TAB>forms<TAB>level`
(sửa tay: dạng mạnh thay dạng yếu, IPA Mỹ khi Wiktionary chỉ có giọng Anh, dạng từ còn thiếu, cấp cho từ CEFR-J không có). Dữ liệu đầu vào đã dùng nằm ở `data/` để chạy lại được.

## Nguồn tải

- JMdict / KANJIDIC2: https://github.com/scriptin/jmdict-simplified/releases (`jmdict-eng-*.json.tgz`,
  `kanjidic2-en-*.json.tgz`), CC BY-SA 4.0 © EDRDG.
- Tatoeba: https://downloads.tatoeba.org/exports/per_language/ (`jpn_sentences_detailed`, `jpn-vie_links`,
  `vie_sentences`, `jpn-eng_links`, `eng_sentences`; tiếng Anh: `eng_sentences_detailed`, `vie_sentences_detailed`,
  `vie-eng_links`), CC BY 2.0 FR. Không dùng audio.
- Wiktionary (tiếng Anh): trang từng từ của https://kaikki.org/dictionary/English/ (wiktextract), CC BY-SA 4.0.
- CEFR-J Wordlist 1.5: https://github.com/openlanguageprofiles/olp-en-cefrj (`cefrj-vocabulary-profile-1.5.csv`),
  dùng thương mại được nếu trích dẫn.

## Chế độ AI

Không có `--vi`: `npm install` trong thư mục này, rồi đăng nhập (`ANTHROPIC_API_KEY` hoặc `ant auth login`).
Mặc định model `claude-opus-5-5`. Header của YAML ghi model và prompt đã dùng.

## Cập nhật từ điển hằng tháng

`.github/workflows/dictionary-update.yml` chạy ngày 1 mỗi tháng (hoặc bấm chạy tay) và mở một issue nếu có mục đã đổi.
Xử lý: sửa nội dung nếu thay đổi ảnh hưởng tới người học (qua `content-reviewer`), chạy script với `--update yes`, commit
cả tệp mốc. Thêm từ mới lấy từ JMdict thì cũng chạy `--update yes`.

## Test

`node --test scripts/content/scripts.test.ts` (chỉ hàm thuần, không cần file nguồn).

## Đã chạy (2026-11-20)

- `ja/kanji/n5.yaml`: 103 kanji N5 (section `characters`, KANJIDIC2 3.6.2+20261116), nghĩa Việt `data/kanji-n5.vi.tsv`.
- `ja/n5/unit-02-03.words.yaml`: 38 từ (JMdict), nghĩa Việt giống migration V22.
- 2026-12-28: `data/n5-n4-remaining.words.tsv`, 148 từ của N5 unit 0, 4–10 và N4 unit 1 (JMdict 3.6.2+20261221203755): id và nghĩa
  tiếng Anh ghi thẳng vào YAML, 18 từ thêm nghĩa thứ hai của cùng mục JMdict bằng tay; nghĩa Việt và ghi chú của LearnFlow giữ nguyên.
- `ja/n5/unit-02-03.sentences.yaml`: 9 câu Tatoeba chọn tay (đúng cấp N5, qua content-reviewer) từ 151 ứng viên;
  id các câu giữ lại nằm trong `data/n5-units-02-03.sentences.vi.tsv`.

## Đã chạy (2026-12-21, tiếng Anh)

- `en/a1/unit-01-03.words.yaml`: 104 từ A1 unit 1–3 (Wiktionary qua kaikki.org, tải 2026-12-21; CEFR-J 1.5),
  danh sách `data/en-a1-units-01-03.words.tsv`, sửa tay `data/en-a1-units-01-03.fixes.tsv`, nghĩa Việt
  `data/en-a1-units-01-03.words.vi.tsv`.
- Câu Tatoeba của `en/a1/unit-01.yaml`…`unit-03.yaml`: chọn tay từ 387 ứng viên (`--per-word 4 --max-words 7`),
  bản dịch Việt giữ của Tatoeba (sửa nếu sai), ghi cả hai tác giả.

## Đã chạy (2026-12-28, bổ sung từ tiếng Anh A2)

- `en/a2/unit-01-10-extra.words.yaml`: 188 từ cho 20 bài mới (2 bài cuối mỗi unit A2). Wiktionary qua kaikki.org, tải 2026-12-28;
  CEFR-J 1.5. Danh sách, sửa tay và nghĩa Việt: `data/en-a2-units-01-10-extra.{words,fixes,words.vi}.tsv`. Từ B2 của CEFR-J bị loại;
  một số từ B1 thông dụng (passport, foot, pain…) giữ nguyên cấp `b1`.
- Tải tuần tự một tiến trình: tải song song làm kaikki.org ngừng nhận kết nối.
