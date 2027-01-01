# Phase R15 — Trang quản trị `admin.flowos.io.vn`

> Liên quan: D98, D125, D126 trong `plan/2026-11-17-japanese-learning-path-refactor.md`; `plan/phase-r10-subscription.md`.
> R11–R14 để dành cho thanh toán SePay (bản nháp ở nhánh `docs/sepay-billing`).
> Mục tiêu: chủ dự án xem số liệu, tìm người dùng, mở gói Pro, khoá hoặc xoá tài khoản mà không phải vào máy chủ.

## Phân tích

| Câu hỏi | Chọn | Lý do |
|---|---|---|
| Ứng dụng riêng hay chung | Chung repo, thêm trang `admin.html` với bundle riêng; Caddy phục vụ ở tên miền `admin.` | Không thêm container (máy chủ 1 GB), người học không tải code quản trị |
| Đăng nhập | Dùng tài khoản LearnFlow; cookie chỉ thuộc tên miền `admin.` nên phiên tách khỏi trang học | Dùng lại đăng nhập, giới hạn số lần thử đã có |
| Ai là quản trị | Cột `app_user.admin`, chỉ đặt bằng SQL | Chiếm được trang quản trị cũng không tự tạo thêm quản trị viên |
| Lớp chặn | Máy chủ trả 403 cho người không có quyền; tên miền chính trả 404 cho API quản trị; không nhận CORS | Lỗi ở trang học không chạm được quyền quản trị |
| Khoá tài khoản | `app_user.locked_at`; đăng xuất mọi thiết bị, chặn ngay ở request kế tiếp, ngừng nhắc học; dữ liệu giữ nguyên | Token sống 15 phút, nếu không kiểm mỗi request thì người bị khoá còn dùng được tới 15 phút |
| Xoá tài khoản | Xoá hẳn như khi người học tự xoá; phải gõ lại email để xác nhận | Không lấy lại được |
| Doanh thu | Thêm `subscription.amount_vnd`; khoản thu ở lại khi tài khoản bị xoá, không còn gắn với ai | Trước đây xoá tài khoản thì xoá luôn khoản thu, doanh thu sẽ tụt |
| Tài khoản quản trị | Không khoá, không xoá được từ trang này | Tránh tự khoá mình |

## Số liệu

- **Doanh thu**: tháng này, tháng trước, tổng, 12 tháng, 20 khoản gần nhất. Tính theo ngày mở gói, giờ Việt Nam.
- **Người dùng**: tổng, mới 7 và 30 ngày, đã xác minh email, bị khoá, đang có Pro, đăng ký mỗi ngày.
- **Hoạt động**: học hôm nay, 7 ngày, 30 ngày; người học mỗi ngày; lượt AI mỗi ngày; ngôn ngữ đang học; tỉ lệ quay lại đúng
  ngày 1, 7, 30 (cùng cách tính với `scripts/metrics.sql`).

## Checklist

Đã lên trang thật ngày 2026-12-31 (#254–#261).

- [x] V73 quyền quản trị và khoá ở `app_user`; V74 số tiền và giữ khoản thu ở `subscription`.
- [x] Khoá có hiệu lực ngay ở `JwtAuthenticationFilter`; đăng nhập báo tài khoản bị khoá.
- [x] `GET /admin/stats`, `GET /admin/users`, khoá, mở khoá, xoá, mở gói Pro.
- [x] Bốn trang Tổng quan, Người dùng, Doanh thu, Học tập, dùng được ở 375px.
- [x] Caddy: tên miền `admin.`, chặn đường quản trị ở tên miền chính; CI chạy thử Caddyfile.

## Việc làm tay để mở trang (một lần)

1. **Cloudflare → DNS:** thêm bản ghi `A`, tên `admin`, cùng IP với `flowos.io.vn`, bật **Proxied**.
2. **Chứng chỉ:** Origin Certificate trên máy chủ phải có `*.flowos.io.vn`. Kiểm:
   `openssl x509 -in /opt/learnflow/certs/origin.pem -noout -ext subjectAltName`. Thiếu thì tạo lại trên Cloudflare
   (SSL/TLS → Origin Server), thay hai file trong `certs/` rồi khởi động lại container `learnflow-frontend`.
3. **Đặt quyền quản trị** cho tài khoản của bạn, trên máy chủ:

   ```
   docker exec learnflow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "UPDATE app_user SET admin = TRUE WHERE email = '"'"'EMAIL_CỦA_BẠN'"'"'"'
   ```

   Phải in ra `UPDATE 1`. Gỡ quyền: như trên với `FALSE`.
4. Nên có: Cloudflare → Zero Trust → Access, chỉ cho email của bạn vào `admin.flowos.io.vn`. Thêm một lớp ngoài mật khẩu.

## Sửa khi mở nhầm gói

Trang này chưa có nút hoàn tác. Trên máy chủ, chỉ với kỳ **cuối cùng** của tài khoản:
`DELETE FROM subscription WHERE reference = '...';`

## Không làm trong R15

- Nút hoàn tác gói, trang chi tiết từng người, xuất Excel, đọc góp ý, phân quyền nhiều cấp, nhật ký thao tác trong app (thao
  tác được ghi vào log của backend kèm id người làm).
