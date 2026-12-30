# Đánh giá sản phẩm LearnFlow và lộ trình tới kinh doanh (2026-12-28)

> Góc nhìn PM/BA và người dùng cuối, không đánh giá code. Đây là **đề xuất**, chưa phải quyết định:
> mục nào được chọn thì ghi vào decision log ở `plan/2026-11-17-japanese-learning-path-refactor.md`.
>
> Ký hiệu nguồn: **[Thấy]** đã kiểm tra trong app hoặc dữ liệu · **[Nguồn]** số liệu bên ngoài, có link ở
> cuối · **[Ước tính]** suy luận của người viết, cần kiểm chứng.

> **Cập nhật 2026-12-28:** phần lớn việc bậc 1 đã có PR. Theo dõi ở `plan/pre-payment-checklist.md`. Bài đánh giá dưới
> đây giữ nguyên hiện trạng lúc xem, trừ phần nói đã sửa lại cho đúng.

## 1. Kết luận

LearnFlow có phần học tốt hơn mức thường thấy ở một MVP, nhưng **chưa sẵn sàng đón người lạ và chưa sẵn
sàng bán**. Rủi ro lớn nhất không phải thiếu tính năng mà là chưa có người dùng để biết điều gì đúng.

Ba điều quan trọng nhất:

1. **Ngừng mở rộng tính năng và ngôn ngữ.** Sửa đường vào (trang giới thiệu, tiếng Việt, học thử) rồi đưa
   20 người thật vào dùng.
2. **Chọn một nhóm để quảng bá.** Đề xuất: người Việt học tiếng Nhật từ số 0 tới N5. Tiếng Anh và tiếng
   Trung vẫn mở nhưng không quảng bá.
3. **Khoá N5 chưa dạy đủ để gọi là N5.** 193 từ và chỉ 2 chữ Hán trong bài học. Phải bù trước khi thu tiền.

| Khía cạnh | Điểm | Lý do chính |
|---|---|---|
| Phương pháp học | 7/10 | Có lộ trình, ôn ngắt quãng, sổ lỗi, 4 kỹ năng |
| Nội dung | 4/10 | Mỏng, chưa có người bản ngữ hay giáo viên duyệt |
| Trải nghiệm lần đầu | 4/10 | Gặp ngay form đăng nhập tiếng Anh, 5 bước hỏi trước bài đầu |
| Trải nghiệm hằng ngày | 7/10 | Trang Today một nút, rất rõ |
| Giữ chân | 4/10 | Có chuỗi ngày, gần như không có gì kéo người học quay lại |
| Sẵn sàng kinh doanh | 2/10 | Chưa có thanh toán, điều khoản, đo lường, kênh hỗ trợ |

Điểm là đánh giá chủ quan của người viết.

## 2. Hệ thống đã làm được gì

- **Vòng học hoàn chỉnh:** đăng ký → chọn trình độ → bài học → luyện → ôn → ngày mai có kế hoạch mới.
- **Trang Today chỉ có một việc cần làm.** Người học không phải tự nghĩ hôm nay học gì.
- **Ôn ngắt quãng và sổ lỗi**, là phần có ích thật cho trí nhớ.
- **Tiếng Nhật có chiều sâu:** đủ bảng Kana, nét viết, furigana, kiểm tra để bỏ qua phần đã biết.
- **AI bám theo bài đã học**, không chỉ là khung chat chung chung.
- **Chi phí nền rất thấp:** một máy chủ 7 USD/tháng, phần còn lại dùng gói miễn phí.

Nội dung hiện có **[Thấy]**:

| Khoá | Bài học | Từ | Ngữ pháp |
|---|---|---|---|
| Tiếng Nhật: Kana | 40 | – | – |
| Tiếng Nhật: N5 | 45 | 193 | 33 |
| Tiếng Nhật: N4 (cập nhật 2026-12-29, D120) | 80 | 633 | 119 |
| Tiếng Anh: A1 | 78 | 365 | 37 |
| Tiếng Anh: A2 | 106 | 329 | 30 |
| Tiếng Trung: HSK 1 | 30 | 150 | 16 |

