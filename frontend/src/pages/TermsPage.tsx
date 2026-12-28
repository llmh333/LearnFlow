import { LegalPage, type LegalSection } from '@/components/public/LegalPage'

const SECTIONS: LegalSection[] = [
  {
    title: 'Dịch vụ',
    body: (
      <p>
        LearnFlow là trang tự học ngoại ngữ đang trong giai đoạn thử nghiệm. Tính năng và nội dung
        có thể thay đổi, và đôi lúc trang có thể tạm ngừng để sửa chữa.
      </p>
    ),
  },
  {
    title: 'Tài khoản của bạn',
    body: (
      <ul>
        <li>Dùng email của chính bạn và giữ kín mật khẩu.</li>
        <li>Nếu bạn chưa đủ 16 tuổi, hãy hỏi ý kiến bố mẹ hoặc người giám hộ trước khi đăng ký.</li>
        <li>Bạn có thể ngừng dùng và xoá tài khoản bất cứ lúc nào.</li>
      </ul>
    ),
  },
  {
    title: 'Nội dung học và AI',
    body: (
      <p>
        Bài học và câu trả lời của AI có thể có sai sót. LearnFlow không thay thế giáo viên và không
        cam kết kết quả thi. Hãy kiểm tra lại khi cần độ chính xác cao.
      </p>
    ),
  },
  {
    title: 'Dùng đúng mục đích',
    body: (
      <p>
        Không tấn công hệ thống, không tạo tài khoản hàng loạt để né giới hạn AI, không gửi cho AI
        nội dung trái pháp luật hoặc xúc phạm người khác. Tài khoản vi phạm có thể bị khoá.
      </p>
    ),
  },
  {
    title: 'Chi phí',
    body: (
      <p>
        Hiện tại LearnFlow miễn phí. Nếu sau này có gói trả phí, giá, thời hạn và cách hoàn tiền sẽ
        được nêu rõ trước khi bạn thanh toán. Không có khoản nào tự động bị trừ.
      </p>
    ),
  },
  {
    title: 'Nguồn dữ liệu',
    body: (
      <p>
        Từ điển và câu ví dụ dùng dữ liệu mở của JMdict, KANJIDIC2 (EDRDG), Wiktionary, Tatoeba và
        CEFR-J Wordlist. Hình nét chữ lấy từ AnimCJK. Các dữ liệu này theo giấy phép riêng của từng
        nguồn.
      </p>
    ),
  },
]

export function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản sử dụng"
      intro="Khi dùng LearnFlow, bạn đồng ý với những điều dưới đây."
      sections={SECTIONS}
    />
  )
}
