# Thanh toán LearnFlow Pro qua SePay

**Trạng thái** — Kế hoạch triển khai R10–R14, chưa mở bán. Theo [D89–D93, D98–D99](product-english-paid.md)
và [D97](2026-11-17-japanese-learning-path-refactor.md). SePay là lựa chọn tích hợp cho D91.
Các tên kỹ thuật và chính sách mới bên dưới là đề xuất để chốt khi triển khai.

Người học trả trước bằng chuyển khoản VietQR. LearnFlow tự kích hoạt Pro sau khi xác nhận
tiền vào. Mỗi lần gia hạn cần người học chủ động chuyển khoản. Một gói theo tài khoản dùng
chung trên mọi thiết bị và ngôn ngữ. Đổi khóa học giữ nguyên ngày hết hạn và hạn mức AI.

## Phạm vi và thứ tự

| Phase | Kết quả nghiệm thu | Phụ thuộc |
|---|---|---|
| [R10 — Quyền Pro](phase-r10-subscription.md) | Backend phân quyền, tính kỳ hạn và quota tuần chính xác | Chạy thử với dữ liệu giả |
| [R11 — Thu tiền](phase-r11-sepay.md) | Một khoản tiền đúng tạo đúng một kỳ Pro, kể cả khi mất hoặc lặp webhook | R10 |
| [R12 — Trải nghiệm mua](phase-r12-checkout.md) | Người học mua trên điện thoại, đóng trang rồi mở lại, tra cứu đơn và hạn dùng | Hợp đồng R10–R11 |
| [R13 — Dùng thử và gia hạn](phase-r13-renewal.md) | Trial một lần, giữ giá nhóm đầu, email đúng kỳ | R10–R12 |
| [R14 — Vận hành và phát hành](phase-r14-billing-operations.md) | Đối soát, xử lý tiền dư, hoàn tiền, đo doanh thu và diễn tập sự cố | R10–R13 |

Mỗi phase dùng nhánh riêng từ dev theo AGENTS.md §1.7. Tách PR theo nhóm checklist.
Migration → entity → repository → service và unit test → controller và integration test →
types → API → hooks → UI → test giao diện. Chỉ tick mục đã merge và có bằng chứng phù hợp.
Giữ chức năng thu tiền tắt đến khi đạt cổng mở bán R14.

## Giá và quyền lợi

| Lựa chọn | Số tiền VND | Thời gian | Điều kiện |
|---|---:|---|---|
| Free | 0 | Không giới hạn | A1, Kana, N5, HSK 1, SRS, sổ lỗi, nhắc học, AI 30 lượt/tuần |
| Trial | 0 | 7 ngày | Đề xuất một lần cho tài khoản chưa từng dùng Pro, tự hết hạn |
| Pro tháng | 59.000 | 1 tháng | A2, AI 200 lượt/tuần với mô hình nâng cao, báo cáo nâng cao |
| Pro Early Bird | 49.000 | 1 tháng | Dự kiến 50 tài khoản đầu, giữ giá khi gia hạn liên tục |
| Pro năm | 469.000 | 12 tháng | Trả một lần, cùng quyền lợi Pro tháng |

Chỉ công bố quyền lợi đã nghiệm thu. Giữ quyền hiện có với N4 Beta đến khi có quyết định riêng.
Các cấp mới cần được đưa vào danh sách quyền rõ ràng. Phí SePay, hạn mức gói và số giao dịch
tính phí phải kiểm tra lại theo tài khoản thực tế trước khi lập dự toán. Theo dõi cả chi phí AI Free.

## Luồng chuẩn

~~~mermaid
sequenceDiagram
    participant U as Người học
    participant F as Frontend
    participant B as Backend
    participant S as SePay
    U->>F: Chọn kỳ hạn
    F->>B: Yêu cầu tạo đơn
    B-->>F: Mã đơn, giá đã chốt, QR, hạn thanh toán
    U->>U: Chuyển khoản trong ứng dụng ngân hàng
    S->>B: Webhook giao dịch có chữ ký
    B->>B: Xác thực, đối chiếu, ghi giao dịch và cấp kỳ Pro
    B-->>S: Xác nhận sau khi commit
    F->>B: Đọc trạng thái đơn và quyền hiện tại
    B-->>F: Đã thanh toán, ngày hết hạn mới
~~~

Nếu trình duyệt đóng, backend vẫn cấp quyền. Nếu webhook bị mất, job R11 tìm khoản tiền qua
API và đi qua cùng logic đối chiếu. Lịch sử đơn là nơi người học kiểm tra lại kết quả.

## Quyết định cần chủ dự án xác nhận

| Trước mốc | Cần chốt | Đề xuất |
|---|---|---|
| R10 | Quyền A2 của người cũ, mô hình AI, báo cáo | Giữ A2 cho người đã bắt đầu học trước mốc công bố, chỉ cấp quyền khóa đó |
| R11 | Đơn vị thu, ngân hàng hỗ trợ, tài khoản nhận | Một tài khoản VND riêng cho LearnFlow, tách Test và Live |
| R13 | Trial, số suất, đổi kỳ, gián đoạn gia hạn | Áp dụng quy tắc ở R13 sau khi phê duyệt |
| Trước mở bán | Thuế, hóa đơn, điều khoản, bảo mật, hoàn tiền, người xử lý và thời hạn hỗ trợ | Chốt với đơn vị thu và người phụ trách. Công khai trước khi tạo đơn thật |

## Tài liệu kỹ thuật SePay

- [Tạo ảnh VietQR](https://qr.sepay.vn/) và [bảng giá](https://sepay.vn/bang-gia.html).
- [Payload, Test mode và phản hồi webhook](https://developer.sepay.vn/vi/sepay-webhooks/tich-hop-webhook),
  [xác thực HMAC](https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc), [tùy chọn gửi lại](https://docs.sepay.vn/tich-hop-webhooks.html).
- [Đối soát](https://developer.sepay.vn/vi/sepay-webhooks/doi-soat-giao-dich) và
  [danh sách giao dịch API v2](https://developer.sepay.vn/vi/sepay-api/v2/giao-dich/danh-sach).