## 3. Hệ thống chưa làm được gì

### 3.1. Trải nghiệm

| Vấn đề | Bằng chứng | Hệ quả |
|---|---|---|
| Không có trang giới thiệu | **[Thấy]** `flowos.io.vn` chuyển thẳng tới form đăng nhập | Người lạ không biết đây là gì, có lý do gì để đăng ký |
| Không học thử được | **[Thấy]** mọi trang học đều cần tài khoản | Mất người ở bước đầu tiên |
| Lẫn hai ngôn ngữ | **[Thấy]** đăng nhập tiếng Anh → onboarding tiếng Việt → Today tiếng Anh | Người mới học thấy khó và thiếu chỉn chu |
| Hứa điều không làm | **[Thấy]** onboarding nói "ưu tiên bài theo mục tiêu", "tùy biến riêng", nhưng mục tiêu chỉ được lưu lại, không ảnh hưởng gì tới lộ trình | Mất niềm tin |
| Chỉ có email và mật khẩu | **[Thấy]** không có đăng nhập Google, không xác minh email | Ma sát cao; gõ sai email là mất tài khoản |
| Không có chỗ góp ý | **[Thấy]** | Người dùng bỏ đi mà bạn không biết vì sao |
| Chia sẻ link không có ảnh xem trước | **[Thấy]** thiếu thẻ Open Graph | Link trên Facebook, Zalo trông như link rác |

### 3.2. Hiệu quả học

- **Thiếu từ.** N5 thường được ước lượng khoảng 800 từ và 100 chữ Hán (con số tham khảo phổ biến, JLPT
  không công bố danh sách chính thức). Khoá hiện dạy 193 từ.
- **Gần như không dạy chữ Hán.** Từ điển có 103 chữ N5 nhưng bài học chỉ dạy 2 chữ: 本 và 何 **[Thấy]**.
- **Đạt 20% vẫn "Lesson done! 🎉"** và mở bài kế tiếp **[Thấy]**. Người học tưởng mình đã biết.
- **Phần nói chỉ cho điểm cả câu.** Nơi trình duyệt nhận được giọng nói (như Chrome), app so câu nghe được với câu mẫu
  và cho điểm %; nơi khác người học tự chấm. Cả hai cách đều không chỉ ra phát âm sai ở đâu.
- **Âm thanh dùng giọng của trình duyệt**, nên chất lượng khác nhau theo máy, có máy không có giọng Nhật.
- **Chưa ai có chuyên môn duyệt nội dung.** Một câu sai bị đăng lên nhóm học tiếng Nhật đủ làm hỏng uy tín.
- **Không có bằng chứng tiến bộ.** Không có bài thi thử, không có "bạn đang ở khoảng bao nhiêu % N5".

### 3.3. Giữ chân

- Nhắc học **chỉ có email, mặc định tắt**, nằm sâu trong hộp thoại hồ sơ. Hầu như không ai bật.
- Không có thông báo đẩy, dù app đã cài được lên điện thoại.
- Không có cột mốc để khoe hay chia sẻ, không có lý do rủ bạn bè.
- Không có cách kéo lại người đã nghỉ 3 ngày, 7 ngày.
- Bạn **không biết** tỉ lệ giữ chân hiện tại. Dữ liệu đã có sẵn trong nhật ký hoạt động nhưng chưa ai xem.

### 3.4. Kinh doanh

- Chưa có thanh toán, trang giá, điều khoản, chính sách riêng tư, quy trình hoàn tiền.
- Không có nơi quản trị để tra người dùng, xử lý khiếu nại, tặng hay thu hồi gói.
- Không tự xoá được tài khoản.
- **Hạn mức AI là điểm nghẽn sớm nhất.** Groq miễn phí cho 100 lượt/ngày **cho cả hệ thống** **[Nguồn]**,
  trong khi mỗi người được hứa 20 lượt/ngày. Năm người dùng hết suất là cả app hết AI.

