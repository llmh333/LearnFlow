# Giấy phép dữ liệu học (kiểm tra ngày 2026-12-28)

> Kiểm tra trên trang gốc của từng nguồn. Đây không phải tư vấn pháp lý.

## Kết luận

Các nguồn đọc được trang giấy phép đều **cho phép dùng để kinh doanh**, nhưng kèm điều kiện mà app chưa làm đủ. Danh sách JLPT của Waller
**vẫn chưa xác minh được**, nên tiếp tục để `DRAFT` và không dùng trong khoá bán tiền.

## Việc phải làm trước khi thu tiền

| # | Việc | Vì sao | Ai làm |
|---|---|---|---|
| L1 | Ghi nguồn đầy đủ, có liên kết tới từng nguồn và giấy phép, ở trang giới thiệu dữ liệu, và một dòng ở chân trang từ điển | EDRDG đòi ghi nguồn trên từng màn hình tra từ (ví dụ chân trang); app điện thoại phải có một màn hình riêng. PR #205 mới có một đoạn trong trang Điều khoản, chưa có liên kết. **Trái với D43**, nên cần chủ dự án đồng ý | Chủ dự án quyết, Claude làm |
| L2 | Ghi tên tác giả câu Tatoeba | CC BY 2.0 FR yêu cầu nêu tác giả. Dữ liệu `sourceAuthor` đã có, giao diện không hiện vì D43 | Cùng L1 |
| L3 | Thêm bản sao Arphic Public License cạnh `LGPL.txt` trong `frontend/public/stroke-order/` | Hình nét chữ Hán của AnimCJK theo Arphic Public License, không phải LGPL. Thư mục hiện chỉ có `LGPL.txt` | Claude, khi chủ dự án cho tải tệp |
| L4 | Cập nhật JMdict, KANJIDIC2 định kỳ | EDRDG yêu cầu app có quy trình cập nhật thường xuyên, từ điển web ít nhất mỗi tháng. Hiện chỉ nhập một lần bằng tay | Claude viết script; chủ dự án chốt nhịp |
| L5 | Không dùng danh sách Waller cho nội dung thu tiền, hoặc hỏi thẳng tác giả | Trang gốc không truy cập được; kho trung gian chỉ cấp phép MIT cho mã nguồn, không nói gì về dữ liệu từ | Chủ dự án |
| L6 | Sửa câu "reviewed by a person" ở nguồn `ai` trong `sources.yaml` | Các lần duyệt gần đây do AI làm, nên câu này chưa đúng | Sau khi có người duyệt (việc 15) |

## Từng nguồn

| Nguồn | Giấy phép | Kinh doanh | Điều kiện chính |
|---|---|---|---|
| JMdict, KANJIDIC2 | CC BY-SA 4.0 | Được | Ghi nguồn như L1, cập nhật định kỳ như L4. Dữ liệu phái sinh giữ cùng giấy phép. Mã SKIP có điều kiện riêng, LearnFlow không dùng |
| Tatoeba | CC BY 2.0 FR, có câu theo giấy phép khác | Được, với câu CC BY | Ghi tác giả từng câu. Audio có điều kiện riêng, LearnFlow không dùng |
| AnimCJK (hình chữ Hán) | Arphic Public License | Trang không nêu hạn chế; chưa đọc toàn văn | Giữ thông báo bản quyền trong tệp (đang có) và kèm bản giấy phép (L3) |
| AnimCJK (Kana) | LGPL v3 trở lên | Được | Giữ `LGPL.txt` (đang có) |
| Danh sách JLPT của Waller | **Chưa xác minh** | Chưa rõ | Xem L5 |
| Wiktionary, CEFR-J, danh sách HSK | Theo ghi chép cũ trong `sources.yaml` | Theo ghi chép cũ: được | **Chưa kiểm tra lại** trong lần này |

**CC BY-SA không bắt mở mã nguồn của app.** Điều kiện "chia sẻ tương tự" áp lên phần dữ liệu phái sinh: các tệp từ và
chữ Hán lấy từ JMdict, KANJIDIC2. Người khác có quyền dùng lại phần dữ liệu đó, nên giá trị bán được phải nằm ở lộ trình,
luyện tập và AI, không nằm ở bảng từ.

## Nguồn đã đọc

- <https://www.edrdg.org/edrdg/licence.html>
- <https://tatoeba.org/en/terms_of_use>
- <https://github.com/parsimonhi/animCJK/blob/master/licenses/COPYING.txt>
- <https://github.com/jamsinclair/open-anki-jlpt-decks/blob/main/LICENSE>
- <https://creativecommons.org/licenses/by-sa/4.0/>
- Không mở được: `tanos.co.uk/jlpt/sharing`
