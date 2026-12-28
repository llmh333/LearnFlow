# Phase R4 — Hôm nay + tiến độ

> Nguồn yêu cầu: `plan/2026-11-17-japanese-learning-path-refactor.md` §4.1, §4.4, §4.9, §6, §7 (R4), D7, D27.
> Mục tiêu: mỗi ngày người học chỉ cần bấm **một nút** — ôn những gì đến hạn rồi học bài tiếp theo — và thấy mình
> tiến bộ (streak, phút học, % khoá học, câu "bây giờ bạn có thể…").
> Xong khi: một người mới đăng ký → onboarding (mục tiêu, phút/ngày, điểm bắt đầu) → bấm "Bắt đầu" ở trang Hôm nay →
> ôn + học → thấy streak 1 ngày và phút học hôm nay.
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-05). Quyết định D29–D34 trong decision log.

## Hiện trạng (sau R3)

| Đã có | Chưa có |
|---|---|
| `user_profile`: timezone, mục tiêu, phút/ngày, số mục mới/ngày, `onboarded_at`; `AccountService.today()` | Lịch sử hoạt động (`activity_log`), streak, phút học mỗi ngày |
| `lesson_progress`, mở khoá tuần tự, thi bỏ qua theo **unit**; `review_log` có `local_date`, `response_ms` | Thi xếp lớp bỏ qua cả **khoá** (đã đọc được Kana → vào N5) |
| Trang khoá học, bài học, ôn tập; `/kana` | Trang "Hôm nay", trang tiến độ, điều hướng dưới cùng 4 mục |
| `OnboardingPage` 5 bước (ngôn ngữ, cấp, mục tiêu, phút) → chuyển tới `/ai-tutor` | Chọn điểm bắt đầu + bài xếp lớp; onboarding đưa vào trang Hôm nay |
| `AppLayout` có streak "7 Days", tiến độ 66%, tuần học viết cứng | Số liệu thật |
| Unit có `title`, `description` | Câu "can-do" của unit |

## Quyết định đã chốt (2026-12-05)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D29 | `activity_log` ghi gì | Một dòng cho mỗi **bài học hoàn thành** và mỗi **bài thi bỏ qua** (`activity_type` `LESSON`/`TEST_OUT`, `duration_seconds` do client đo, server chặn ≤ 3600). **Không** chép lượt ôn vào đây: ôn tập đã có `review_log` (`local_date`, `response_ms`). Phút học một ngày = tổng `duration_seconds` + tổng `response_ms` của ngày đó | Không lặp dữ liệu suy ra được (nguyên tắc 3 của thiết kế DB). Biểu đồ 4 kỹ năng để R5, khi có bài luyện từng kỹ năng. |
| D30 | Quy tắc streak và ngày nghỉ bù | Một ngày **có học** khi có ≥ 1 dòng `activity_log` hoặc ≥ 1 lượt ôn (theo ngày địa phương, D7). Streak đếm lùi từ hôm qua (hôm nay chưa học không làm đứt chuỗi); mỗi tuần ISO (thứ Hai–Chủ nhật) **tự dùng** tối đa 1 ngày nghỉ bù cho 1 ngày bỏ lỡ. Tính thuần trong `engine/StreakCalculator`. **Bỏ bảng `streak_freeze`** | Tự động nên không ai mất chuỗi vì quên bấm; tính lại từ log nên không có trạng thái lệch. Mục tiêu phút hiển thị riêng (vòng tiến độ), không là điều kiện giữ streak, để không ép người bận. |
| D31 | Phiên "Hôm nay" lưu ở đâu | **Không lưu** (`daily_session`, `daily_session_step` không tạo): engine thuần `TodayPlanner` dựng các bước từ trạng thái hiện tại — (1) ôn đến hạn, tối đa `dailyMinutes × 3` thẻ; (2) bài tiếp theo của khoá đang học (nếu chưa chạm giới hạn mục mới/ngày); (3) bài thứ hai khi `dailyMinutes ≥ 15` và không có thẻ đến hạn. Bước "kỹ năng yếu nhất" để R5 | "Dừng rồi học tiếp" tự đúng vì kế hoạch suy ra từ trạng thái; không có bảng nào phải đồng bộ. |
| D32 | Khoá đang học và xếp lớp | Khoá đang học = **khoá đầu tiên (theo `position`) còn bài chưa xong**; không thêm cột. Onboarding có 2 điểm bắt đầu: "Chưa biết gì" → Kana; "Đọc được Kana" → bài xếp lớp 10 câu Hiragana + Katakana cơ bản, đạt ≥ 80% thì cả khoá Kana `TESTED_OUT` (API test-out theo khoá) → N5. "Đã học N5" để R7 khi có N4 | Dùng lại cơ chế test-out R2; không có khoá nào sau N5 để xếp vào. |
| D33 | Điều hướng | Dưới 768px: thanh dưới cùng 4 mục **Today · Path · Review · Me** (`/today`, `/courses`, `/review`, `/me`); từ 768px: sidebar cùng 4 mục. Từ điển, Gia sư AI, Kana, Nguồn dữ liệu, hồ sơ, đăng xuất nằm trong "Me". App mở vào `/today`. Bỏ streak/tiến độ/tuần học viết cứng trong `AppLayout` | §6; số liệu giả gây hiểu nhầm. UI copy vẫn tiếng Anh (quy ước frontend hiện hành). |
| D34 | Câu "can-do" | Thêm trường tuỳ chọn `canDo` (danh sách câu tiếng Việt) cho unit trong YAML, cột `unit.can_do TEXT[]`; trang tiến độ hiện can-do của các unit đã xong (mọi bài `COMPLETED`/`TESTED_OUT`). Viết can-do cho 6 unit Kana + N5 unit 0–3, qua `content-reviewer` | §4.9 "bây giờ bạn có thể…"; nội dung vẫn là YAML được duyệt (D4). |