## 4. Nếu tôi là người dùng

Người dùng giả định: 22 tuổi, chưa biết tiếng Nhật, dùng điện thoại, muốn đi Nhật làm việc.

| Lúc | Tôi cần | Hiện tại |
|---|---|---|
| Vừa mở link | Hiểu trong 5 giây app giúp gì cho tôi | ❌ Form đăng nhập |
| Phút đầu | Thử một bài ngay | ❌ Phải có tài khoản |
| Hết bài 1 | Thấy mình đọc được 5 chữ thật | 🟡 Chỉ có điểm % |
| Ngày 2 | Được nhắc đúng giờ tôi rảnh | ❌ Phải tự nhớ |
| Tuần 1 | Biết còn bao xa tới N5 | 🟡 Có % khoá, không có ngày đích |
| Khi nói sai | Biết sai chỗ nào | 🟡 Có điểm % cả câu trên Chrome, nơi khác tự chấm |
| Trên xe buýt | Học khi mạng yếu | ❌ Cần mạng |
| Trước kỳ thi | Làm đề thử, biết phần yếu | ❌ Không có |
| Khi trả tiền | Biết mua gì, hoàn tiền thế nào, ai trả lời | ❌ Không có |

Điều người dùng **không** đòi hỏi lúc này: thêm ngôn ngữ, thêm chế độ AI, bảng xếp hạng.

## 5. Định vị

**Đề xuất: "Từ số 0 tới N5 cho người Việt", nhắm kỳ JLPT tháng 7/2027.**

- **Có hạn chót tự nhiên.** Kỳ thi (dự kiến đầu tháng 7/2027, khoảng 27 tuần nữa) tạo lý do học đều và lý
  do trả tiền.
- **Dễ tìm đúng người.** Người học tập trung trong các nhóm tiếng Nhật, trung tâm, công ty phái cử.
- **Ít đối đầu trực tiếp hơn tiếng Anh**, nơi có Duolingo và ELSA với ngân sách rất lớn.
- **Có lợi thế thật:** âm Hán Việt và giải thích bằng tiếng Việt là thứ app quốc tế khó làm kỹ **[Ước tính]**.

**Điểm trừ cần nói thẳng:**

- Thị trường nhỏ hơn tiếng Anh. Japan Foundation ghi nhận 164.495 người học tại Việt Nam năm 2024
  **[Nguồn]**, giảm nhẹ so với 2021.
- Nội dung trả phí tiếng Nhật chưa có, còn tiếng Anh đã có A2 (694 từ cho hai cấp).
- Hướng này **đảo thứ tự** trong `plan/product-english-paid.md` (D90 đang ưu tiên bán tiếng Anh A2).

**Cách kiểm tra rẻ trước khi cam kết:** làm hai trang giới thiệu, một Nhật một Anh, đăng vào các nhóm tương
ứng trong 2 tuần, so tỉ lệ đăng ký và tỉ lệ quay lại ngày 7. Bên nào thắng thì dồn nội dung vào bên đó.

## 6. Nên làm gì, theo thứ tự

### Bậc 1: trước khi mời người đầu tiên

