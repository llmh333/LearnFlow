# Deploy LearnFlow với chi phí thấp nhất

> Bối cảnh: R0–R4 đã merge vào `dev`, nhưng `main` (bản đang chạy trên VPS) vẫn là LearnFlow cũ trước reset
> database (D12). Plan này đưa bản mới lên prod với chi phí cố định nhỏ nhất, theo D6 ("giữ 1 VPS, tối ưu chi
> phí; scale khi có người trả phí").
> Trạng thái: **đã chốt, sẵn sàng làm** (2026-12-05). Quyết định D35–D38 trong decision log.

## 1. Chi phí mục tiêu

| Hạng mục | Lựa chọn | Chi phí/tháng |
|---|---|---|
| Máy chủ | **VPS đang có** (1 vCPU / 1 GB), chạy 3 container: Postgres, backend, Caddy (D35) | giá VPS hiện tại (không đổi) |
| Tên miền | Tên miền đang có; chưa có thì mua TLD rẻ, hoặc subdomain miễn phí (DuckDNS) cho giai đoạn beta | ~0–1 USD (chia theo năm) |
| DNS | Cloudflare DNS, chế độ **DNS only** (không proxy, để Caddy tự lấy chứng chỉ Let's Encrypt) | 0 |
| HTTPS | Caddy + Let's Encrypt (đã có trong image frontend) | 0 |
| Build + registry | GitHub Actions + ghcr.io (repo **public** → không giới hạn phút, package public miễn phí) | 0 |
| Email (đặt lại mật khẩu) | Brevo free: 300 email/ngày, dùng SMTP (D38) | 0 |
| AI | Groq free tier làm provider mặc định, quota 20 lượt/người/ngày (D37) | 0 |
| Sao lưu | `pg_dump` hằng ngày trên VPS + bản sao ngoài máy lên object storage có hạn mức miễn phí (D38) | 0 |
| Giám sát | Dịch vụ uptime miễn phí gọi `GET /api/v1/health` mỗi 5 phút | 0 |
| **Tổng** | | **≈ giá VPS + tên miền** |

Không dùng: DB managed (D17 — độ trễ 300–400 ms từ VPS), CDN trả phí, dịch vụ email/AI trả phí, máy thứ hai.

### Vì sao giữ VPS hiện tại (D35)

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| VPS hiện tại | Đã chạy ổn, độ trễ tốt tới người dùng VN, không tốn công chuyển | 1 GB RAM sát giới hạn | **Chọn** |
| Oracle Cloud Always Free (Ampere A1) | Miễn phí, tới 2 OCPU / 12 GB | Oracle có thể **thu hồi máy "idle"** (CPU, mạng, RAM dưới 20% trong 7 ngày) — đúng kiểu tải của app nhỏ này; hạn mức đã bị giảm trong 2026; tạo được máy phụ thuộc còn chỗ trống | Không dùng cho prod; có thể làm máy staging |
| Hetzner | Rẻ ở EU/US (~5–6 EUR/tháng cho 2 vCPU / 4 GB) | Gói Singapore đắt hơn nhiều, băng thông vượt mức ở Singapore đắt; đặt ở EU thì độ trễ cao với VN; giá đã tăng 2 lần trong 2026 | Chỉ cân nhắc khi cần nâng RAM (mục 6) |

Giá ở bảng trên lấy từ các trang review tháng 12/2026 và còn chênh nhau; **kiểm lại trên trang giá chính thức
trước khi mua**.

## 2. Quyết định đã chốt (2026-12-05)

| # | Câu hỏi | Quyết định | Lý do |
|---|---|---|---|
| D35 | Hạ tầng prod | Giữ VPS 1 vCPU / 1 GB hiện tại, 3 container, Postgres tự host. Thêm 2 GB swap, giới hạn RAM từng container, tinh chỉnh Postgres cho 1 GB | Chi phí cố định nhỏ nhất, không chuyển dữ liệu; RAM đo được ~300 MB/960 MB khi chưa có Postgres (ghi chú D17 trong `docker-compose.yml`). |
| D36 | Nội dung chưa duyệt trên prod | Prod chạy **beta kín**: bật `APP_CONTENT_INCLUDE_DRAFTS=true` bằng biến môi trường, đăng ký mở cho nhóm nhỏ (D1), hiện nhãn "Beta — nội dung đang được duyệt". Tắt cờ này trước khi mở công khai, khi Kana + N5 Unit 0–1 đã `reviewed` | Prod hiện chỉ import mục `reviewed`, mà chưa mục nào được duyệt → app sẽ không có bài học. Beta kín cho người học thật dùng sớm mà không công khai nội dung chưa duyệt. |
| D37 | AI rẻ nhất | Provider mặc định trên prod: **Groq** (free tier, giới hạn theo từng model); `app.ai.daily-quota` = 20 lượt/người/ngày. Đổi provider chỉ bằng `.env` (đã hỗ trợ) | AI là chi phí biến đổi duy nhất; quota D8 chặn đội phí. Gemini free tier thấp hơn (ghi chú README); Claude giữ làm lựa chọn trả phí khi có thanh toán. |
| D38 | Dịch vụ ngoài miễn phí | Email: Brevo free (SMTP, 300/ngày). DNS: Cloudflare (DNS only). Sao lưu ngoài máy: một object storage có hạn mức free (B2/R2), đẩy bằng `rclone` sau `pg_dump`. Giám sát: uptime check miễn phí trên `/api/v1/health` | Mỗi dịch vụ đều có gói free đủ cho beta; không có cam kết tháng. Bản sao lưu chỉ nằm trên VPS thì mất cùng VPS. |

## 3. Việc phải làm trước khi deploy

### A. Sửa cấu hình (code, qua PR vào `dev`)
- [ ] **Bảo mật**: `docker-compose.yml` đang publish `5432` của Postgres ra mọi interface ở **cả prod** — chỉ publish ở
      profile `dev` (hoặc bind `127.0.0.1`).
- [ ] Giới hạn RAM: `mem_limit` cho backend (~450 MB, JVM `MaxRAMPercentage=60`), Postgres (~250 MB), Caddy (~64 MB).
- [ ] Tinh chỉnh Postgres cho 1 GB: `shared_buffers=64MB`, `max_connections=20`, `work_mem=2MB` (qua `command:`).
- [ ] Biến môi trường prod mới trong compose: `APP_CONTENT_INCLUDE_DRAFTS` (mặc định `false`), `APP_AI_DAILY_QUOTA`.
- [ ] Frontend: nhãn Beta khi backend báo đang chạy nội dung nháp (thêm cờ vào `GET /api/v1/health`).
- [ ] Caddy: `Cache-Control: public, max-age=31536000, immutable` cho `/assets/*` (file có hash) để giảm băng thông;
      `encode zstd gzip`.
- [ ] `scripts/backup.sh`: sau `pg_dump`, đẩy bản sao lên object storage bằng `rclone` nếu có cấu hình; giữ 14 ngày ở
      cả hai nơi.
- [ ] `.env.example` + `README.md`: liệt kê biến mới, hướng dẫn Brevo, Groq, rclone.

### B. Chuẩn bị VPS (làm tay một lần)
- [ ] Backup DB cũ: `scripts/backup.sh`, tải file về máy cá nhân.
- [ ] Bật 2 GB swap (`fallocate` + `/etc/fstab`), `vm.swappiness=10`.
- [ ] Tường lửa: chỉ mở 22, 80, 443 (`ufw`); SSH chỉ dùng key.
- [ ] Docker log rotation (`/etc/docker/daemon.json`: `max-size=10m`, `max-file=3`) để log không đầy đĩa.
- [ ] Cập nhật `/opt/learnflow/docker-compose.yml` và `.env` theo mục 4.

### C. Tài khoản dịch vụ miễn phí (người làm)
- [ ] Brevo: tạo tài khoản, xác minh domain gửi (SPF/DKIM trên Cloudflare), lấy SMTP key.
- [ ] Groq: tạo API key.
- [ ] Object storage free (B2 hoặc R2): tạo bucket + key cho `rclone`.
- [ ] Uptime monitor: thêm check `https://<domain>/api/v1/health`, báo qua email.

## 4. `.env` trên VPS

```
GHCR_OWNER=llmh333
DOMAIN=<tên miền>
ACME_EMAIL=<email nhận cảnh báo chứng chỉ>
POSTGRES_DB=learnflow
POSTGRES_USER=learnflow
POSTGRES_PASSWORD=<mật khẩu mạnh, khác dev>
JWT_SECRET=<chuỗi ngẫu nhiên ≥ 32 byte>
REGISTRATION_ENABLED=true            # beta kín (D36); tắt khi đủ người
APP_CONTENT_INCLUDE_DRAFTS=true      # D36; false trước khi mở công khai
AI_PROVIDER=groq                     # D37
GROQ_API_KEY=<key>
APP_AI_DAILY_QUOTA=20                # D37
SMTP_HOST=smtp-relay.brevo.com       # D38
SMTP_PORT=587
SMTP_USERNAME=<login Brevo>
SMTP_PASSWORD=<SMTP key>
MAIL_FROM=LearnFlow <no-reply@<tên miền>>
```

## 5. Lần deploy đầu (runbook)

1. Merge các PR mục 3A vào `dev`; CI xanh.
2. Trên VPS: backup DB cũ (mục 3B) — **bước này không bỏ qua**.
3. Xoá schema cũ (D12, mất toàn bộ dữ liệu cũ):
   `docker exec learnflow-postgres psql -U learnflow -d learnflow -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"`
4. Mở PR `dev` → `main`, merge. `deploy.yml` build image và chạy `docker compose --profile prod pull && up -d`.
5. Kiểm tra: `docker compose logs backend` có "Imported content" và Flyway V1–V39; `https://<domain>/api/v1/health`
   trả UP; đăng ký → onboarding → Today → học 1 bài → streak 1; quên mật khẩu nhận được email.
6. Đặt cron backup 03:00 hằng ngày; thử khôi phục một bản backup vào container tạm để chắc bản sao dùng được.

## 6. Khi nào tốn thêm tiền

| Dấu hiệu | Việc làm |
|---|---|
| RAM dùng > 85% kéo dài hoặc swap dùng nhiều, phản hồi chậm | Nâng VPS lên 2 GB (cùng nhà cung cấp) trước khi tách dịch vụ |
| Hết quota Groq free thường xuyên | Chuyển AI sang trả phí **chỉ** cho người dùng trả phí (thanh toán, sau R7); người dùng free giữ quota thấp |
| > 300 email/ngày | Gói Brevo trả phí thấp nhất, hoặc Resend free 3.000/tháng |
| Mở công khai, cần chịu tải tốt hơn | Bật proxy Cloudflare (cache tĩnh, chống DDoS cơ bản) — cần chuyển Caddy sang DNS-01 hoặc chứng chỉ Origin |

## 7. Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Hết RAM khi pull image + chạy JVM cùng lúc | Swap 2 GB, `mem_limit`, `docker image prune` sau mỗi deploy (đã có) |
| Mất dữ liệu do xoá schema cũ | Backup + tải về trước bước 3; dữ liệu cũ chỉ của chủ dự án |
| Nội dung nháp có lỗi trên prod | Chỉ beta kín (D36), nhãn Beta rõ ràng, duyệt Kana + N5 Unit 0–1 trước khi mở công khai |
| Groq đổi hạn mức free | Đổi provider bằng `.env` không cần build lại; quota per-user giữ tổng lượt gọi thấp |
| VPS hỏng | Bản sao lưu ngoài máy (D38); dựng lại theo runbook mục 5 trên VPS mới |

## 8. Checklist

### A. Cấu hình (PR)
- [ ] Postgres không publish cổng ở prod
- [ ] `mem_limit` + tinh chỉnh Postgres
- [ ] Biến `APP_CONTENT_INCLUDE_DRAFTS`, `APP_AI_DAILY_QUOTA` trong compose; cờ "drafts" trong health + nhãn Beta
- [ ] Cache header + zstd trong Caddyfile
- [ ] `backup.sh` đẩy bản sao bằng `rclone`
- [ ] `.env.example`, `README.md`

### B. VPS + dịch vụ (người làm)
- [ ] Backup DB cũ và tải về
- [ ] Swap, `ufw`, log rotation
- [ ] Brevo, Groq, object storage, uptime monitor
- [ ] `.env` theo mục 4

### C. Deploy
- [ ] Xoá schema cũ, merge `dev` → `main`, kiểm tra theo mục 5
- [ ] Cron backup + thử khôi phục
