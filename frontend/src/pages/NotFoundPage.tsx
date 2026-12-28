import { useNavigate } from 'react-router-dom'
import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'

/** Shown for any address the app does not know, e.g. `/lessons/` without a lesson key. */
export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <Flex vertical gap={16} align="center" className="mx-auto max-w-md py-16 text-center">
      <span className="text-6xl" aria-hidden>
        🧭
      </span>
      <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        Không tìm thấy trang
      </h1>
      <p className="text-slate-500 dark:text-slate-400">
        Trang này không tồn tại. Có thể địa chỉ đã đổi hoặc bị thiếu.
      </p>
      <Button type="button" variant="primary" className="w-full" onClick={() => navigate('/today')}>
        Về trang Hôm nay
      </Button>
    </Flex>
  )
}