| # | Việc | Vì sao | Chi phí thêm |
|---|---|---|---|
| 1 | Trang giới thiệu tiếng Việt, có ảnh khi chia sẻ link | Không có thì mọi quảng bá đều phí | 0đ |
| 2 | Học thử bài đầu không cần tài khoản, xong mới mời lưu tiến độ | Cho thấy giá trị trước khi đòi hỏi | 0đ |
| 3 | Giao diện tiếng Việt toàn bộ | Đúng người dùng mục tiêu | 0đ |
| 4 | Bỏ lời hứa "tùy biến", rút onboarding còn 2–3 bước | Trung thực và nhanh hơn | 0đ |
| 5 | Nút góp ý và một nhóm Zalo hoặc Facebook | Kênh học hỏi quan trọng nhất lúc này | 0đ |
| 6 | Bảng số liệu: đăng ký, học xong bài 1, quay lại ngày 1/7/30 | Không đo thì không quyết định được | 0đ |
| 7 | Điều khoản, chính sách riêng tư, tự xoá tài khoản | Đang thu email và gửi nội dung chat cho AI bên thứ ba | 0đ |
| 8 | Chuyển Groq sang trả theo dùng, **đặt trần chi** | Tránh AI ngừng cho cả hệ thống | trần 5 USD/tháng |

Về mục 3: PR #201 vừa thống nhất menu sang tiếng Anh theo quy ước hiện tại. Đề xuất này đi ngược lại, vì
người mới học tiếng Nhật không nhất thiết đọc được tiếng Anh. Cần ghi decision log nếu đồng ý.

### Bậc 2: trong khi 20–100 người đang dùng

| # | Việc | Vì sao |
|---|---|---|
| 9 | Thông báo đẩy trên web, hỏi bật ngay sau bài đầu | Miễn phí, mạnh hơn email. iPhone phải thêm app vào màn hình chính trước |
| 10 | Bài dưới 60–70% thì gợi ý học lại, không chúc mừng | Tiến độ phải nói thật |
| 11 | Dạy chữ Hán trong bài N5 | Dữ liệu 103 chữ đã có sẵn |
| 12 | Bổ sung từ N5, từ 193 lên khoảng 500 rồi 800 | Điều kiện để gọi là khoá N5 |
| 13 | Âm thanh tạo sẵn một lần, lưu thành tệp | Giọng đều trên mọi máy, chi phí một lần |
| 14 | Thuê giáo viên duyệt nội dung theo bài | Điều kiện D93; bắt đầu từ các bài đang có người học |
| 15 | Đăng nhập bằng Google | Miễn phí, giảm ma sát, email chắc chắn đúng |
| 16 | Màn kết thúc bài: "Bạn đọc được 5 chữ mới", cột mốc chia sẻ được | Cảm giác tiến bộ và kênh lan truyền |
| 17 | Kéo người nghỉ học lại, với một buổi ôn ngắn 2 phút | Giảm ngại khi thẻ ôn dồn đống |

### Bậc 3: khi đã có bằng chứng giữ chân

18. Đề thi thử N5 và báo cáo điểm yếu, là thứ đáng trả tiền nhất.
19. Ngày thi mục tiêu và tốc độ cần học mỗi tuần.
20. Thanh toán QR, trang giá, trang quản trị tối thiểu.
21. Mời bạn, cả hai được thêm lượt AI.
22. Chỉ ra âm nào phát sai, thay vì chỉ cho điểm cả câu.

### Chưa nên làm

App trên App Store và Google Play, ngôn ngữ thứ tư, HSK 2, tiếng Anh B1, bảng xếp hạng, lớp học trực tiếp,
nhiều máy chủ, mô hình AI đắt hơn. Mỗi thứ đều tốn công hoặc tiền mà chưa trả lời được câu hỏi "có ai quay
lại không".

## 7. Mô hình thu tiền

**Bán theo gói có thời hạn, không bán theo tháng.** Chuyển khoản QR không tự gia hạn, nên gói tháng nghĩa là
mỗi tháng phải thuyết phục người dùng trả tiền lại từ đầu.

- **Miễn phí:** toàn bộ bài học N5, ôn tập, sổ lỗi, AI mức thấp.
- **Gói luyện thi N5** (tới hết kỳ thi): đề thử, báo cáo điểm yếu, nhiều lượt AI. Giá thử 149.000–199.000đ
  **[Ước tính]**, cần hỏi người dùng thật.
- Giữ giá D98 (59.000đ/tháng, 469.000đ/năm) làm mốc so sánh.

