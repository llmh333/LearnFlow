import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Collapse, Flex, Spin } from 'antd'
import { refreshSession } from '@/api/client'
import { ChinaFlagBadge, EnglishFlagBadge, Flowy, JapanFlagBadge } from '@/assets'
import { PublicLayout } from '@/components/public/PublicLayout'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/stores/authStore'

const STEPS = [
  {
    title: 'Mở app, bấm một nút',
    text: 'Trang Hôm nay chọn sẵn bài mới và phần cần ôn. Bạn không phải nghĩ xem học gì.',
  },
  {
    title: 'Học ít, dùng được ngay',
    text: 'Mỗi bài dạy vài từ hoặc chữ, rồi cho bạn nghe, đọc, nói và viết bằng chính phần vừa học.',
  },
  {
    title: 'Ôn đúng lúc sắp quên',
    text: 'Từ dễ quên quay lại sớm, từ đã nhớ quay lại muộn. Câu làm sai được giữ trong sổ lỗi.',
  },
]

const COURSES = [
  {
    Flag: JapanFlagBadge,
    title: 'Tiếng Nhật',
    text: 'Từ bảng chữ Hiragana, Katakana có nét viết từng chữ, rồi trọn khoá N5 và N4.',
  },
  {
    Flag: EnglishFlagBadge,
    title: 'Tiếng Anh',
    text: 'A1 và A2, phiên âm giọng Mỹ, hội thoại và ngữ pháp giải thích bằng tiếng Việt.',
  },
  {
    Flag: ChinaFlagBadge,
    title: 'Tiếng Trung',
    text: 'HSK 1 theo chuẩn mới (300 từ), với Pinyin có dấu thanh, chữ giản thể và hội thoại ngắn.',
  },
]

const FAQ = [
  {
    key: 'price',
    label: 'LearnFlow có mất phí không?',
    children: 'Hiện tại mọi bài học đều miễn phí. Phần trò chuyện với AI có giới hạn số lượt.',
  },
  {
    key: 'zero',
    label: 'Tôi chưa biết gì thì học được không?',
    children:
      'Được. Khoá tiếng Nhật bắt đầu từ chữ あ, tiếng Anh từ câu chào, tiếng Trung từ Pinyin. Mọi nghĩa và giải thích đều bằng tiếng Việt.',
  },
  {
    key: 'phone',
    label: 'Có cần cài ứng dụng không?',
    children:
      'Không. LearnFlow chạy ngay trên trình duyệt điện thoại và máy tính. Bạn có thể thêm nó vào màn hình chính như một ứng dụng.',
  },
  {
    key: 'content',
    label: 'Nội dung do ai soạn?',
    children:
      'Từ vựng lấy từ các từ điển mở, câu ví dụ và bài học được soạn với sự hỗ trợ của AI rồi kiểm tra lại. Nếu thấy chỗ nào chưa đúng, bạn hãy báo để chúng tôi sửa.',
  },
]

const H2 = 'text-2xl font-black text-slate-900 dark:text-white sm:text-3xl'
const CARD =
  'rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-5 dark:border-[#2B3940] dark:bg-[#1A262C]'
const BODY = 'text-base leading-relaxed text-slate-600 dark:text-slate-300'

/** The front page: a signed-in learner goes straight to Today, everyone else sees what this is. */
export function LandingPage() {
  const status = useAuthStore((state) => state.status)
  const navigate = useNavigate()

  useEffect(() => {
    if (status === 'unknown') void refreshSession()
  }, [status])

  if (status === 'unknown') {
    return (
      <Flex role="status" align="center" justify="center" className="min-h-screen">
        <Spin size="large" aria-label="Đang tải" />
      </Flex>
    )
  }
  if (status === 'authenticated') return <Navigate to="/today" replace />

  return (
    <PublicLayout>
      <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-16">
        <Flex vertical align="center" gap={20} className="text-center">
          <Flowy size={96} />
          <h1 className="max-w-2xl text-4xl leading-tight font-black text-balance text-slate-900 dark:text-white sm:text-5xl">
            Học ngoại ngữ từ số&nbsp;0, mỗi ngày 10&nbsp;phút
          </h1>
          <p className={`max-w-xl ${BODY} sm:text-lg`}>
            Tiếng Nhật, tiếng Anh và tiếng Trung cho người Việt. Mỗi ngày một việc rõ ràng, ôn đúng
            lúc sắp quên, giải thích bằng tiếng Việt.
          </p>
          <Flex vertical gap={10} className="w-full max-w-sm">
            <Button type="button" size="lg" className="w-full" onClick={() => navigate('/try')}>
              Học thử 5 chữ tiếng Nhật
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => navigate('/register')}
            >
              Tạo tài khoản miễn phí
            </Button>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Học thử khoảng 2 phút, không cần tài khoản.
            </p>
          </Flex>
        </Flex>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-8">
        <h2 className={H2}>Mỗi ngày diễn ra như thế nào</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className={CARD}>
              <span className="text-3xl font-black text-[#46A302]" aria-hidden>
                {i + 1}
              </span>
              <h3 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className={`mt-1 ${BODY}`}>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-8">
        <h2 className={H2}>Bạn học được gì</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {COURSES.map(({ Flag, title, text }) => (
            <li key={title} className={CARD}>
              <Flex align="center" gap={10}>
                <Flag size={24} />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{title}</h3>
              </Flex>
              <p className={`mt-2 ${BODY}`}>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 py-8">
        <h2 className={H2}>Câu hỏi thường gặp</h2>
        <Collapse
          items={FAQ}
          defaultActiveKey={['price']}
          className="!mt-5 !bg-white !text-base dark:!bg-[#1A262C]"
        />
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16">
        <Flex vertical align="center" gap={14} className={`${CARD} text-center`}>
          <h2 className={H2}>Thử ngay chữ đầu tiên</h2>
          <Button
            type="button"
            size="lg"
            className="w-full max-w-sm"
            onClick={() => navigate('/try')}
          >
            Bắt đầu học thử
          </Button>
        </Flex>
      </section>
    </PublicLayout>
  )
}
