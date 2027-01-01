# Refactor LearnFlow thành app học tiếng Nhật có lộ trình (sơ cấp → trung cấp)

> Trạng thái: **đề xuất, chờ duyệt**. Chưa có code nào được viết theo plan này.
> Bối cảnh: đây là bản refactor hoàn toàn mới. Tài liệu của LearnFlow cũ (app tự học cho 1 người,
> người dùng tự nhập từ) đã bị xoá. Từ nay file này là nguồn yêu cầu và decision log duy nhất.

---

## 1. Mục tiêu

Người học tiếng Nhật từ con số 0 tới khoảng N3 mở app và:

1. Biết ngay **hôm nay học gì** — một nút "Học tiếp", không phải tự chọn.
2. Học **đủ 4 kỹ năng** trong mỗi bài, không chỉ thuộc nghĩa từ.
3. **Thấy mình tiến bộ** — tiến độ tới N5/N4/N3, chuỗi ngày học, "bây giờ bạn có thể…".
4. Không bị dồn ôn tập, không sợ sai khi luyện nói.

## 2. Quyết định đã chốt (decision log)

| # | Vấn đề | Quyết định | Ghi chú |
|---|---|---|---|
| D1 | Đối tượng | Nhóm nhỏ → sau này công khai, có thanh toán để mở giới hạn AI | Bản cũ chỉ phục vụ 1 người dùng và không có gamification. Gamification chỉ ở mức nhẹ: streak, mục tiêu ngày. Không leaderboard. Đăng ký mở, **không dùng mã mời** (bỏ ngày 2026-11-19; tắt đăng ký bằng `app.auth.registration-enabled`). |
| D2 | Nền tảng | Web, **mobile-first** (responsive). PWA cài được trên Android ở phase sau | Không có macOS nên không build iOS native. |
| D3 | Ngôn ngữ ưu tiên | **Tiếng Nhật trước**, lộ trình Kana → N5 → N4 → N3 | Anh/Trung bị ẩn khỏi UI (cờ `language.enabled`) cho tới khi có nội dung, dữ liệu cũ giữ nguyên. |
| D4 | Nguồn nội dung | Dữ liệu mở có giấy phép rõ ràng + AI sinh phần thiếu + **người duyệt** trước khi vào app | Xem §3. Nội dung là dữ liệu cố định trong DB, **không** sinh realtime lúc người dùng học. |
| D5 | Kỹ năng nói | Shadowing + Web Speech API (miễn phí) | Không dùng dịch vụ chấm phát âm trả phí ở phase này. |
| D6 | Hạ tầng | Giữ 1 VPS hiện tại, tối ưu chi phí | Scale khi có người dùng trả phí. |
| D7 | Múi giờ | Mỗi người dùng có `timezone`; "hôm nay", streak, giới hạn từ mới tính theo giờ địa phương | Sửa vấn đề hiện tại: mọi ranh giới ngày đang tính theo UTC (lệch 7h với VN). |
| D8 | Giới hạn AI | Đếm lượt gọi AI theo user/ngày ngay từ bây giờ (`ai_usage`), quota cấu hình được | Chuẩn bị cho thanh toán sau này, đồng thời chặn chi phí AI bị đội lên. |
| D9 | Formatter + tiêu chuẩn cho Claude Code | Backend: Spotless (google-java-format AOSP, `ratchetFrom origin/dev`). Frontend: Prettier (devDependency). Bộ `.claude/` gồm hook chặn cứng, skill `implement-feature`/`pre-pr`, subagent `code-reviewer`/`content-reviewer` | Spotless là maven plugin, không vào runtime. Ratchet tránh một diff format toàn repo. Quy tắc chi tiết: `AGENTS.md` §1.8, `CLAUDE.md`. |
| D10 | ~~Bảng nội dung một bảng `content_item` + JSONB~~ | **Thay bằng D13** | Đã bỏ ngày 2026-11-18. |
| D11 | Vị trí file nội dung | `backend/src/main/resources/content/` thay vì `content/` ở gốc | Docker build context của backend là `backend/`; để ở đây nội dung tự vào jar, không phải sửa Dockerfile/deploy. |
| D12 | Reset database (2026-11-18) | Xoá V1–V15 và mọi module dùng schema cũ (`vocabulary`, `srs`, `study`, `dailyplan`, `dashboard`, `exercise`, `mistake`, `progress`), viết lại từ `V1`, **mỗi bảng một migration** (`V{n}__create_<table>_table.sql`). Ngoại lệ một lần của luật "không sửa migration đã apply" | Schema cũ gắn SRS vào bảng từ tự nhập, lặp `user_id` không ràng buộc, seed dữ liệu trong Flyway. **Prod phải xoá schema cũ trước khi deploy, mất toàn bộ dữ liệu cũ.** Thiết kế: `plan/2026-11-18-database-redesign.md`. `Sm2Algorithm` cũ lấy lại từ git history khi làm R2–R3. |
| D13 | Bảng nội dung | Bảng riêng từng loại: `kana`, `jp_word`, `jp_kanji`, `grammar_point`, `example_sentence`, nghĩa dùng `TEXT[]`; liên kết đa hình theo kiểu exclusive arc (một cột FK cho mỗi loại + `CHECK num_nonnulls(...) = 1`) | Ràng buộc nằm ở DB. Chưa tạo `word_kanji`. |
| D14 | SRS | Thẻ `srs_card` trỏ thẳng tới nội dung global (exclusive arc), không chép sang bảng của user; "Từ của tôi" là bảng `user_word` riêng, cũng có thẻ | Thay §5.2 cũ (`vocabulary.catalog_word_id`). Bảng học/ôn tập tạo ở migration của R2–R4. |
| D15 | ~~Đa ngôn ngữ: chỉ `course` có `language_id`, bảng `jp_*`~~ | **Thay bằng D18** | Bỏ ngày 2026-11-20. |
| D16 | Phiên đăng nhập | Access token JWT 15 phút trong body + refresh token xoay vòng 30 ngày trong cookie HttpOnly (bảng `refresh_token`, lưu SHA-256, thu hồi cả chuỗi khi token bị dùng lại); đăng ký có xác nhận mật khẩu; có đổi mật khẩu | Thay JWT 12 giờ không thu hồi được. Đổi mật khẩu đăng xuất mọi thiết bị (access token cũ còn tối đa 15 phút). |
| D17 | UI kit | Ant Design 6 (`antd`, `@ant-design/icons`) + Tailwind 4. Style antd nằm trong `@layer antd` (`@ant-design/cssinjs` `StyleProvider layer`), xếp dưới Tailwind utilities; layout hàng/cột dùng `Flex` của antd | antd cho form, modal, table có sẵn khả năng truy cập; layer để class Tailwind luôn đè được mặc định của antd. Bundle JS tăng (> 500 kB), cần tách chunk sau. |
| D18 | Nội dung đa ngôn ngữ (2026-11-20) | **Lõi chung + phần mở rộng theo ngôn ngữ.** Bảng chung có `language_id`: `word`, `han_character` (kanji/hán tự) + `han_character_reading` (on/kun/pinyin), `grammar_point`, `example_sentence`. Cấp độ là dữ liệu: `proficiency_level` (JLPT/HSK/CEFR) thay enum `JlptLevel`/`CourseLevel`. Chỉ thứ thật sự riêng một ngôn ngữ mới đặt tên riêng (`kana`). Luật kiểm tra theo ngôn ngữ nằm trong `LanguageRules` (hiện chỉ `ja`). Ngôn ngữ của mục nội dung lấy từ tiền tố key (`ja.`). | Thay D15. Làm bằng migration V25+ (V1–V24 đã merge, không sửa). API: `lang` bắt buộc, trường `level` thay `jlptLevel`. Plan: `plan/2026-11-20-multilingual-content.md`. |
| D19 | Tiến độ bài học (2026-12-05) | `lesson_progress` (mở khoá tuần tự, bỏ qua bằng bài kiểm tra) làm ngay ở **R2** cho khoá Kana, không đợi R3 | Kana cần thứ tự hàng chữ và cho người đã biết Hiragana bỏ qua (§4.1). R3 dùng lại nguyên bảng. Plan: `plan/phase-r2-kana.md`. |
| D20 | Cột của `srs_card` (2026-12-05) | Tạo ở R2 với 4 cột FK exclusive arc: `kana_id`, `word_id`, `han_character_id`, `grammar_point_id`. `user_word_id` thêm ở R3 cùng bảng `user_word` | Tránh sửa CHECK `num_nonnulls` nhiều lần; `user_word` chưa có nên chưa tạo FK được. |
| D21 | Luyện viết ở R2 (2026-12-05) | Xem animation thứ tự nét → viết trên giấy → **tự đánh giá** 4 mức. Không có canvas, không chấm nét tự động | Đủ cho mục tiêu "đọc được Kana"; chấm nét vẽ là việc lớn, để sau R7. |
| D22 | Câu trả lời → điểm SM-2 (2026-12-05) | Trắc nghiệm: sai → `AGAIN`, đúng nhưng > 8 s → `HARD`, đúng → `GOOD`; **không tự cho `EASY`**. Câu tự đánh giá: người dùng chọn 4 mức | Trắc nghiệm 4 lựa chọn có 25% đoán trúng; `EASY` tự động đẩy khoảng ôn quá xa. Ngưỡng là hằng số trong `srs/engine`, chỉnh khi có dữ liệu `response_ms`. |
| D23 | Phạm vi khoá Kana (2026-12-05) | Khoá Kana gồm bảng chữ cơ bản, âm đục/bán đục, âm ghép (208 chữ, 40 bài). っ nhỏ, trường âm ー và Katakana mở rộng (ティ, ファ, ヴ…) dạy ở unit đầu khoá N5 trong **R3** | Ba thứ này chỉ có nghĩa khi gặp trong từ thật; content-reviewer lưu ý thiếu chúng thì khó đọc từ N5. |
| D24 | Thẻ ôn của bài N5 (2026-12-05) | Từ và chữ Hán thành thẻ khi hoàn thành bài; ngữ pháp và câu ví dụ chưa có thẻ ở R3, thẻ ngữ pháp làm ở **R6** cùng sổ lỗi | Hỏi ngữ pháp cần bài tập riêng (R5–R6). Plan: `plan/phase-r3-n5-path.md`. |
| D25 | Kiểu hỏi từ và chữ Hán (2026-12-05) | Từ: chưa thuộc → nhìn từ (furigana) chọn nghĩa; `REVIEW` < 6 ngày → nghe chọn nghĩa; ≥ 6 ngày → nghĩa gõ kana, xen kẽ với nhìn chữ Hán chọn cách đọc. Chữ Hán: chưa thuộc → chọn nghĩa (kèm âm Hán Việt); `REVIEW` → chọn cách đọc | §4.5 "từ mới bắt đầu bằng kiểu dễ"; âm Hán Việt giúp người Việt nhớ chữ. |
| D26 | Ô gõ kana (2026-12-05) | Gõ romaji hoặc kana; client đổi romaji → hiragana bằng hàm thuần, so khớp sau chuẩn hoá (katakana → hiragana); client gửi `correct` | Không phải ai cũng có bàn phím tiếng Nhật; không thêm dependency. |
| D27 | Hoãn khỏi R3 (2026-12-05) | `user_word` ("Từ của tôi") → **R5** cùng "chạm từ để thêm vào ôn tập"; `activity_log` → **R4** cùng streak; không khoá chéo giữa khoá Kana và N5 (xếp lớp ở onboarding R4) | R3 tập trung "học trọn Unit 1 N5". Thay cột Phase "R3" của `user_word` và "R3–R4" của `activity_log` trong thiết kế database. |
| D28 | Điều hướng và furigana (2026-12-05) | Route chung `/courses/:courseKey`, `/lessons/:lessonKey`; `/kana` giữ làm trang bảng chữ. Furigana R3 là `<ruby>` cho cả từ; căn theo từng chữ Hán ở R5 | Một trình phát bài cho mọi khoá; căn theo chữ cần dữ liệu tách chữ chưa có. |
| D29 | `activity_log` (2026-12-05) | Một dòng cho mỗi bài học hoàn thành và mỗi lần thi bỏ qua (`LESSON`/`TEST_OUT`, `duration_seconds` do client đo, ≤ 3600). Lượt ôn **không** chép vào đây; phút học một ngày = tổng `duration_seconds` + tổng `review_log.response_ms` | Không lặp dữ liệu suy ra được. Biểu đồ 4 kỹ năng để R5. Plan: `plan/phase-r4-today-progress.md`. |
| D30 | Streak (2026-12-05) | Ngày có học = có ≥ 1 hoạt động hoặc ≥ 1 lượt ôn (ngày địa phương). Đếm lùi từ hôm qua; mỗi tuần ISO tự dùng tối đa 1 ngày nghỉ bù. Tính thuần từ log; **bỏ bảng `streak_freeze`**. Mục tiêu phút không là điều kiện giữ streak | Không ai mất chuỗi vì quên bấm; không có trạng thái lệch. |
| D31 | Phiên "Hôm nay" (2026-12-05) | Không lưu phiên: engine thuần dựng bước từ trạng thái — ôn đến hạn (≤ `dailyMinutes × 3` thẻ) → bài tiếp theo (nếu chưa chạm giới hạn mục mới) → bài thứ hai khi ≥ 15 phút và không có thẻ đến hạn. **Bỏ bảng `daily_session`, `daily_session_step`**. Bước "kỹ năng yếu nhất" để R5 | "Dừng rồi học tiếp" tự đúng; không bảng nào phải đồng bộ. |
| D32 | Khoá đang học và xếp lớp (2026-12-05) | Khoá đang học = khoá đầu tiên còn bài chưa xong. Onboarding: "Chưa biết gì" → Kana; "Đọc được Kana" → bài xếp lớp 10 câu, ≥ 80% thì cả khoá Kana `TESTED_OUT`. "Đã học N5" để R7 | Dùng lại test-out; chưa có khoá sau N5. |
| D33 | Điều hướng (2026-12-05) | Mobile: thanh dưới 4 mục Today · Path · Review · Me; desktop: sidebar cùng 4 mục; các trang khác vào từ "Me". App mở vào `/today`; bỏ số liệu giả trong layout | §6. |
| D34 | Câu can-do (2026-12-05) | Trường `canDo` tuỳ chọn của unit trong YAML (cột `unit.can_do TEXT[]`), hiện ở trang tiến độ khi unit xong; viết cho Kana u01–u06 và N5 u00–u03 | §4.9; nội dung vẫn là YAML được duyệt. |
| D35 | Hạ tầng prod (2026-12-05) | Giữ VPS 1 vCPU / 1 GB hiện tại, 3 container, Postgres tự host; thêm swap 2 GB, `mem_limit` từng container, tinh chỉnh Postgres cho 1 GB | Chi phí cố định nhỏ nhất. Oracle Always Free có rủi ro thu hồi máy "idle"; Hetzner Singapore đắt. Plan: `plan/2026-12-05-deploy-low-cost.md`. |
| D36 | Nội dung nháp trên prod (2026-12-05) | Beta kín: `APP_CONTENT_INCLUDE_DRAFTS=true` qua biến môi trường, đăng ký mở cho nhóm nhỏ, nhãn "Beta" trên UI; tắt trước khi mở công khai | Prod chỉ import mục `reviewed`, chưa mục nào được duyệt → không có bài học. |
| D37 | AI trên prod (2026-12-05) | Groq free tier làm provider mặc định, `app.ai.daily-quota` = 20; Claude giữ cho người dùng trả phí sau này | AI là chi phí biến đổi duy nhất; đổi provider không cần build lại. |
| D38 | Mạng, HTTPS và dịch vụ ngoài (2026-12-06) | Cloudflare proxy + Full (strict) + Cloudflare Origin Certificate trong Caddy (thay Let's Encrypt); Caddy tin dải IP Cloudflare, lấy IP thật từ `CF-Connecting-IP`; VPS chỉ nhận 80/443 từ Cloudflare. Brevo free (SMTP, 300/ngày), sao lưu ngoài máy lên object storage free bằng `rclone`, uptime check miễn phí trên `/api/v1/health` | Có người dùng thật thì cần ẩn IP, chống DDoS cơ bản và cache tĩnh cho VPS 1 GB; chứng chỉ origin 15 năm bỏ rủi ro gia hạn; tên miền đã ở Cloudflare. Không dùng Flexible (đoạn Cloudflare → VPS không mã hoá). |
| D39 | Hạ tầng prod chuyển sang AWS (2026-12-06) | **Thay D35**: Amazon Lightsail `micro_3_0` (1 GB, 2 vCPU, 40 GB, 2 TB, có IPv4) ở `ap-southeast-1`, 7 USD/tháng; máy `learnflow-prod`, static IP `18.139.50.192`; tường lửa Lightsail chỉ mở 80/443 cho dải IP Cloudflare, 22 cho SSH bằng khoá `learnflow-deploy`; Docker + Compose từ apt của Ubuntu 24.04, swap 2 GB. Không dùng gói chỉ IPv6 (rẻ hơn 2 USD) vì runner GitHub Actions và ghcr.io cần IPv4 | Chủ dự án chọn AWS (tài khoản IAM Identity Center `learnflow-prod`). Tạo mới hoàn toàn, không chuyển dữ liệu cũ. |
| D40 | Ra mắt công khai (2026-12-06) | **Thay D36**: không chạy beta kín; chủ dự án đã duyệt toàn bộ nội dung YAML (Kana, kanji N5, N5 unit 0–3) → `reviewed`, prod giữ `include-drafts=false`. Các từ JLPT nạp bằng V22/V23 ngoài YAML vẫn `DRAFT`, nên chưa hiện trong từ điển prod; giấy phép Waller chưa xác minh trực tiếp, chủ dự án chấp nhận rủi ro cho các từ đã `reviewed` | Mục tiêu là có người dùng ngay; nội dung đã được người duyệt. |
| D41 | Tên miền và email prod (2026-12-09) | Tên miền **`flowos.io.vn`** (gốc, bản ghi `A` Proxied → `18.139.50.192`), Origin Certificate cho `flowos.io.vn` + `*.flowos.io.vn`. **Thay phần email của D38**: gửi mail bằng **Resend** free (3.000/tháng, 100/ngày) qua SMTP `smtp.resend.com:587`, user `resend`, mật khẩu là API key chỉ có quyền gửi; domain đã xác minh ở vùng Tokyo; `MAIL_FROM=LearnFlow <no-reply@flowos.io.vn>`. Nhận mail vẫn qua Cloudflare Email Routing. Secret prod nằm trong `/opt/learnflow/.env` (quyền 600) trên máy, không dùng kho secret của AWS | Tên miền đã có sẵn ở Cloudflare; chủ dự án đã có tài khoản Resend nên khỏi thêm dịch vụ, hạn mức đủ cho email đặt lại mật khẩu. Lightsail instance không gắn được IAM role và role `PowerUserAccess` không tạo được access key, nên SSM/Secrets Manager chỉ dời secret sang chỗ khác. |
| D42 | Giao diện quay về bản 20/11 (2026-12-10) | **Thay D33**: khung app lấy lại bản 2026-11-20 (commit `5e56795`): header HUD có `CourseSwitcher` và streak, cột menu trái kèm thẻ Flowy, cột phải Daily Quests / Weekly Streak / tiến độ khoá; mobile dùng menu ngăn kéo thay thanh dưới. Menu: Today · Learning Path · Review · Từ vựng & Tra cứu · AI Tutor · Me & Progress · Curriculum & Sources. Onboarding lấy lại wizard 5 bước 20/11; bước 2 là điểm bắt đầu của D32 (Kana hoặc bài kiểm tra kana). Số liệu giả của bản cũ thay bằng dữ liệu thật (`/learning/today`, `/learning/progress`); Anh/Trung hiện "Sắp ra mắt" theo cờ `language.enabled` (D3); pill trạng thái API chỉ hiện ở bản dev | Chủ dự án thấy giao diện sau R4 kém hơn bản 20/11. Các trang R2–R4 giữ nguyên, chỉ đổi khung và onboarding. |
| D43 | Bỏ mọi phần ghi nguồn và giấy phép trên giao diện (2026-12-13) | Xoá trang `/sources` cùng mục "Curriculum & Sources" trên menu (sửa D42), dòng "Data sources & licences" ở trang Me, liên kết ở chân trang đăng nhập/đăng ký, ô "Nguồn dữ liệu" trong chi tiết từ của từ điển, dòng "Tatoeba · tác giả" dưới câu ví dụ trong bài học và dòng "Stroke data © AnimCJK" ở phần thứ tự nét. API cũng bỏ endpoint `GET /api/v1/curriculum/sources` và các trường `source`/`sourceAuthor` (2026-12-13); dữ liệu nguồn vẫn nằm trong DB và trong pipeline nội dung (`sources.yaml`) để bộ nạp kiểm tra | Chủ dự án quyết định không ghi nguồn. Rủi ro đã nêu: JMdict/KANJIDIC2 (CC BY-SA 4.0), Tatoeba (CC BY) và AnimCJK (Arphic Public License) yêu cầu ghi nguồn hoặc giữ thông báo giấy phép ở chỗ người dùng xem được; muốn tuân thủ thì khôi phục các dòng trên hoặc thêm một dòng ghi nguồn ở chân trang. |
| D44 | Hội thoại/bài đọc (2026-12-13) | Bảng `passage` + `passage_line` (mỗi dòng trỏ tới một `sentence`); passage nêu bài của nó (`passage.lesson_id` UNIQUE) để passage nháp không chặn bài đã duyệt; mỗi bài N5 unit 1–3 một passage 4–8 dòng, unit 0 (phát âm) không có | §4.3. Plan: `plan/phase-r5-four-skills.md`. |
| D45 | Furigana theo chữ Hán (2026-12-13) | Trường `furigana` dạng ngoặc `先生[せんせい]…` (cột `sentence.furigana`); bộ nạp kiểm khớp `text` và `reading`; không thêm thư viện tách từ | Thoả D28 mà không thêm dependency. |
| D46 | Chạm từ để tra (2026-12-13) | Tìm từ dài nhất trong `word` **phủ** chữ được chạm (chạm vào giữa 学生 vẫn ra 学生), so `written` trước `reading`; vị trí tính theo UTF-16 như trình duyệt (`curriculum/engine/WordMatcher`, `GET /api/v1/dictionary/lookup?lang=&text=&offset=`). Không khớp: trả đúng chữ được chạm, `word = null` | Không phải chú thích tay từng từ. |
| D47 | "Từ của tôi" (2026-12-13) | **Sửa D27**: `user_word` hoãn sang sau R7; R5 chỉ có chạm từ → thêm thẻ của `jp_word` vào ôn tập | Nội dung là dữ liệu đã duyệt (D4). |
| D48 | Bài tập 4 kỹ năng (2026-12-13) | Sau quiz: chép chính tả, shadowing, đọc passage + chọn nghĩa, ghép câu; sinh tất định từ nội dung bài, mỗi phần bỏ qua được Thứ tự phần: nghe → đọc → nói → viết (tiếp nhận trước, sản xuất sau). Bài không có passage (unit 0) đọc các câu của bài; bài không có câu (Kana) không có phần kỹ năng. Chép chính tả chấm theo âm (は/わ, へ/え, を/お coi như nhau). Ghép câu cắt theo cụm Hán tự/katakana kèm trợ từ ngay sau; câu dưới 3 mảnh không dùng để ghép. | Đạt tiêu chí R5 chỉ với dữ liệu đã duyệt. |
| D49 | Điểm kỹ năng (2026-12-13) | Bảng `skill_attempt` cho bài tập kỹ năng; điểm từ ôn tập suy ra từ `review_log.question_type`; biểu đồ = trung bình 30 ngày | Không lặp dữ liệu (giống D29). (biểu đồ: sửa bởi D54) |
| D50 | Chấm phát âm (2026-12-13) | Web Speech `ja-JP`, chuẩn hoá kana, điểm theo Levenshtein so với cả `text` và `reading`; không hỗ trợ → tự đánh giá; âm thanh không tải lên server **Ghi âm để nghe lại (`MediaRecorder`) hoãn** sang sau R5: nhận dạng + điểm đã đủ cho vòng nói; thêm sau nếu người học cần so giọng mình. | D5, chấm mềm. |
| D51 | Quyền riêng tư mic (2026-12-13) | Hộp thoại lần đầu bật mic nói rõ Chrome gửi âm thanh cho Google; LearnFlow không lưu âm thanh | §4.6. |
| D52 | Bước "kỹ năng yếu nhất" (2026-12-13) | `TodayPlanner` thêm bước 4 khi `dailyMinutes ≥ 10` và đã xong ≥ 1 bài của khoá có cấp (N5…, không tính Kana): 5 câu luyện kỹ năng điểm 14 ngày thấp nhất (`/practice/:skill`, module `practice`). Lượt luyện tập gửi `skill-attempts` **không** có `lessonKey`; đã luyện hôm nay thì bước hiện kỹ năng đã luyện, đánh dấu xong. Câu chọn: chưa luyện kỹ năng đó trước (theo thứ tự khoá), rồi điểm trung bình thấp nhất | Hoàn thành D31. (cách chọn kỹ năng: sửa bởi D54) |
| D53 | Lối vào luyện tập (2026-12-15) | Mục menu "Practice", `/practice` là trang luyện tập: nhập vai, 4 thẻ kỹ năng, "Câu cần luyện lại"; bước của Hôm nay chỉ còn là lối tắt |
| D54 | Điểm kỹ năng tách khỏi ôn tập (2026-12-15) | **Sửa D49/D52**: điểm 4 kỹ năng và kỹ năng yếu nhất chỉ từ `skill_attempt`; kỹ năng chưa luyện xếp trước; ôn tập hiện riêng thành chỉ số "Ghi nhớ" (tỉ lệ đúng 30 ngày) |
| D55 | Tuỳ chọn phiên luyện (2026-12-15) (nguồn `mistakes` sửa bởi D61) | `size` 5/10/20 (mặc định 10), `source` `mixed`/`unit`/`mistakes` (lượt gần nhất < 50 trong 30 ngày); `GET /practice` trả tóm tắt |
| D56 | Luyện tập cho người học Kana (2026-12-15) | Nghe/đọc/viết từ kana đã học; nói mở sau bài đầu tiên có câu; `skill_attempt.kana_id` |
| D57 | Nhập vai hội thoại (2026-12-15) | `/practice/roleplay`: chọn hội thoại của bài đã xong, chọn vai, mức "Có chữ"/"Thử thách"; vai kia đọc bằng TTS, lượt mình nói và được chấm D50; mỗi dòng ghi một lượt SPEAKING; được bỏ qua một dòng (điểm null) khi không nói được |
| D58 | Thời gian luyện tập (2026-12-15) | `activity_log` thêm `PRACTICE`; `POST /practice/sessions` ghi lượt + thời gian, nên luyện tập tính vào mục tiêu ngày và streak |
| D59 | Màn kết quả phiên (2026-12-15) | Điểm từng câu theo màu, "Luyện lại N câu yếu" (< 80) chạy ngay một vòng mới |
| D60 | Sổ lỗi (2026-12-15) | Bảng `mistake`, module `mistake`; lỗi `EXERCISE` ghi khi lượt `skill_attempt` < 50 (qua `SkillService.record`), một lỗi mở cho mỗi (người học, câu/kana, kỹ năng); sai khi ôn thẻ không ghi (SM-2 đã xử lý). Plan: `plan/phase-r6-grammar-mistakes.md` |
| D61 | Lịch của lỗi (2026-12-15) | Sai → hạn ngày mai, `fixes = 0`; ≥ 80 khi đến hạn → lần 1 hạn +3 ngày, lần 2 xong; chỉ lượt làm khi đến hạn mới tính. Sửa D55: `source=mistakes` lấy từ sổ lỗi |
| D62 | Lỗi trong phiên ôn (2026-12-15) | Review chạy vòng "Fix your mistakes" (≤ 10 lỗi đến hạn) sau thẻ, gửi qua `POST /practice/sessions`; bước REVIEW của Hôm nay tính cả lỗi đến hạn |
| D63 | Thẻ ngữ pháp (2026-12-15) | `CardTarget.GRAMMAR_POINT`, tạo khi hoàn thành bài + migration bù; hỏi `GRAMMAR_CLOZE` (câu che tự sinh từ phần cố định của cấu trúc) và `GRAMMAR_BUILD`. Làm nốt phần D24 để lại |
| D64 | Trang ngữ pháp (2026-12-15) | Menu "Grammar"; `/grammar` theo cấp và unit, trạng thái theo thẻ; `/grammar/:key` có ví dụ, bài dạy, lỗi liên quan, "Ask AI" |
| D65 | Ngữ cảnh AI (2026-12-15) | `AIContextBuilder` đọc qua Service: cấp, unit đang học, ≤ 40 từ đã học, ≤ 15 điểm ngữ pháp, ≤ 5 lỗi mở; tối đa ~2.000 ký tự |
| D66 | Ask AI về ngữ pháp (2026-12-15) | Ngăn kéo hỏi–đáp ở bài học, trang ngữ pháp, sổ lỗi; `POST /ai/grammar/explain` thêm `grammarKey`, `mistakeId` |
| D67 | Hội thoại AI theo unit (2026-12-15) | Tình huống `UNIT` cho unit đã học; lỗi trong tóm tắt thành `mistake` `AI_CONVERSATION`, `due_on` luôn null (CHECK ở DB): AI không xếp lịch ôn |
| D68 | Tiếng Anh trong lộ trình (2026-12-19) | Phase **R8** tiếng Anh, bắt đầu sau R6, làm song song với R7; tiếng Trung vẫn để sau | Khung D18 đã sẵn; phạm vi theo ngôn ngữ (D70) làm sớm thì R7 và tiếng Trung cùng hưởng. Plan: `plan/phase-r8-english.md`. |
| D69 | Khung cấp và phạm vi tiếng Anh (2026-12-19) | CEFR, seed A1–C2; R8 làm khoá `en.course.a1` (10 unit, ~500 từ, 25–30 điểm ngữ pháp); không có khoá khởi đầu kiểu Kana; mở "Beta" khi unit 1–3 `reviewed` | Người Việt đã đọc được chữ Latin; mở sớm để có phản hồi thật. |
| D70 | Ngôn ngữ đang học (2026-12-19) | `user_profile.study_language_id`, đổi qua `PATCH /account/profile`; mọi API học tập lọc theo ngôn ngữ này ở server; streak, phút học, ngày nghỉ bù dùng chung; giới hạn từ mới theo từng ngôn ngữ | Một nguồn sự thật ở server, không thêm `lang` vào hàng chục endpoint. |
| D71 | Từ tiếng Anh (2026-12-19) | Bảng `word`: `written` = từ, `reading` = IPA giọng Mỹ; `partOfSpeech` bắt buộc; YAML `forms` cho dạng bất quy tắc, dạng có quy tắc tính trong `EnglishRules` | Không thêm bảng (D18); IPA khớp giọng TTS `en-US`. |
| D72 | Nguồn dữ liệu tiếng Anh (2026-12-19) | Ứng viên CEFR-J/Octanove (xếp cấp), Wiktionary qua kaikki.org (IPA), Tatoeba Anh–Việt; xác minh giấy phép trước khi viết script; không dùng Oxford 3000/EVP | Giấy phép đóng; cùng quy trình với JLPT ở R1. |
| D73 | Kiểu hỏi từ tiếng Anh (2026-12-19) | `MEANING_TO_SPELLING`, `AUDIO_TO_SPELLING` mới; không hỏi cách đọc; gõ chính tả từ khoảng ôn ≥ 6 ngày; `QuestionPicker` nhận hồ sơ từ từ `LanguageRules` | Chính tả là kỹ năng thật cần ôn; dùng chung SM-2. |
| D74 | Bốn kỹ năng tiếng Anh (2026-12-19) | TTS/Web Speech `en-US` (cột `language.speech_locale`); shadowing chấm theo tỉ lệ từ khớp; tra từ tách theo khoảng trắng và dạng từ; viết = sắp câu + gõ câu ngắn | Phần riêng ngôn ngữ chỉ ở `LanguageRules` và `speech_locale`. |
| D75 | Câu che ngữ pháp tiếng Anh (2026-12-19) | `GrammarCloze` thêm ranh giới từ (`separatesWords()`); lớp từ và cặp loại trừ trong `EnglishRules`, `content-reviewer` chốt | Dùng lại D63 không viết thêm nội dung. |
| D76 | Frontend theo ngôn ngữ (2026-12-19) | Hook `useStudyLanguage()` thay mọi `'ja'` viết cứng; furigana/kana chỉ khi `ja`; bỏ `uiStore.selectedLanguageCode`; đổi ngôn ngữ xoá cache học tập | Một chỗ quyết định thay vì ~30 chỗ. |
| D77 | Onboarding tiếng Anh (2026-12-19) | Bước đầu chọn ngôn ngữ; tiếng Anh: "Mới bắt đầu" → unit 1, "Đã biết cơ bản" → xếp lớp 15 câu, ≥ 80% thì test-out unit 1–5 | Dùng lại test-out. |
| D78 | AI Tutor tiếng Anh (2026-12-19) | Cấp lấy từ khoá đang học của ngôn ngữ đang học; prompt theo ngôn ngữ (IPA, nghĩa Việt, lỗi người Việt hay mắc); `UNIT` cho unit tiếng Anh | Khung AI của R6 dùng lại được. |
| D79 | PWA Android (2026-12-23) | Manifest + icon + service worker nhỏ, không thêm dependency; chỉ cache vỏ ứng dụng và asset có hash, không cache `/api`; chỉ đăng ký ở production. Plan: `plan/phase-r7-n5-n4.md` | Cài được lên màn hình chính; học offline để sau |
| D80 | Nhắc học qua email (2026-12-23) | Tuỳ chọn tắt mặc định, giờ theo giờ địa phương người học, job mỗi giờ, tối đa một email/ngày cho người chưa học phút nào, không gửi lại khi lỗi | Streak là thói quen chung; không spam |
| D81 | Tiếng Trung phổ thông HSK 1 (2026-12-23) | Phase **R9**, HSK 2.0 cấp 1 (150 từ), chữ giản thể, Pinyin có dấu; khoá `zh.course.hsk1` 6 unit (unit 0 phát âm); seed HSK1–HSK6, chỉ làm HSK 1. Plan: `plan/phase-r9-chinese.md` | Cùng khung R8; danh sách đủ nhỏ để duyệt kỹ |
| D82 | Nguồn dữ liệu tiếng Trung (2026-12-23) | complete-hsk-vocabulary (MIT; nghĩa/Pinyin gốc từ CC-CEDICT, CC BY-SA 4.0), Tatoeba cmn–vie (CC BY 2.0 FR); nghĩa Việt/giải thích do AI nháp + người duyệt. Rủi ro: danh sách HSK là tài liệu của Hanban | Xác minh giấy phép trước khi nhập, như R1/R8 |
| D83–D88 | Tiếng Trung: dữ liệu, kiểu hỏi, bốn kỹ năng, cloze, frontend, AI (2026-12-23) | Xem bảng quyết định trong `plan/phase-r9-chinese.md` | |
| D89–D93 | Tiếng Anh trả phí (2026-12-24) | Mở tiếng Anh Beta (V60), mô hình freemium, ưu tiên A2, điều kiện bán gói: `plan/product-english-paid.md` | Chủ dự án giao toàn quyền các mục chờ duyệt |
| D94 | Duyệt tiếng Trung HSK 1, tiếng Nhật N5 unit 4–10 và N4 unit 1 (2026-12-28) | Chủ dự án không có người biết ngoại ngữ nên giao Claude duyệt: đọc từng mục, `content-reviewer` đọc độc lập lần hai, sửa lỗi. **Không phải người bản ngữ hay giáo viên duyệt.** Tiếng Trung chuyển `reviewed`, mở bằng V61, nhãn "Beta". Tiếng Nhật chuyển `reviewed` sau khi lấy lại 148 từ (N5 unit 0, 4–10, N4 unit 1) từ JMdict thay danh sách Waller chưa rõ giấy phép | Có người dùng thật sớm; người bản ngữ duyệt là điều kiện để bỏ nhãn Beta |
| D95 | Hạn mức mục mới (2026-12-28) | Thẻ sinh ra khi vượt bài kiểm tra xếp lớp và từ tự thêm từ từ điển **không** tính vào hạn mức mục mới trong ngày: cột `srs_card.counts_as_new` (V62) | Chạy thử cả 5 khoá qua API ở local (chế độ `include-drafts=false`, dời ngày trong DB) thấy người vừa vượt bài kiểm tra Kana bị chặn ngay bài N5 đầu tiên. Sau khi sửa: HSK 1, N5, N4 unit 1, A1, A2 học được từ bài đầu tới bài cuối, ôn hôm sau và sổ lỗi đúng. Chưa thay cho thử trên prod. |
| D96 | Hội thoại AI tự nhiên hơn (2026-12-28) | Trong hội thoại, từ và ngữ pháp đã học (D65) chỉ là thước đo độ khó, không phải danh sách bắt buộc; AI phải phản hồi điều người học vừa nói trước rồi mới hỏi tiếp; mỗi câu trả lời chú thích tối đa một từ mới. Tiếng Nhật dưới N3: từ chưa học viết bằng hiragana, không dùng kanji. Giải thích ngữ pháp giữ nguyên luật D65 | AI bám danh sách từ đã học và mẫu câu trong lời dặn nên lặp câu, không trả lời đúng điều người học nói |
| D97 | Khi nào trừ lượt AI (2026-12-28) | Chỉ trừ khi AI trả lời thành công và hợp lệ. Lượt đang chạy được giữ chỗ trong bộ nhớ để không gọi song song vượt quota; lỗi nhà cung cấp, câu trả lời rỗng/thiếu, máy chủ khởi động lại đều không trừ | Lỗi phía hệ thống không được tính cho người dùng. Giữ chỗ trong bộ nhớ chỉ đúng khi chạy một instance backend |
| D98–D99 | Gói Pro (2026-12-28, chưa triển khai) | Pro 59.000đ/tháng; hạn mức AI theo tuần: miễn phí 30, Pro 200 lượt: `plan/product-english-paid.md` | Reset theo ngày quá lỏng để có lý do mua; 59.000đ đủ bù chi phí AI tối đa |
| D100 | Bổ sung từ vựng A2 (2026-12-28) | Thêm 188 từ thành 20 bài mới, 2 bài cuối mỗi unit A2, không thêm ngữ pháp. A2 có 329 từ, 53 bài. Bài đã học giữ nguyên trạng thái xong; người đang học A2 được đưa về bài mới đầu tiên chưa học | A2 chỉ có 141 từ, quá ít để bán gói Pro (D98). Đặt vào từng unit để từ mới dùng lại đúng ngữ pháp của unit |
| D101 | Bỏ nhãn "Beta" (2026-12-28) | Bộ chọn khoá không còn hiện nhãn "Beta" cho tiếng Anh và tiếng Trung. **Thay** điều kiện "người bản ngữ duyệt rồi mới bỏ nhãn" ở D89 và D94; điều kiện bán gói Pro ở D93 giữ nguyên | Chủ dự án quyết định. Nội dung vẫn chưa có người bản ngữ hay giáo viên duyệt |
| D102 | Giao diện tiếng Việt, mở cho khách xem (2026-12-28) | UI copy chuyển từ tiếng Anh sang **tiếng Việt**, đảo quy ước cũ và PR #201. `/` là trang giới thiệu cho người chưa đăng nhập; `/try` cho học thử bài Kana đầu tiên không cần tài khoản, điểm được lưu vào bài thật khi đăng ký; bỏ hộp xác nhận khi đăng ký | Người học mục tiêu là người Việt mới bắt đầu; mở link là gặp form đăng nhập tiếng Anh thì họ rời đi trước khi thấy giá trị. Thay cách làm cũ: mọi trang đều đòi đăng nhập |
| D103 | Onboarding ngắn và điểm thấp (2026-12-28) | Onboarding còn 3 bước, bỏ lời hứa "tùy biến riêng". Bài dưới 60 điểm không chúc mừng mà gợi ý học lại; bài kế tiếp vẫn mở | Mục tiêu học chưa ảnh hưởng tới lộ trình nên không được hứa. Khoá bài sẽ làm người mới bỏ cuộc |
| D104 | Góp ý, xoá tài khoản, đo token (2026-12-28) | Góp ý lưu vào bảng `feedback`, đọc bằng SQL, chưa có trang quản trị. Xoá tài khoản cần mật khẩu, xoá ngay và không khôi phục được. `ai_token_usage` không lưu người dùng hay nội dung | Đủ dùng cho 20–100 người đầu; ít dữ liệu cá nhân nhất |
| D105 | Thông báo đẩy (2026-12-28) | Web Push viết trên thư viện mã hoá có sẵn của JDK, không thêm dependency. Hỏi quyền sau bài học đầu tiên. Nhắc bằng thông báo đẩy trước, email là dự phòng. Người nghỉ học được nhắc vào ngày 3, 7, 14, 30 rồi thôi | Hỏi quyền quá sớm dễ bị từ chối vĩnh viễn; Resend chỉ miễn phí 100 email/ngày |
| D106 | Xác minh email (2026-12-28) | Mời xác minh, không chặn việc học. Dùng chung luật mã 6 số với quên mật khẩu (`EmailCodes`), mỗi mục đích có mã riêng. Đặt lại mật khẩu bằng mã cũng tính là đã xác minh | Chặn sẽ làm mất người học mới và khoá người dùng cũ. Khi có gói trả phí thì yêu cầu xác minh trước khi mua |
| D107 | Dạy chữ Hán N5 (2026-12-28) | 12 bài chữ Hán riêng, 5–10 chữ mỗi bài, ở cuối unit 1–10; cộng 本 và 何 là đủ 103 chữ | Thêm chữ vào bài cũ thì người đã học xong bài đó không bao giờ thấy. 29 chữ chưa có từ đi kèm, chờ mở rộng từ N5 |
| D108 | Giọng đọc (2026-12-28) | Vẫn dùng giọng miễn phí của trình duyệt nhưng app tự chọn giọng: đúng giọng vùng đang dạy, ưu tiên giọng tự nhiên (Edge, Apple), rồi giọng Google, cuối cùng mới tới giọng cũ của máy. Tốc độ mặc định 0,85; chạm lần hai đọc chậm 0,6 (thay mức 1×/0,7× của D48). Không có giọng của ngôn ngữ đó thì báo, không đọc bằng giọng tiếng khác | Trước đây trình duyệt tự lấy giọng mặc định, thường là giọng cũ và nhanh. Giọng cần mạng gửi từ hoặc câu tới nhà sản xuất trình duyệt (đã ghi ở trang Quyền riêng tư). File âm thanh tạo sẵn vẫn chờ chọn nhà cung cấp |
| D109 | Mô hình bán (2026-12-28) | Chủ dự án chọn: khoá đầu của mỗi ngôn ngữ (A1, HSK 1, N5) miễn phí **một nửa**, mua gói thì mở tất cả. Bán theo **tháng**. Huỷ gói thì **không hoàn tiền**, dùng tiếp tới hết tháng đã trả. **Thay** phần "miễn phí toàn bộ A1" của D90 và điều kiện (4) "phương thức hoàn tiền" của D93. Phần miễn phí: toàn bộ Kana; A1 unit 1–5 (40/78 bài), N5 unit 0–5 (26/51 bài), HSK 1 unit 0–2 (14/30 bài); A2 và N4 thuộc gói. Ai đã học quá nửa một khoá trước ngày mở bán được học tiếp khoá đó miễn phí | Người học thử đủ lâu để thấy giá trị rồi mới gặp phần trả phí. Chưa xây phần khoá bài |
| D110 | Dữ liệu và giấy phép (2026-12-28) | Giữ D43: không hiện nguồn dữ liệu ở màn hình học. Thêm `ARPHICPL.TXT` cạnh hình nét chữ. Mỗi tháng GitHub Actions so các mục đang dạy với JMdict/KANJIDIC2 mới nhất và mở issue nếu có thay đổi; không tự sửa nội dung | Chủ dự án quyết định. **Rủi ro còn lại:** giấy phép JMdict/KANJIDIC2 (EDRDG) đòi ghi nguồn trên màn hình tra từ, Tatoeba đòi ghi tác giả; đoạn ngắn trong trang Điều khoản chưa đủ. Rủi ro tăng khi bắt đầu thu tiền |
| D111 | Danh sách từ N5 của LearnFlow (2026-12-28) | LearnFlow tự chọn từ theo chủ đề và độ thông dụng, tra từng từ trong JMdict, nghĩa tiếng Việt do AI viết và `content-reviewer` duyệt. **Không đối chiếu với danh sách nào trên mạng.** Trang Từ vựng ghi "Cấp độ do LearnFlow ước lượng". Từ mới chỉ có trong từ điển và phần chạm để tra, chưa có bài dạy. V68 xoá các từ `DRAFT` của V22, V23 (gồm cả N4) | Danh sách Waller chưa rõ giấy phép, JLPT không công bố danh sách chính thức. **Chưa có người biết tiếng Nhật duyệt** (như D94) |
| D112 | Bài dạy cho 627 từ N5 mới (2026-12-29) | 9 unit mới (11–19), 55 bài, mỗi bài 8–13 từ, có câu mẫu và một hội thoại hoặc bài đọc; thêm 25 điểm ngữ pháp N5 cần cho câu tự nhiên (N で V, から…まで, quá khứ của tính từ い, より, から chỉ lý do, が chỉ ý trái ngược, あげる／もらう／くれる, なります, できます…). **Đặt sau unit 10**, không chèn vào unit cũ. Chưa dạy thể て (để ở N4) | Chèn vào giữa thì bài đang mở của người đang học bị khoá lại (bài mở theo thứ tự). Đặt sau thì mọi ngữ pháp N5 đã có sẵn. Hệ quả: người đã học hết N5 thấy khoá còn 55 bài; phần miễn phí "một nửa N5" (D109, 26/51 bài) nay là 26/106 bài, **chủ dự án cần chốt lại**; bài xếp lớp N5 vẫn 15 câu nhưng lấy từ cả 820 từ. **Chưa có người biết tiếng Nhật duyệt** (như D94) |
| D113 | Bài kiểm tra bỏ qua chương (2026-12-29) | Đề lấy từ mọi bài của chương, có 4 phần: từ vựng và chữ Hán (một nửa phải tự gõ), ngữ pháp (mỗi mẫu có một câu điền khuyết, thêm câu ghép), nghe (nghĩa, chép lại), đọc (câu, hội thoại thiếu một câu). Chương Kana: đọc, nghe, viết. Khoảng 27 câu, mỗi lần làm là đề mới, không tra từ và không bỏ qua câu. Các phần từ 5 câu trở lên nặng điểm như nhau, phần ít câu hơn thì nhẹ hơn; vẫn cần 80%. Có thể tắt phần Nghe khi không nghe được | Trước đây chỉ có 10 câu chọn nghĩa của từ, nên biết từ là qua cả ngữ pháp, nghe, đọc. Điểm vẫn do trình duyệt tính (như D32). Bài kiểm tra đầu vào cả khoá (D32) chưa đổi |
| D114 | Chấm điểm, câu hỏi và nội dung theo báo cáo rà soát (2026-12-29) | **Chấm nói và nghe chép (sửa D50, D74):** thêm hoặc mất từ phủ định thì tối đa 40 điểm; tiếng Anh so từ theo đúng thứ tự; số ghi bằng chữ số được đọc thành chữ; tiếng Nhật chỉ cho は／へ／を gõ theo âm khi là trợ từ; Pinyin nhận cả thanh khi nói liền. Điểm nói là mức khớp từ, không phải điểm phát âm. **Câu hỏi:** đáp án sai không được cùng nghĩa hoặc cùng âm với đáp án đúng; bài có thêm câu ngữ pháp điền khuyết (chỉ che phần có phương án dễ nhầm, động từ quá khứ và V-ing chọn giữa các dạng của chính nó), câu hỏi về hội thoại hoặc bài đọc, câu nghe từ dễ nhầm (thanh điệu, zh/z, きょう／きよう, thirteen／thirty). Kết quả bài học báo điểm theo từng kỹ năng. **Xếp lớp (thay phần đề của D32, và số câu ở D112):** N5 20 câu, mỗi kỹ năng 4 câu, lấy từ 2 bài ngẫu nhiên của mỗi chương; Kana có đọc, nghe, viết. Đạt khi tổng từ 80% và không kỹ năng nào dưới 50%. **Nội dung:** thêm 12 bài (A1: số 13–99, tháng, ngày; đồ uống, some/any. Kana: hai bài đọc từ. N5: bốn bài ôn tập có bài đọc dài hơn. HSK 1: bốn thanh, âm dễ nhầm), viết lại các giải thích sai hoặc quá tuyệt đối. Bài phát âm dùng câu một từ (không dấu câu cuối): không tạo thẻ ôn, không vào trang Luyện tập, không bắt nói | Báo cáo chỉ ra chỗ khen câu sai nghĩa, câu hỏi có hai đáp án đúng, ngữ pháp dạy mà không kiểm tra, và người biết từ nhưng yếu nghe vẫn qua xếp lớp. Bài mới chèn vào chương đã học chỉ hiện là "có thể học", tiến độ cũ giữ nguyên. **Chưa có giáo viên hay người bản ngữ duyệt** (D93) |
| D115 | Nhiệm vụ cuối chương và câu hỏi đọc hiểu (2026-12-29) | **Nhiệm vụ cuối chương:** cả 53 chương có một tình huống mới chưa gặp trong bài, mở khi học xong mọi bài của chương. Người học nói hoặc viết trước, rồi mới mở câu mẫu và tự chấm 4 mục (đủ bước, đúng thông tin, dùng mẫu câu của chương, người nghe hiểu), mỗi mục 0–2; đạt từ 6/8 và không được sai thông tin. Chương chỉ có từ đơn (Kana, âm ngắt, thanh điệu) thì đánh dấu từng từ. **Đọc hiểu:** mỗi trong 194 bài đọc có một câu hỏi ý chính và một câu hỏi chi tiết viết riêng, thay câu "ai nói gì" tạo tự động ở D114. **Khác:** bài ôn không có từ mới thì mở bài đọc không furigana; A1 chương 5 tách hai bài nặng thành bốn; thêm câu ví dụ cho các từ chưa xuất hiện trong câu nào | Báo cáo rà soát yêu cầu mỗi chương phải có đầu ra kiểm tra được, và câu hỏi đọc phải hỏi cả bài chứ không hỏi từng câu. Kết quả tự chấm **chưa lưu** trên máy chủ và không tính vào tiến độ, vì người học tự chấm. Không tách các bài 13–15 từ khác: báo cáo coi 14 từ chỉ là ngưỡng để xem lại, và khuyên không chèn lại toàn bộ lộ trình. Số bài nay là A1 45, N5 95, HSK 1 18, Kana 42. Phần "miễn phí một nửa" (D109, D112) **chủ dự án cần chốt lại**: hết chương 5 của A1 là 24/45 bài, hết HSK 1 chương 2 là 10/18, N5 hết chương 5 là 21/95, hết chương 11 là 44/95, hết chương 12 là 49/95 (gần "một nửa" nhất, đề xuất). Nên ghi số bài, không ghi "nửa kiến thức N5". **Chưa có giáo viên hay người bản ngữ duyệt** (D93) |
| D116 | AI sửa câu (2026-12-29) | Câu mà người bản ngữ nói được trong một tình huống nào đó là câu đúng: AI giữ nguyên, không đoán thêm ngữ cảnh, không viết lại chỉ vì văn phong. Câu sai thì chỉ sửa đúng chỗ sai. Giải thích và tên lỗi luôn bằng tiếng Việt; câu sai thì trình bày thành danh sách, mỗi lỗi một dòng, chỗ sửa in đậm. Khác nhau về viết hoa, dấu cuối câu, khoảng trắng hay kiểu dấu nháy **không tính là lỗi**. | Prompt cũ chỉ bảo "sửa câu" nên AI đổi cả câu đúng ("I spend 8 hours working." thành "spent"), và không nói giải thích bằng tiếng nào |
| D117 | Giới hạn độ dài gửi cho AI (2026-12-29) | Sửa câu và hỏi ngữ pháp 500 ký tự, tạo ví dụ 50, mỗi tin trò chuyện 300, chung cho cả ba ngôn ngữ. Máy chủ trả 400 trước khi gọi AI nên không trừ lượt. Mỗi lượt trò chuyện chỉ gửi kèm **3.000 ký tự lịch sử gần nhất**; nhận xét cuối buổi vẫn gửi **toàn bộ** cuộc trò chuyện. Sửa câu gọi AI một lần (sửa và phân loại lỗi cùng lúc) thay vì hai | Trước đây máy chủ không chặn gì, và mỗi tin gửi lại cả cuộc trò chuyện. Groq giới hạn token và số lượt gọi chung cho cả tài khoản, nên một người dùng nhiều có thể làm hết lượt của mọi người. Nhận xét gửi toàn bộ là yêu cầu của chủ dự án: cuộc trò chuyện rất dài có thể vượt mức token mỗi phút và phần nhận xét sẽ báo lỗi |
| D118 | AI trò chuyện bớt giống phỏng vấn (2026-12-29) | Hai câu trả lời liền nhau đã kết thúc bằng câu hỏi thì câu sau không hỏi mà kể chuyện của mình; không hỏi ngược lại đúng điều vừa được hỏi. Phản ứng trước với điều bất ngờ. Giữ sở thích nhất quán. Người học viết rõ ràng cao hơn cấp đang học thì trả lời theo mức họ viết. Xin mẫu câu thì cho 2–3 câu mới kèm nghĩa tiếng Việt | Đọc một cuộc trò chuyện thật trên trang: cả 8 câu trả lời đều kết thúc bằng câu hỏi, bỏ qua một chi tiết lạ, và chỉ đưa lại hai mẫu câu đã dùng |
| D119 | Ranh giới miễn phí của N5 (2026-12-29) | Chủ dự án chốt: miễn phí **hết chương 12** (`ja.n5.u00`–`u12`, 49/95 bài); phần còn lại của N5 và cả N4 thuộc gói. **Thay** ranh giới "N5 unit 0–5" của D109 | N5 đã thêm bài sau D109; hết chương 12 gần một nửa khoá nhất. Chưa xây phần khoá bài |
| D120 | Khoá N4 đầy đủ (2026-12-29) | Giữ unit 1, thêm **18 unit (2–19), 78 bài, 627 từ, 116 điểm ngữ pháp, 181 Kanji**, mỗi bài có một hội thoại hoặc bài đọc; khoá đổi tên từ "Làm quen N4" thành "Sơ cấp N4". Thứ tự theo thể động từ: て → ない → từ điển → た → thể thường → bổ nghĩa danh từ → khả năng → cho nhận → điều kiện → ý chí → phỏng đoán → trạng thái, おく／しまう → so sánh → lý do, mục đích → bị động → mệnh lệnh, sai khiến → kính ngữ → ところ／ばかり, câu hỏi lồng. Từ do LearnFlow chọn theo chủ đề rồi tra JMdict (như D111). Kanji là 181 chữ **cấp 3 cũ trong KANJIDIC2** (JLPT không công bố danh sách mới), mỗi bài 2–3 chữ; 9 chữ chỉ có trong từ N5 đã học nên xếp vào bài ít chữ | Khoá N4 trước đây chỉ có 2 bài nên học hết N5 là hết đường, và gói trả phí (D109) gần như chưa có phần tiếng Nhật. `content-reviewer` rà cả 18 unit, 11 lỗi và các góp ý đã sửa. **Chưa có người biết tiếng Nhật duyệt** (như D94). Chưa có bài xếp lớp cho N4 |
| D121 | Chấm nói theo chỗ khác nhau (2026-12-30) | **Sửa D114.** Điểm vẫn là mức khớp từ, nhưng chỗ khác nhau được phân loại và hiện ra: khác phủ định tối đa 40 điểm, khác con số tối đa 60, khác trợ từ, thì hoặc dạng từ tối đa 75, nên không lỗi nào trong số này được khen "Rất tốt". Từ rút gọn tách theo đuôi ('d là would hoặc had, 's là is, has hoặc us). Chữ số máy ghi được đọc lại thành chữ tới 9.999 (tiếng Anh) và 99.999.999 (Nhật, Trung); tiếng Trung thử cả đọc số nguyên, 两 và đếm từng số. 他／她／它 đồng âm nên coi như nhau | Báo cáo rà soát: "wouldn't" được 86%, "thirteen" thay "thirty" được 80%, してもいい thay しなくてもいい được 86%. Một từ khác trong câu dài chỉ trừ vài điểm nhưng đổi cả ý. Không đo được thanh điệu hay giọng: trình duyệt chỉ trả chữ |
| D122 | Câu ngữ pháp viết sẵn và đoạn nghe trước khi đọc (2026-12-30) | **Bổ sung D63, D113, D114.** Mẫu ngữ pháp có thể kèm `clozes` viết sẵn, dùng chung cho bài học, ôn tập, bài kiểm tra; test CI buộc mọi mẫu có câu hỏi, trừ thanh điệu và thanh mẫu tiếng Trung (đánh giá bằng tai). Bài học hỏi mọi mẫu của bài. Passage có thêm loại `listening`: nghe và trả lời xong mới hiện chữ. Từ có Kanji được hỏi nghe khi trong bài có từ chỉ khác một nhịp. Kết quả kiểm tra nói rõ khi phần Nghe bị tắt. |
| D123 | Chương đánh giá cuối khoá (2026-12-30) | A1, A2, N5, N4, HSK 1 có thêm **một chương cuối, 4 bài**: hai đoạn nghe (thông báo, lời nhắn) và hai bài đọc (thông báo, lịch, hướng dẫn nhiều bước, thư), toàn câu chưa xuất hiện ở đâu khác, không có từ mới; kèm một nhiệm vụ nói hoặc viết. Bài loại này có `items` rỗng, điểm là trung bình các phần nghe, đọc, nói, viết (phần hay câu bỏ qua tính 0, trừ phần Nói; phần Nghe không tính khi trình duyệt không đọc được thành tiếng), và không tính vào giới hạn mục mới mỗi ngày. Bài đọc bắt đầu bằng phần Đọc; Pinyin, furigana và bản dịch ẩn lúc đầu, áp dụng cả cho bài chỉ để ôn (D115) | Trước đó hết khoá chỉ có bài kiểm tra bốc lại nội dung đã học, chưa đo được nghe và đọc nội dung lạ. Dùng lại kiểu bài sẵn có nên không cần bảng hay trang mới. Hệ quả: người đã học xong khoá thấy thêm một chương. Chương nằm ở phần thuộc gói (D109, D119) |
| D124 | Xếp lớp tiếng Anh (2026-12-30, thay phần tiếng Anh của D77) | Onboarding tiếng Anh có thêm "Đã học A1": 20 câu (từ, ngữ pháp, nghe, đọc, mỗi phần 5) lấy từ mọi chương A1; đạt từ 80% và không phần nào dưới 50% thì bỏ qua A1, học tiếp A2. Đề xếp lớp của mọi khoá không lấy bài của chương đánh giá cuối khoá (D123). Chưa đạt thì chỉ người học tới bài kiểm tra bỏ qua của từng chương. Lựa chọn "Đã học N5" luôn hiện. Đạt xếp lớp một khoá thì các khoá trước đó cũng được bỏ qua, không tạo thẻ ôn cho phần đó; trước đây người đạt N5 vẫn bị đưa về bài Kana đầu tiên. Tiếng Trung không có vì HSK 1 là khoá duy nhất | D77 định bỏ qua chương 1–5 khi A1 chưa đủ và chưa được làm trên giao diện; nay A1, A2 đã đủ nên dùng lại đúng cách của N5. Câu của chương cuối khoá phải là câu chưa gặp |
| D125 | Gói Pro và phần được giữ miễn phí (2026-12-31, bổ sung D99, D109, D119) | Chủ dự án chốt: **ai đang học A2 thì giữ A2 miễn phí**, tính là đã xong ít nhất một bài A2 trước thời điểm mở bán; các khoá khác vẫn theo luật "quá nửa" của D109. Mốc giữ quyền là số bài cố định trong cấu hình. Luật gói tắt cho tới khi đặt `BILLING_STARTS_AT`; mở gói bằng tay qua `scripts/grant-pro.sql`. Hết gói vẫn mở lại được bài đã xong. R10 không làm mô hình AI mạnh hơn và dùng thử 7 ngày (D90, D91). Chi tiết: `plan/phase-r10-subscription.md` | Đủ để bán cho 10 người đầu mà chưa cần cổng thanh toán. Số bài cố định để thêm bài về sau không làm ai mất quyền. Số bài thật ngày 2026-12-31 là A1 49, HSK 1 22, N5 99; con số ghi ở D109 đã cũ |
| D126 | Trang quản trị (2026-12-31) | `admin.flowos.io.vn` trong cùng repo và cùng container, nhưng là trang và origin riêng: phiên đăng nhập tách khỏi trang học, API quản trị trả 404 ở tên miền chính. Quyền quản trị là cột `app_user.admin`, **chỉ đặt bằng SQL**. Mở gói Pro ở trang này thay `scripts/grant-pro.sql`, có ghi số tiền để tính doanh thu. Khoá hoặc xoá có hiệu lực ngay (mỗi request đọc tài khoản một lần). Xoá tài khoản giữ lại khoản thu, không còn gắn với ai. Chi tiết: `plan/phase-r15-admin.md` | Chủ dự án cần xem số liệu và mở gói mà không vào máy chủ; lỗi ở trang học không được chạm tới quyền quản trị |
| D127 | Đề thi thử JLPT N5 (2026-12-31) | Một đề 67 câu do LearnFlow tự viết, theo dạng bài và thời gian (20, 40, 30 phút) JLPT công bố; số câu mỗi dạng là ước chừng. Đề là file YAML trong `resources/exam/`, kiểm khi khởi động, không vào database; bảng `exam_attempt` lưu đáp án và điểm. Điểm quy theo tỉ lệ câu đúng (120 + 60, đạt từ 80, tối thiểu 38 và 19) và luôn ghi là **ước lượng**. Đề thuộc phần Pro của khoá N5 khi mở bán. Phần nghe dùng giọng của trình duyệt. Chi tiết: `plan/phase-r16-n5-mock-exam.md` | Người học cần biết đã đủ sức thi chưa và yếu dạng nào; JLPT thật quy đổi điểm theo độ khó nên không thể tính đúng điểm thật |
| D128 | HSK 1 theo chuẩn mới (2026-12-31, thay phần "HSK 2.0 cấp 1" của D81) | Khoá HSK 1 theo đề cương HSK công bố 11/2025: **300 từ** (trước là 150). Thêm 156 từ, 27 điểm ngữ pháp trong 6 unit mới (7–12, 18 bài), đặt sau unit 5 và trước chương đánh giá cuối khoá; 7 từ của HSK 2.0 không còn trong danh sách mới vẫn giữ. **Phần miễn phí khi mở bán: unit 0–5** (18/40 bài), thay "unit 0–2" của D109; mốc giữ quyền đổi từ 12 lên **21 bài** (quá nửa khoá mới; giữ 12 thì chỉ học phần miễn phí cũng được cả khoá). Chi tiết: `plan/phase-r17-hsk1-300.md` | Kỳ thi HSK 2.0 cuối cùng là 07/11/2026, HSK 3.0 thi từ 13/12/2026, nên học khoá cũ chỉ đủ nửa số từ cần để thi |
| D129 | Đổi ngôn ngữ thì ở lại trang đang mở (2027-01-01, thay cách làm của #252) | Trang đang mở giữ nguyên nhưng bắt đầu lại từ đầu với ngôn ngữ mới. Trang chỉ có ở ngôn ngữ cũ thì mở trang gần nhất: khoá, bài học, kiểm tra, xếp lớp → khoá đang học của ngôn ngữ mới (không đọc được thì danh sách khoá); một hội thoại → danh sách đóng vai; một điểm ngữ pháp → Ngữ pháp; đề thi thử → Luyện tập. Luật nằm ở `frontend/src/lib/languageSwitch.ts` | Chủ dự án thấy đổi ngôn ngữ mà bị đưa về Lộ trình là bất tiện. Mở lại trang từ đầu để không còn thẻ, bộ lọc hay câu trả lời của ngôn ngữ cũ |

## 3. Nguồn nội dung tiếng Nhật

| Nguồn | Dùng cho | Giấy phép | Hệ quả |
|---|---|---|---|
| [JMdict](https://www.edrdg.org/edrdg/license.html) (EDRDG), bản JSON [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | Cách đọc, từ loại, nghĩa tiếng Anh (làm gốc để dịch sang tiếng Việt) | CC BY-SA 4.0, **cho phép thương mại** | Phải ghi nguồn. Dữ liệu từ vựng phái sinh phải giữ cùng giấy phép SA. Không dùng số liệu tần suất của Halpern (có điều khoản riêng). |
| KANJIDIC2 (EDRDG) | Kanji: âm On/Kun, nghĩa, số nét | CC BY-SA 4.0 | Như trên. |
| Danh sách JLPT của Jonathan Waller (tanos.co.uk), ví dụ bản chuyển sang JSON [JLPT_Vocabulary](https://github.com/Bluskyo/JLPT_Vocabulary) | Gắn cấp N5–N1 cho từ và kanji | Các bản sao bên thứ ba ghi CC BY; trang gốc nay [không còn hoạt động ổn định](https://git.pvv.ntnu.no/oysteikt/tanos-japanese-word-books) | **Phải xác minh giấy phép trước khi dùng.** JLPT không có danh sách chính thức từ 2010, đây chỉ là danh sách ước lượng. |
| [Tatoeba](https://tatoeba.org/en/downloads) | Câu ví dụ Nhật–Anh (phần lớn từ Tanaka Corpus) | CC BY 2.0 FR (một phần CC0). Audio có giấy phép riêng theo từng người thu | Ghi nguồn và link. Không dùng audio Tatoeba ở phase đầu. |
| AnimCJK (đã có trong repo) | Thứ tự nét Kana/Kanji | LGPL / Arphic (đã ghi nguồn ở `WordStrokeOrder.tsx`) | Giữ nguyên. |
| AI (Claude) | Nghĩa tiếng Việt, gom từ thành bài theo chủ đề, giải thích ngữ pháp bằng tiếng Việt, hội thoại và bài đọc ngắn theo cấp | — | Mọi nội dung AI sinh đều ở trạng thái `draft` cho tới khi được duyệt. |

### Nguồn nội dung tiếng Anh (R8, D72 — xác minh 2026-12-19)

| Nguồn | Dùng cho | Giấy phép | Hệ quả |
|---|---|---|---|
| [CEFR-J Vocabulary Profile 1.5](https://github.com/openlanguageprofiles/olp-en-cefrj) (Tono Laboratory, TUFS) | Gắn cấp A1–B2 cho từ | Theo README: dùng cho nghiên cứu và **thương mại**, miễn phí, với điều kiện trích dẫn đúng | Ghi nguồn: "The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies." Không có file LICENSE riêng, nên giữ bản README lúc tải. |
| CEFR-J Grammar Profile 20180315 (cùng repo) | Đối chiếu cấp của điểm ngữ pháp | Như trên | Chỉ dịch một phần từ bản tiếng Nhật; chỉ dùng để đối chiếu, giải thích ngữ pháp tự viết. |
| Wiktionary, qua bản trích [kaikki.org](https://kaikki.org/dictionary/rawdata.html) (wiktextract) | IPA giọng Mỹ, từ loại, dạng bất quy tắc | Nội dung Wiktionary: CC BY-SA 4.0 (và GFDL). Trang kaikki.org không nêu giấy phép riêng, chỉ xin trích dẫn và link | Coi như CC BY-SA 4.0: ghi nguồn, dữ liệu phái sinh giữ SA (như JMdict). Không dùng bộ audio của kaikki. |
| [Tatoeba](https://tatoeba.org/en/downloads) | Câu ví dụ Anh–Việt | CC BY 2.0 FR (một phần CC0) | Ghi nguồn và link từng câu (`sourceRef`, `sourceAuthor`). **Không** dùng audio (giấy phép theo từng file; trống = không được dùng ngoài Tatoeba). |
| Octanove Vocabulary Profile C1/C2 | — | CC BY-SA 4.0 | Không cần cho A1–A2; để dành khi làm C1. |

Không dùng: Oxford 3000/5000, English Vocabulary Profile (giấy phép đóng).

→ App cần một trang **"Nguồn dữ liệu & giấy phép"** công khai.

### 3.1. Quy trình nội dung (content pipeline)

```
nguồn mở (JMdict, KANJIDIC2, JLPT list, Tatoeba)
        │  scripts/content/import-*.ts   (chạy tay, ngoài app)
        ▼
scripts/content/raw/…  (JSON trung gian, không commit file nguồn lớn)
        │  scripts/content/enrich-ai.ts  (AI: nghĩa tiếng Việt, ví dụ, chia bài)
        ▼
backend/src/main/resources/content/ja/n5/unit-01.yaml …   status: draft (D11)
        │  người duyệt sửa → status: reviewed   (duyệt qua diff của PR)
        ▼
ContentImporter (backend, chạy khi khởi động) upsert theo content_key
        ▼
bảng nội dung global trong Postgres
```

- **Nguồn sự thật là file YAML trong repo.** Duyệt nội dung chính là review PR, khớp với quy trình git hiện có, không cần viết trang admin.
- `ContentImporter` idempotent: upsert theo `content_key` ổn định (vd `ja.word.taberu`), chỉ import mục `reviewed` (profile `local` có cờ để import cả `draft`).
- Nội dung **không** đi qua Flyway. Flyway chỉ quản lý schema.
- Script AI chạy theo lô, ghi lại model và prompt đã dùng để làm lại được.

### 3.2. Khối lượng ước tính

| Cấp | Từ vựng | Kanji | Điểm ngữ pháp |
|---|---|---|---|
| Kana | 46 Hiragana + 46 Katakana + biến âm, âm ghép | — | — |
| N5 | ~700–800 | ~100 | ~80 |
| N4 | +~600 | +~170 | +~90 |
| N3 | +~1.800 | +~370 | +~100 |

Số liệu chỉ để ước lượng công sức, sẽ chốt lại khi đã có danh sách nguồn.


### Nguồn nội dung tiếng Trung (R9, D82 — xác minh 2026-12-23)

| Nguồn | Dùng cho | Giấy phép | Hệ quả |
|---|---|---|---|
| [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (drkameleon) | Danh sách HSK 2.0/3.0 (cột `level`, `old-1` = HSK 2.0 cấp 1, 150 từ), Pinyin, từ loại | MIT (© 2026 Yanis Zafirópulos); nghĩa tiếng Anh và Pinyin gốc từ CC-CEDICT | Ghi tác giả ở trang nguồn; chỉ lấy danh sách và Pinyin, nghĩa tiếng Việt tự viết |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | Pinyin, nghĩa Anh (qua bản trên) | CC BY-SA 4.0 | Ghi nguồn trên từng mục (`source`) và ở trang nguồn; nội dung phái sinh giữ CC BY-SA |
| [Tatoeba](https://tatoeba.org/en/downloads) cặp `cmn`–`vie` | Câu ví dụ | CC BY 2.0 FR | Lưu id và tác giả của hai câu, như tiếng Anh |
| Danh sách HSK chính thức (Hanban/CLEC) | Xếp cấp | Tài liệu gốc không có giấy phép mở | Dùng như danh sách sự kiện (từ, cấp), không chép giải thích; xem rủi ro ở D82 |
| AI (Claude) | Nghĩa tiếng Việt, giải thích ngữ pháp, hội thoại, bài đọc | Do dự án sở hữu | Bắt buộc người duyệt trước khi `reviewed` |

## 4. Tính năng cốt lõi

### 4.1. Khởi đầu
- **Onboarding:** mục tiêu (thi JLPT / giao tiếp / du lịch), thời gian học mỗi ngày (5/10/15/20 phút), múi giờ lấy từ trình duyệt.
- **Xếp lớp nhanh:** "Tôi chưa biết gì" (vào Kana) / "Tôi đã đọc được Kana" (bài kiểm tra ngắn) / "Tôi đã học N5" (bài kiểm tra ngắn).

### 4.2. Nền tảng Kana
- Bảng Hiragana/Katakana, mỗi chữ có âm thanh và thứ tự nét.
- Bài học theo hàng (あ, か, さ…), luyện nhận diện (nhìn → chọn âm, nghe → chọn chữ), luyện viết theo nét.
- Kana cũng đi vào SRS như từ vựng.

### 4.3. Lộ trình bài học
- Khoá học (N5, N4, N3) → Unit theo chủ đề (Chào hỏi, Gia đình, Ăn uống…) → Bài học.
- **Mỗi bài** (~10 phút): 6–10 từ mới, 1 điểm ngữ pháp, 1 hội thoại ngắn hoặc đoạn đọc, bài tập đủ 4 kỹ năng.
- Mở khoá tuần tự, cho phép bỏ qua bằng bài kiểm tra.

### 4.4. Phiên "Hôm nay"
Thay cho Daily Plan nhập số phút. Engine xác định (giữ tinh thần `PlanningEngine`) dựng một hàng đợi theo thời lượng mục tiêu: ôn đến hạn (có giới hạn) → bước tiếp theo của lộ trình → 1 bài luyện kỹ năng yếu nhất. Một nút bắt đầu, có thể dừng giữa chừng và học tiếp.

### 4.5. Ôn tập (SRS)
- Thuật toán SM-2 viết lại trên `srs_card`/`review_log` (D12, D14); bản cũ lấy từ git history.
- **Một thẻ, nhiều kiểu hỏi:** engine chọn kiểu theo độ thuộc — nghe → chọn nghĩa; nhìn kanji → chọn cách đọc; nghĩa → gõ kana. Từ mới bắt đầu bằng kiểu dễ.
- Giới hạn từ mới mỗi ngày giữ nguyên, nhưng gắn với tiến độ lộ trình thay vì kho từ tự nhập.

### 4.6. Bốn kỹ năng

| Kỹ năng | Phase đầu |
|---|---|
| Nghe | TTS `ja-JP` cho mọi từ/câu (đã có `lib/speech.ts`), chỉnh tốc độ; nghe rồi chọn; chép chính tả kana |
| Nói | Shadowing: nghe → thu âm → so sánh. Nhận dạng giọng nói qua Web Speech API (`ja-JP`), so khớp với câu mẫu, chấm mềm. Trình duyệt không hỗ trợ (Firefox) → tự đánh giá |
| Đọc | Hội thoại và đoạn đọc theo cấp, `<ruby>` furigana bật/tắt, chạm vào từ để xem nghĩa và thêm vào ôn tập |
| Viết | Ghép câu, điền trợ từ, gõ kana; luyện viết kanji theo nét; viết câu tự do để AI sửa (đã có) |

> Lưu ý: nhận dạng giọng nói trên Chrome gửi âm thanh lên máy chủ Google. Cần nêu rõ trong trang quyền riêng tư.

### 4.7. Ngữ pháp
Mỗi điểm ngữ pháp có: cấu trúc, giải thích tiếng Việt, 3–5 ví dụ có furigana, bài tập. Có nút "Hỏi AI" khi chưa hiểu, AI nhận ngữ cảnh của bài đang học.

### 4.8. Sổ lỗi tự động
Câu trả lời sai ở bài tập và lỗi AI tìm thấy khi hội thoại tự ghi vào sổ lỗi, gắn với từ/điểm ngữ pháp, rồi quay lại trong phiên ôn. Người dùng không phải tự nhập.

### 4.9. Động lực và tiến độ
- Streak có 1 ngày nghỉ bù mỗi tuần, mục tiêu phút mỗi ngày.
- Màn hình tiến độ: % hoàn thành N5/N4/N3, số từ/kanji đã thuộc, biểu đồ 4 kỹ năng, các câu "can-do" của unit đã học xong.
- Nhắc học: email trước, Web Push khi có PWA.

### 4.10. Gia sư AI
Giữ `AIProvider` và 3 provider hiện có. AI được dùng để: giải thích, tạo thêm ví dụ, nhập vai theo chủ đề unit, sửa câu viết. AI **không** quyết định lộ trình hay lịch ôn (giữ luật ArchUnit hiện có). Mọi lượt gọi bị đếm vào `ai_usage`.

## 5. Thay đổi kiến trúc backend

### 5.1. Module

| Module | Trách nhiệm |
|---|---|
| `curriculum` | Bảng nội dung global, `ContentImporter`, API đọc lộ trình (đã có từ R1) |
| `learning` | Tiến độ: `lesson_progress`, mở khoá bài, phiên "Hôm nay" |
| `srs` | `srs_card`, `review_log`, thuật toán SM-2 (viết lại, D12) |
| `practice` | Sinh và chấm bài tập 4 kỹ năng, ghi `activity_log` |
| `account` (mở rộng `auth`) | Hồ sơ: timezone, mục tiêu, phút/ngày, quota AI |

Đang có: `common`, `auth`, `language`, `curriculum`, `ai`, `health`. Các module cũ đã bị gỡ (D12).

### 5.2–5.3. Schema
Xem `plan/2026-11-18-database-redesign.md` (D12–D15).

### 5.4. Sửa kèm theo (từ phân tích backend trước đó)
- Không giữ transaction DB mở khi chờ AI: tách phần gọi AI ra khỏi `@Transactional` (pool prod chỉ có 3 kết nối).
- Bỏ map `IllegalStateException` → 403; dùng exception riêng cho "đăng ký bị tắt".
- Bắt buộc `JWT_SECRET` ở prod (không còn giá trị mặc định).
- Rate limit đăng nhập đọc IP thật sau Caddy (`X-Forwarded-For` từ proxy tin cậy).
- Thêm ArchUnit cho luật ranh giới số 2 (Service không inject Repository của module khác).

## 6. Thay đổi frontend

- **Mobile-first**, điều hướng dưới cùng 4 mục: Hôm nay · Lộ trình · Ôn tập · Tôi. "Từ của tôi", Sổ lỗi, Gia sư AI nằm trong "Tôi" hoặc mở từ bài học.
- Màn học chạy toàn màn hình, một câu hỏi mỗi lần, phản hồi đúng/sai ngay.
- Component mới: `RubyText` (furigana), `KanaGrid`, `ShadowingRecorder`, `ListeningChoice`, `TypingAnswer` (kana IME), `LessonPlayer`.
- `lib/speechRecognition.ts` theo phong cách hàm thuần như `lib/speech.ts`.

## 7. Lộ trình triển khai

Mỗi phase: chạy được, qua cổng kiểm tra `mvnw verify` + `lint/build/test`, PR vào `dev`.

| Phase | Mục tiêu | Nội dung chính | Xong khi |
|---|---|---|---|
| **R0** Dọn nền | Sửa nợ kỹ thuật trước khi mở rộng | Các mục §5.4, `user_profile` + timezone, `language.enabled`, `ai_usage` | Ranh giới ngày theo giờ VN; AI vượt quota trả 429 |
| **R1** Pipeline nội dung | Có dữ liệu Kana + N5 đã duyệt trong DB | Schema `curriculum`, `ContentImporter`, script import JMdict/KANJIDIC2/JLPT list/Tatoeba, script AI làm giàu, trang "Nguồn & giấy phép" | Unit 1–3 N5 ở trạng thái `reviewed` và import được |
| **R2** Kana | Người mới học xong Kana | Module Kana: bảng chữ, bài theo hàng, nhận diện, viết theo nét, SRS cho Kana | Người dùng thử đọc được toàn bộ Hiragana |
| **R3** Lộ trình N5 | Học được bài theo lộ trình | `lesson_progress`, `LessonPlayer`, nối từ global → SRS, ôn nhiều kiểu hỏi | Học trọn Unit 1 N5 từ đầu tới cuối |
| **R4** Hôm nay + tiến độ | Một nút học mỗi ngày | Engine phiên "Hôm nay", streak + ngày nghỉ bù, màn tiến độ mới, onboarding + xếp lớp | Người mới đăng ký → onboarding → học → thấy streak |
| **R5** Nghe/Nói/Đọc | Đủ 4 kỹ năng | Shadowing + Web Speech, chép chính tả, `passage` với furigana và tra từ | Mỗi bài N5 có bài tập cho cả 4 kỹ năng |
| **R5b** Luyện tập | Luyện tập là nơi người học tự tìm đến | Trang luyện tập trong menu, tuỳ chọn phiên, luyện kana, nhập vai hội thoại, điểm kỹ năng tách khỏi ôn tập, phút luyện tính vào streak (`plan/phase-r5b-practice.md`) | Nhập vai trọn một hội thoại N5; người học Kana luyện được ngay |
| **R6** Ngữ pháp + sổ lỗi tự động + AI theo ngữ cảnh | Vòng học khép kín | Trang ngữ pháp, thẻ ôn ngữ pháp, sổ lỗi tự ghi từ bài tập và hội thoại AI, AI nhận ngữ cảnh bài (`plan/phase-r6-grammar-mistakes.md`) | Câu sai hôm nay xuất hiện lại trong phiên ôn sau |
| **R7** Hoàn thiện N5 → N4 | Đủ nội dung | Duyệt toàn bộ N5, bắt đầu N4, PWA cho Android, nhắc học qua email (`plan/phase-r7-n5-n4.md`) | Hoàn thành N5 |
| **R9** Tiếng Trung HSK 1 | Ngôn ngữ thứ ba trên cùng khung | `ChineseRules`, Pinyin, kiểu hỏi Pinyin, khoá HSK 1 6 unit (`plan/phase-r9-chinese.md`) | Học trọn unit 1 HSK 1 từ đầu tới cuối |
| **R8** Tiếng Anh A1 (song song R7) | Ngôn ngữ thứ hai trên cùng khung | Ngôn ngữ đang học ở server, `EnglishRules`, khoá CEFR A1, kiểu hỏi chính tả, frontend theo ngôn ngữ (`plan/phase-r8-english.md`) | Người mới chọn English học trọn unit 1 A1 |

Sau R7–R9 (cập nhật 2026-12-28; A2 và HSK 1 đã có nội dung):

| Mục | Quyết định còn thiếu của chủ dự án | Điều kiện trước khi bắt đầu |
|---|---|---|
| N3 | Có làm không; nguồn xếp cấp từ/kanji (JLPT không có danh sách chính thức); thuộc gói miễn phí hay Pro | N4 xong; chốt giấy phép danh sách Waller |
| HSK 2+ | Có làm không (theo chuẩn mới, D128) | Có phản hồi của người học HSK 1; HSK 1 được người biết tiếng Trung duyệt |
| Thanh toán | Đơn vị thu tiền, cổng thanh toán (D91); giá đã chốt ở D98 | Điều kiện bán gói ở D93 |
| Người duyệt | Ai là người bản ngữ/giáo viên duyệt tiếng Nhật, Trung, Anh (hiện là AI duyệt: D89, D94) | Không có; cần trước khi bán gói và bỏ nhãn Beta |

## 8. Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Khối lượng duyệt nội dung lớn (hàng nghìn mục) | Duyệt theo unit, ưu tiên N5; AI làm sẵn bản nháp; chỉ cần duyệt nghĩa tiếng Việt và ví dụ |
| Nghĩa tiếng Việt do AI dịch sai sắc thái | Bắt buộc duyệt người; lưu nghĩa tiếng Anh gốc để đối chiếu |
| Giấy phép danh sách JLPT chưa chắc chắn | Xác minh ở R1; nếu không rõ, tự gán cấp bằng AI + đối chiếu nhiều nguồn |
| Giọng TTS `ja-JP` khác nhau giữa các máy | Chấp nhận ở phase đầu; về sau tạo sẵn file audio (TTS trả phí, chạy một lần) |
| Web Speech recognition không có trên Firefox, chất lượng không đều | Luôn có phương án tự đánh giá |
| Refactor lớn làm hỏng tính năng đang chạy | Làm theo phase, mỗi phase một PR; giữ API cũ cho tới khi frontend chuyển xong |

## 9. Câu hỏi còn mở

1. Ai duyệt nội dung, và mỗi tuần duyệt được khoảng bao nhiêu? Con số này quyết định tốc độ của R1 và R7.
2. Dữ liệu tiếng Anh/Trung hiện có của người dùng: chỉ ẩn UI, hay chuyển hết thành "Từ của tôi"?
3. Có cần giữ đăng nhập email/mật khẩu, hay thêm đăng nhập Google khi công khai?
4. Script nội dung viết bằng TypeScript (Node đã có trong `mise`) — có đồng ý không thêm Python vào repo?
