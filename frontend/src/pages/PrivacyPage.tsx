import { LegalPage, type LegalSection } from '@/components/public/LegalPage'
import { SUPPORT_EMAIL } from '@/lib/site'

const SECTIONS: LegalSection[] = [
  {
    title: 'Chúng tôi lưu những gì',
    body: (
      <ul>
        <li>Tài khoản: tên hiển thị, email, mật khẩu đã mã hoá một chiều, múi giờ.</li>
        <li>Việc học: ngôn ngữ, mục tiêu, bài đã học, kết quả ôn tập, lỗi sai, thời gian học.</li>
        <li>Nội dung bạn gửi cho AI Tutor và câu trả lời, để bạn xem lại cuộc trò chuyện.</li>
        <li>Góp ý bạn gửi cho chúng tôi.</li>
        <li>
          Nếu bạn bật thông báo nhắc học: địa chỉ nhận thông báo của trình duyệt đó, xoá khi bạn
          tắt.
        </li>
      </ul>
    ),
  },
  {
    title: 'Dùng để làm gì',
    body: (
      <p>
        Để đăng nhập, chọn bài và lịch ôn cho bạn, gửi email bạn yêu cầu (đặt lại mật khẩu, nhắc
        học), và xem tổng thể người học dừng ở đâu để cải thiện. Chúng tôi không bán dữ liệu và
        không hiện quảng cáo.
      </p>
    ),
  },
  {
    title: 'Ai khác xử lý dữ liệu',
    body: (
      <>
        <p>Một số bên cung cấp dịch vụ xử lý dữ liệu thay chúng tôi, có thể ở ngoài Việt Nam:</p>
        <ul>
          <li>
            <strong>Nhà cung cấp AI (hiện là Groq).</strong> Nhận nội dung bạn viết cho AI, kèm
            trình độ, từ, ngữ pháp và lỗi gần đây của bạn. Chúng tôi không gửi tên hay email. Đừng
            viết thông tin riêng tư vào khung chat.
          </li>
          <li>Amazon Web Services: máy chủ, đặt tại Singapore.</li>
          <li>Cloudflare: chuyển tiếp và bảo vệ truy cập.</li>
          <li>Resend: gửi email.</li>
          <li>
            Nhà sản xuất trình duyệt của bạn (Google, Apple, Mozilla hoặc Microsoft): chuyển thông
            báo nhắc học. Nội dung được mã hoá nên họ không đọc được.
          </li>
          <li>Google Fonts: phông chữ của trang, nhận địa chỉ IP khi trình duyệt tải phông.</li>
        </ul>
        <p>
          Khi bạn luyện nói, trình duyệt nhận dạng giọng nói, và có trình duyệt gửi âm thanh tới nhà
          sản xuất của nó (ví dụ Chrome gửi tới Google). LearnFlow không nhận và không lưu bản ghi
          âm.
        </p>
        <p>
          Khi bạn bấm nghe, giọng đọc là của trình duyệt. Có giọng cần mạng: trình duyệt gửi từ hoặc
          câu đó tới nhà sản xuất của nó để tạo tiếng.
        </p>
      </>
    ),
  },
  {
    title: 'Lưu trong trình duyệt',
    body: (
      <p>
        Chúng tôi dùng một cookie để giữ bạn đăng nhập, và bộ nhớ trình duyệt để nhớ giao diện sáng
        hay tối cùng kết quả bài học thử. Không có cookie quảng cáo.
      </p>
    ),
  },
  {
    title: 'Giữ bao lâu và xoá thế nào',
    body: (
      <p>
        Dữ liệu được giữ khi bạn còn tài khoản. Bạn có thể tự xoá tài khoản trong phần Hồ sơ; dữ
        liệu học và trò chuyện bị xoá ngay, bản sao lưu hết hạn sau khoảng 14 ngày. Nếu bạn từng mua
        gói Pro, số tiền, ngày và mã giao dịch được giữ lại để đối soát, không còn gắn với tên hay
        email của bạn.
      </p>
    ),
  },
  {
    title: 'Quyền của bạn',
    body: (
      <p>
        Bạn có thể xem, sửa, xoá dữ liệu của mình, hoặc rút lại đồng ý bằng cách xoá tài khoản.
        {SUPPORT_EMAIL ? ` Cần hỗ trợ, hãy viết tới ${SUPPORT_EMAIL}.` : ''}
      </p>
    ),
  },
]

export function PrivacyPage() {
  return (
    <LegalPage
      title="Chính sách riêng tư"
      intro="Trang này nói LearnFlow lưu gì về bạn, để làm gì, và bạn xoá đi thế nào."
      sections={SECTIONS}
    />
  )
}
