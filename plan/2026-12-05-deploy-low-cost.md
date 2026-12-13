# Deploy LearnFlow với chi phí thấp nhất

> Bối cảnh: R0–R4 đã merge vào `dev`, nhưng `main` (bản đang chạy trên VPS) vẫn là LearnFlow cũ trước reset
> database (D12). Plan này đưa bản mới lên prod với chi phí cố định nhỏ nhất, theo D6 ("giữ 1 VPS, tối ưu chi
> phí; scale khi có người trả phí").
> Trạng thái: **đang thực hiện** (2026-12-06). **D39 thay D35**: máy chủ là AWS Lightsail `micro_3_0` ở Singapore
> (7 USD/tháng, IP `18.139.50.192`), đã tạo. **D40 thay D36**: ra mắt công khai, không beta kín, nội dung đã
> `reviewed`. **D41**: tên miền `flowos.io.vn`, email gửi bằng Resend thay Brevo. Phần còn lại (Cloudflare
> proxy, Origin Certificate, Groq, sao lưu) giữ nguyên. Các dòng Brevo bên dưới đã được D41 thay thế.

## 1. Chi phí mục tiêu

| Hạng mục | Lựa chọn | Chi phí/tháng |
|---|---|---|
| Máy chủ | **VPS đang có** (1 vCPU / 1 GB), chạy 3 container: Postgres, backend, Caddy (D35) | giá VPS hiện tại (không đổi) |
| Tên miền | Tên miền đang có; chưa có thì mua TLD rẻ, hoặc subdomain miễn phí (DuckDNS) cho giai đoạn beta | ~0–1 USD (chia theo năm) |
| DNS + proxy | Cloudflare (tên miền đã ở đây), bản ghi **Proxied** (đám mây cam): ẩn IP VPS, chống DDoS cơ bản, cache file tĩnh | 0 |
| HTTPS | Trình duyệt → Cloudflare: chứng chỉ Cloudflare. Cloudflare → VPS: chế độ **Full (strict)** với **Cloudflare Origin Certificate** (hạn 15 năm) cài trong Caddy | 0 |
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
| D38 | Mạng, HTTPS và dịch vụ ngoài | **Cloudflare proxy + Full (strict) + Cloudflare Origin Certificate trong Caddy** (thay Let's Encrypt). Caddy chỉ tin dải IP Cloudflare và lấy IP thật từ `CF-Connecting-IP`; VPS chỉ nhận 80/443 từ Cloudflare. Email: Brevo free (SMTP, 300/ngày). Sao lưu ngoài máy: object storage free (B2/R2) bằng `rclone`. Giám sát: uptime check miễn phí trên `/api/v1/health` | Có người dùng thật thì cần ẩn IP và chống DDoS cơ bản cho VPS 1 GB; cache tĩnh ở Cloudflare làm trang nhanh hơn và VPS đỡ tải; chứng chỉ origin 15 năm bỏ rủi ro gia hạn. Tên miền đã ở Cloudflare nên không thêm dịch vụ nào. Không dùng chế độ Flexible (đoạn Cloudflare → VPS không mã hoá). |

## 3. Việc phải làm trước khi deploy

### A. Sửa cấu hình (code, qua PR vào `dev`)
- [x] **Bảo mật**: `docker-compose.yml` đang publish `5432` của Postgres ra mọi interface ở **cả prod** — chỉ publish ở
      profile `dev` (hoặc bind `127.0.0.1`).
- [x] Giới hạn RAM: `mem_limit` cho backend (~450 MB, JVM `MaxRAMPercentage=60`), Postgres (~250 MB), Caddy (~64 MB).
- [x] Tinh chỉnh Postgres cho 1 GB: `shared_buffers=64MB`, `max_connections=20`, `work_mem=2MB` (qua `command:`).
- [x] Biến môi trường prod mới trong compose: `APP_CONTENT_INCLUDE_DRAFTS` (mặc định `false`), `APP_AI_DAILY_QUOTA`. _(`APP_AI_DAILY_QUOTA` có; `APP_CONTENT_INCLUDE_DRAFTS` không cần nữa: D40)_
- [x] Frontend: nhãn Beta khi backend báo đang chạy nội dung nháp (thêm cờ vào `GET /api/v1/health`). _(không cần nữa: D40 ra mắt công khai, không chạy beta)_
- [x] Caddy dùng chứng chỉ origin thay Let's Encrypt: `tls /certs/origin.pem /certs/origin.key`, thư mục `certs/` trên
      VPS mount read-only vào container frontend; bỏ khối `email {$ACME_EMAIL}`.
- [x] Caddy lấy IP thật (D38): `servers { trusted_proxies static <dải IP Cloudflare> }` +
      `client_ip_headers CF-Connecting-IP`, để `X-Forwarded-For` gửi vào backend là IP người dùng (giới hạn đăng nhập
      sai tính theo IP). Danh sách dải IP lấy từ `https://www.cloudflare.com/ips-v4` và `ips-v6`.
- [x] Caddy: `Cache-Control: public, max-age=31536000, immutable` cho `/assets/*` (file có hash) để Cloudflare cache;
      `Cache-Control: no-store` cho `/api/*`; `encode zstd gzip`.
- [x] `scripts/backup.sh`: sau `pg_dump`, đẩy bản sao lên object storage bằng `rclone` nếu có cấu hình; giữ 14 ngày ở
      cả hai nơi.
- [x] `.env.example` + `README.md`: liệt kê biến mới, hướng dẫn Brevo, Groq, rclone.

### B. Chuẩn bị VPS (làm tay một lần)
- [ ] Backup DB cũ: `scripts/backup.sh`, tải file về máy cá nhân.
- [x] Bật 2 GB swap (`fallocate` + `/etc/fstab`), `vm.swappiness=10`.
- [x] Tường lửa: SSH (22) chỉ dùng key; 80/443 **chỉ nhận từ dải IP Cloudflare**. Lưu ý Docker ghi luật iptables riêng _(chặn ở firewall Lightsail; gọi thẳng IP bị timeout, kiểm 2026-12-13)_
      cho cổng publish và **bỏ qua `ufw`**: chặn bằng chain `DOCKER-USER` (hoặc `ufw-docker`), rồi kiểm tra từ một máy
      ngoài rằng `curl https://<IP VPS>` không trả lời.
- [x] Đặt chứng chỉ origin vào `/opt/learnflow/certs/origin.pem` và `origin.key` (quyền 600, chủ root).
- [x] Docker log rotation (`/etc/docker/daemon.json`: `max-size=10m`, `max-file=3`) để log không đầy đĩa.
- [x] Cập nhật `/opt/learnflow/docker-compose.yml` và `.env` theo mục 4.

### C. Cloudflare (người làm, trên dashboard)
- [x] Bản ghi `A` (và `AAAA` nếu có) của tên miền trỏ về VPS, trạng thái **Proxied**.
- [x] SSL/TLS → Overview: **Full (strict)**. Edge Certificates: bật **Always Use HTTPS**, Minimum TLS 1.2.
- [x] SSL/TLS → Origin Server: tạo **Origin Certificate** (RSA hoặc ECDSA, hạn 15 năm) cho `<tên miền>` và
      `*.<tên miền>`; lưu cert + private key (key chỉ hiện một lần).
- [ ] Caching → Cache Rules: bỏ qua cache cho `/api/*`; `/assets/*` theo header của Caddy.
- [ ] Không bật Rocket Loader hay tự động sửa JS/HTML (có thể làm hỏng SPA).

### D. Tài khoản dịch vụ miễn phí (người làm)
- [x] Resend (D41, thay Brevo): xác minh domain gửi (DKIM/SPF trên Cloudflare), tạo API key quyền gửi.
- [x] Groq: tạo API key.
- [ ] Object storage free (B2 hoặc R2): tạo bucket + key cho `rclone`.
- [x] Uptime monitor: thêm check `https://<domain>/api/v1/health`, báo qua email. _(workflow `uptime.yml`: GitHub Actions 15 phút/lần, lỗi thì GitHub gửi email; kiểm cả backup mỗi ngày)_

## 4. `.env` trên VPS

```
GHCR_OWNER=llmh333
DOMAIN=flowos.io.vn                 # chứng chỉ: /opt/learnflow/certs (Origin Certificate, D38)
POSTGRES_DB=learnflow
POSTGRES_USER=learnflow
POSTGRES_PASSWORD=<mật khẩu mạnh, khác dev>
JWT_SECRET=<chuỗi ngẫu nhiên ≥ 32 byte>
REGISTRATION_ENABLED=true            # D40: ra mắt công khai; prod giữ include-drafts=false
AI_PROVIDER=groq                     # D37
GROQ_API_KEY=<key>
APP_AI_DAILY_QUOTA=20                # D37
SMTP_HOST=smtp.resend.com           # D41 (thay Brevo)
SMTP_PORT=587
SMTP_USERNAME=resend
SMTP_PASSWORD=<Resend API key, quyền gửi>
MAIL_FROM=LearnFlow <no-reply@flowos.io.vn>
```

## 5. Lần deploy đầu (runbook)

1. Merge các PR mục 3A vào `dev`; CI xanh.
2. Trên VPS: backup DB cũ (mục 3B) — **bước này không bỏ qua**.
3. Xoá schema cũ (D12, mất toàn bộ dữ liệu cũ):
   `docker exec learnflow-postgres psql -U learnflow -d learnflow -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"`
4. Làm mục 3C (Cloudflare) và đặt chứng chỉ origin trên VPS **trước** khi merge, để Caddy khởi động được với HTTPS.
5. Mở PR `dev` → `main`, merge. `deploy.yml` build image và chạy `docker compose --profile prod pull && up -d`.
6. Kiểm tra:
   - `docker compose logs backend` có "Imported content" và Flyway V1–V39; `https://<domain>/api/v1/health` trả UP.
   - Ổ khoá trên trình duyệt hợp lệ; `curl -I https://<domain>` có header `cf-ray` (đi qua Cloudflare).
   - Truy cập thẳng IP VPS từ máy ngoài bị chặn.
   - Log Caddy ghi IP thật của bạn (không phải IP Cloudflare); nhập sai mật khẩu nhiều lần chỉ khoá đúng IP đó.
   - Đăng ký → onboarding → Today → học 1 bài → streak 1; quên mật khẩu nhận được email; hội thoại AI stream chạy.
7. Đặt cron backup 03:00 hằng ngày; thử khôi phục một bản backup vào container tạm để chắc bản sao dùng được.

## 6. Khi nào tốn thêm tiền

| Dấu hiệu | Việc làm |
|---|---|
| RAM dùng > 85% kéo dài hoặc swap dùng nhiều, phản hồi chậm | Nâng VPS lên 2 GB (cùng nhà cung cấp) trước khi tách dịch vụ |
| Hết quota Groq free thường xuyên | Chuyển AI sang trả phí **chỉ** cho người dùng trả phí (thanh toán, sau R7); người dùng free giữ quota thấp |
| > 300 email/ngày | Gói Brevo trả phí thấp nhất, hoặc Resend free 3.000/tháng |

## 7. Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Hết RAM khi pull image + chạy JVM cùng lúc | Swap 2 GB, `mem_limit`, `docker image prune` sau mỗi deploy (đã có) |
| Mất dữ liệu do xoá schema cũ | Backup + tải về trước bước 3; dữ liệu cũ chỉ của chủ dự án |
| Nội dung nháp có lỗi trên prod | Chỉ beta kín (D36), nhãn Beta rõ ràng, duyệt Kana + N5 Unit 0–1 trước khi mở công khai |
| Groq đổi hạn mức free | Đổi provider bằng `.env` không cần build lại; quota per-user giữ tổng lượt gọi thấp |
| VPS hỏng | Bản sao lưu ngoài máy (D38); dựng lại theo runbook mục 5 trên VPS mới, đổi IP trong bản ghi Cloudflare |
| Docker bỏ qua `ufw`, VPS vẫn lộ qua IP | Chặn ở chain `DOCKER-USER`; kiểm tra từ máy ngoài (runbook bước 6) |
| Khoá đăng nhập nhầm người khi mọi request mang IP Cloudflare | Caddy `trusted_proxies` + `CF-Connecting-IP` (mục 3A); kiểm tra ở runbook bước 6 |
| Cloudflare free ngắt kết nối không có dữ liệu sau ~100 giây (ảnh hưởng hội thoại AI dạng stream) | Phản hồi AI hiện ngắn hơn nhiều; nếu cần, backend gửi comment SSE giữ kết nối mỗi 15–30 giây |

## 8. Checklist

### A. Cấu hình (PR)
- [x] Postgres không publish cổng ở prod
- [x] `mem_limit` + tinh chỉnh Postgres
- [x] Biến `APP_CONTENT_INCLUDE_DRAFTS`, `APP_AI_DAILY_QUOTA` trong compose; cờ "drafts" trong health + nhãn Beta _(quota có; cờ drafts và nhãn Beta không cần nữa: D40)_
- [x] Caddy: chứng chỉ origin, `trusted_proxies` Cloudflare + `CF-Connecting-IP`, cache header, zstd
- [x] `backup.sh` đẩy bản sao bằng `rclone`
- [x] `.env.example`, `README.md`

### B. VPS + dịch vụ (người làm)
- [ ] Backup DB cũ và tải về
- [x] Swap, log rotation; tường lửa chỉ nhận 80/443 từ Cloudflare (gồm `DOCKER-USER`)
- [ ] Cloudflare: Proxied, Full (strict), Origin Certificate đặt trên VPS, cache rule `/api/*`
- [ ] Brevo, Groq, object storage, uptime monitor
- [x] `.env` theo mục 4

### C. Deploy
- [ ] Xoá schema cũ, merge `dev` → `main`, kiểm tra theo mục 5
- [x] Cron backup + thử khôi phục _(cron 19:15 UTC; thử khôi phục vào DB tạm 2026-12-13: 27 bảng khớp số dòng)_