## Thiết kế

### Nội dung
- `canDo` cho unit: Kana u01–u06, N5 u00–u03 (2–3 câu mỗi unit, ví dụ "Đọc được mọi chữ Hiragana cơ bản").
- `.claude/rules/content.md`: thêm `canDo` vào bảng định dạng (cùng PR với `ContentBundle`).

### Backend
- **Migration** (số theo thứ tự merge; V38 thuộc branch nội dung): `V39__create_activity_log_table.sql` (`id`, `user_id`, `occurred_at`, `local_date`, `activity_type`
  CHECK `('LESSON','TEST_OUT')`, `lesson_id` FK nullable, `course_id` FK nullable, `duration_seconds` CHECK 0–3600;
  index `(user_id, local_date)`); `V38__add_can_do_unit.sql` (`can_do TEXT[] NOT NULL DEFAULT '{}'`).
- **curriculum**: import `canDo`; `CourseResponse.UnitResponse` thêm `canDo`.
- **learning**:
  - `ActivityLog` entity + repository; hoàn thành bài/test-out ghi một dòng (`durationSeconds` tuỳ chọn trong request).
  - `engine/StreakCalculator` (D30) + test đầy đủ: chuỗi liên tục, hôm nay chưa học, bỏ lỡ 1 ngày có/không còn ngày
    nghỉ bù trong tuần, 2 ngày liên tiếp, đổi tuần ISO, đổi múi giờ.
  - `engine/TodayPlanner` (D31) + test.
  - Test-out theo khoá: `GET/POST /api/v1/learning/courses/{courseKey}/test`, `/test-out` (đạt ≥ 80 → mọi bài chưa
    xong `TESTED_OUT`, thẻ bắt đầu ở review như R2).
  - `GET /api/v1/learning/today` → ngày, mục tiêu phút, phút hôm nay, streak, các bước (loại, tiêu đề, khoá/bài, số thẻ,
    đã xong hay chưa).
  - `GET /api/v1/learning/progress` → streak, 7 ngày gần nhất (phút, có học), % bài xong theo khoá, số kana/từ/chữ Hán
    theo mức thuộc, can-do của unit đã xong.
- **srs**: `SrsService` thêm đọc theo ngày cho learning: ngày có ôn trong khoảng, tổng `response_ms` theo ngày, số thẻ
  theo loại × mức thuộc (learning không đọc repository của srs — ArchUnit luật 2).

### Frontend
- `BottomNav` (mobile) + sidebar 4 mục; `MePage` (`/me`): tiến độ + lối vào từ điển, Kana, Gia sư AI, nguồn dữ liệu,
  hồ sơ, đổi mật khẩu, đăng xuất.
- `TodayPage` (`/today`): lời chào theo giờ, vòng phút hôm nay/mục tiêu, streak, danh sách bước có trạng thái, nút
  "Start"/"Continue" mở bước đầu chưa xong (ôn → `/review`, bài → `/lessons/:key`, quay lại Today khi xong).
- `ProgressPage` nằm trong `MePage`: 7 ngày, % khoá, số mục theo mức thuộc, can-do.
- `OnboardingPage` làm lại: mục tiêu → phút/ngày → điểm bắt đầu (Kana / đọc được Kana → `PlacementTestPage`) →
  `/today`. Bỏ bước chọn ngôn ngữ/cấp (chỉ có tiếng Nhật, D3).