**Cần kiểm tra lại giá D98.** Một trang tổng hợp ghi Duolingo Super ở Việt Nam khoảng 49.000đ/tháng
**[Nguồn, chưa xác nhận trên cửa hàng ứng dụng]**. Nếu đúng, 59.000đ đang cao hơn thương hiệu lớn nhất, nên
phải bán kết quả cụ thể (đỗ N5) thay vì bán "app học ngoại ngữ". ELSA Premium niêm yết 1.716.000đ/năm.

**Bán thử trước khi xây thanh toán:** 10 người đầu chuyển khoản tay, bạn kích hoạt tay. Nếu không ai trả thì
đã tránh được việc làm cả 5 giai đoạn trong PR #196.

## 8. Chi phí

Giả định **[Ước tính]**: 1 USD ≈ 26.000đ, một lượt AI ≈ 22đ (chưa đo thực tế), mỗi người hoạt động dùng 40
lượt AI/tháng. Chưa gồm tên miền và thuê giáo viên.

| Mỗi tháng | Dưới 50 người | 300 người hoạt động | 1.000 người hoạt động |
|---|---|---|---|
| Máy chủ | 7 USD ≈ 182.000đ | 182.000đ | khoảng 12 USD ≈ 312.000đ |
| AI | tối đa 5 USD ≈ 130.000đ | ≈ 264.000đ | ≈ 880.000đ |
| Email | 0đ | 0đ nếu nhắc bằng thông báo đẩy | 0đ, hoặc 20 USD nếu nhắc bằng email |
| Thu tiền (SePay) | 0đ | 0đ tới 50 giao dịch | 0đ tới 50 giao dịch, sau đó từ 96.000đ |
| Đo lường, giám sát, sao lưu | 0đ | 0đ | 0đ |
| **Tổng** | **≈ 312.000đ** | **≈ 446.000đ** | **≈ 1,2–1,7 triệu** |

- **Hoà vốn máy chủ:** khoảng 5 người trả 59.000đ, sau khi trừ AI ở mức dùng tối đa.
- **Tỉ lệ trả tiền thường thấp:** trung vị app miễn phí có gói trả phí là khoảng 2,1% sau 35 ngày
  **[Nguồn, mọi ngành, app di động]**. Với 1.000 người hoạt động, 2% là 20 người ≈ 1,18 triệu, **chỉ vừa đủ
  chi phí**.
- **Vì vậy AI cho người miễn phí là đòn bẩy chi phí lớn nhất.** Nên lưu sẵn giải thích ngữ pháp và ví dụ hay
  hỏi, áp dụng hạn mức tuần D99 trước khi mở rộng.
- **Resend miễn phí gửi tối đa 100 email/ngày** **[Nguồn]**, gồm cả email quên mật khẩu. Nhắc học bằng email
  sẽ chạm trần ở khoảng 100 người.

Khoản đáng chi nhất ngoài hạ tầng là **giáo viên duyệt bài**, không phải máy chủ hay quảng cáo.

## 9. Kế hoạch có người dùng

Đi theo cổng kết quả: chưa đạt thì sửa, không đi tiếp.

| Giai đoạn | Mục tiêu | Cách tìm người (0đ) | Đạt mới đi tiếp |
|---|---|---|---|
| A. Chuẩn bị | Xong 8 việc bậc 1 | – | Người lạ tự học xong bài 1, không cần chỉ |
| B. 20 người | Quan sát, phỏng vấn ít nhất 8 người | Người quen, câu lạc bộ tiếng Nhật ở trường | 60% xong bài 1 ngày đầu; 4/20 còn học ở ngày 7 |
| C. 100 người | Đo giữ chân | Nhóm Facebook học N5, video ngắn mẹo nhớ Kana, chiến dịch sau Tết | Ngày 1 ≥ 35%, ngày 7 ≥ 15%, ngày 30 ≥ 8% |
| D. Bán thử | 10 người trả tiền, thu tay | Chính nhóm đang học, trước mùa thi | Ít nhất 10 người trả giá thật |
| E. Mở rộng | Thanh toán tự động, SEO, mời bạn | Bài viết ngữ pháp N5, bảng Kana miễn phí | Doanh thu lớn hơn chi phí 2 tháng liền |