- `LessonPage`, `UnitTestPage`, `PlacementTestPage` gửi `durationSeconds`.
- Dọn `AppLayout`: bỏ streak/tiến độ/tuần học giả; `CourseSwitcher` và `lib/courses.ts` (khoá Anh/Trung giả) bỏ khỏi
  layout.

## Branch

Từ `dev`, mỗi branch một PR, merge theo thứ tự:
1. `phase/r4-today-progress/content`: `canDo` + `content.md` + `ContentBundle` + V38.
2. `phase/r4-today-progress/backend`: V39, streak, today, progress, test-out theo khoá.
3. `phase/r4-today-progress/frontend`: điều hướng, Today, Me/Progress, onboarding, xếp lớp.

## Checklist

### A. Nội dung + can-do
- [x] `V38__add_can_do_unit.sql`; `Unit.canDo`; `ContentBundle`/`ContentImporter` đọc `canDo`; `content.md` cập nhật
- [x] `canDo` cho Kana u01–u06 và N5 u00–u03; `ContentBundleTest` xanh
- [x] `content-reviewer` cho các câu can-do

### B. Schema
- [x] `V39__create_activity_log_table.sql`

### C. Engine
- [x] `StreakCalculator` + test (mọi trường hợp ở mục Backend)
- [x] `TodayPlanner` + test (không thẻ đến hạn, nhiều thẻ quá giới hạn, chạm giới hạn mục mới, đã xong khoá, 15+ phút)

### D. Service + API
- [x] Hoàn thành bài/test-out ghi `activity_log` (`durationSeconds` tuỳ chọn, chặn 0–3600) + unit test
- [x] Test-out theo khoá (`GET .../test`, `POST .../test-out`) + unit test
- [x] `SrsService`: ngày có ôn, phút ôn theo ngày, đếm thẻ theo loại × mức thuộc + unit test
- [x] `GET /api/v1/learning/today`, `GET /api/v1/learning/progress` + unit test
- [x] Integration test: 401; người mới → today có bước bài Kana đầu; học 1 bài → streak 1, phút > 0; xếp lớp đạt →
      khoá đang học là N5; progress có can-do của unit đã xong; ranh giới ngày theo giờ VN

### E. Frontend
- [x] Types, `api/learning.ts` (today, progress, course test), hooks; mock tương ứng
- [x] `BottomNav` + sidebar 4 mục; `MePage`; route mặc định `/today`; dọn số liệu giả trong `AppLayout` _(sau đó khung app đổi theo D42)_
- [x] `TodayPage`, `ProgressPage`
- [x] `OnboardingPage` mới + `PlacementTestPage`
- [x] Gửi `durationSeconds` khi hoàn thành bài/thi
- [x] Test: Today hiện đúng bước và nút mở bước đầu chưa xong; onboarding chọn "đọc được Kana" dẫn tới bài xếp lớp;
      Me hiện streak/can-do; thanh dưới cùng có 4 mục

### F. Việc còn mở từ R1–R3
- [x] (Người làm) duyệt Kana + N5 Unit 0–1 sang `reviewed`; xác minh giấy phép Waller
- [x] Vendor SVG nét chữ Kana (tick sớm; thực tế xong 2026-12-28, 126 file còn thiếu)
- [x] Chạy thật với backend (cần Docker cho Postgres local)

### G. Cổng kiểm tra và đóng phase
- [x] `./mvnw verify` (CI) + `npm run format:check && npm run lint && npm run build && npm run test`
- [x] Chạy thật: người mới → onboarding → Today → học → streak 1 (local 2026-12-28, khoá tiếng Anh A1)
- [x] Cập nhật decision log nếu D29–D34 đổi trong lúc làm

## Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Phút học đo ở client không chính xác (bỏ tab mở) | Chặn 3600 giây mỗi hoạt động; phút chỉ để hiển thị, streak không phụ thuộc phút |
| Tính streak đọc nhiều log khi người dùng học lâu | Chỉ đọc 400 ngày gần nhất; tính trên tập ngày (DISTINCT `local_date`), có index `(user_id, local_date)` |
| Đổi múi giờ làm một ngày "bị lặp/mất" | Ngày lưu sẵn ở `local_date` lúc ghi; streak tính trên ngày đã lưu, không quy đổi lại |
| Bỏ menu cũ làm khó tìm trang | "Me" liệt kê đủ lối vào; route cũ giữ nguyên |