Ngưỡng giữ chân là đề xuất của người viết, đặt cao hơn trung vị mọi ngành (ngày 1/7/30 khoảng 25%/8%/4%
**[Nguồn]**) vì nhóm đầu là người có nhu cầu thật.

**Lưu ý lịch:** Tết 2027 rơi vào đầu tháng 2, số liệu giữ chân quanh đó sẽ thấp bất thường.

**Chỉ số chính nên theo dõi:** số người học ít nhất 3 ngày trong tuần. Đừng nhìn số đăng ký.

## 10. Pháp lý, cần xác nhận với người có chuyên môn

- **Dữ liệu cá nhân:** Luật 91/2025/QH15 có hiệu lực từ 01/01/2026. Hộ kinh doanh và doanh nghiệp siêu nhỏ
  được miễn một số hồ sơ **[Nguồn]**, nhưng vẫn cần thông báo và xin đồng ý. Nội dung chat được gửi tới nhà
  cung cấp AI ở nước ngoài, cần nêu rõ.
- **Thuế:** hộ và cá nhân kinh doanh có doanh thu từ 500 triệu đồng/năm trở xuống không phải nộp thuế GTGT và
  TNCN từ 2026, nhưng vẫn phải kê khai **[Nguồn]**. Chưa tìm thấy hướng dẫn riêng cho khoá học trực tuyến.
- **Website có thu tiền:** hỏi về nghĩa vụ thông báo với Bộ Công Thương trước giai đoạn D.

## 11. Việc cần chủ dự án quyết định

1. Quảng bá tiếng Nhật N5 trước, hay chạy thử hai trang rồi mới chọn?
2. Chuyển giao diện sang tiếng Việt, đảo lại quy ước hiện tại?
3. Chấp nhận trần chi AI 5 USD/tháng?
4. Có ngân sách thuê giáo viên duyệt khoá N5 không?

## 12. Giới hạn của đánh giá này

- Luồng trong app xem trên **bản dữ liệu giả** với tiếng Nhật. Trên trang thật chỉ xem trang đăng nhập và đăng
  ký, không tạo tài khoản.
- Chưa thử trên điện thoại thật, chưa nghe giọng đọc, chưa trò chuyện với AI thật.
- Chưa có dữ liệu người dùng thật, nên nhận định về giữ chân là suy luận từ thiết kế.
- Không tìm được giá của Mazii, MochiMochi, Migii, là các đối thủ gần nhất. Nên tự cài và xem giá.

## 13. Nguồn

- Giới hạn Groq: <https://console.groq.com/docs/rate-limits>
- Giá SePay: <https://sepay.vn/bang-gia.html>
- Giá Resend: <https://resend.com/pricing>
- Giữ chân theo ngành: <https://uxcam.com/blog/mobile-app-retention-benchmarks.md>
- Tỉ lệ trả tiền: <https://www.revenuecat.com/state-of-subscription-apps-2026/>
- Duolingo Super tại Việt Nam: <https://geopriced.com/price/duolingo-super/vietnam>
- Giá ELSA: <https://vn.elsaspeak.com/en/english-learning>
- Số người học tiếng Nhật: <https://www.jpf.go.jp/e/project/japanese/survey/result/information.html>
- Luật dữ liệu cá nhân: <https://kpmg.com/vn/vi/home/phan-tich-chuyen-sau/2025/06/vietnam-new-personal-data-protection-law.html>
- Ngưỡng thuế: <https://thuvienphapluat.vn/hoi-dap-phap-luat/cong-van-2354-ho-kinh-doanh-chi-nop-thue-voi-phan-doanh-thu-vuot-500-trieu-dong-138087733.html>
