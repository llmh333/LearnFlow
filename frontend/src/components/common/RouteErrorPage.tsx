import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'
import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'

/**
 * Error element for the router: replaces React Router's developer screen when a page throws or a
 * route answers with an error response.
 */
export function RouteErrorPage() {
  const error = useRouteError()
  const navigate = useNavigate()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <Flex
      vertical
      gap={16}
      align="center"
      role="alert"
      className="mx-auto min-h-screen max-w-md justify-center px-6 text-center"
    >
      <span className="text-6xl" aria-hidden>
        {notFound ? '🧭' : '🛠️'}
      </span>
      <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        {notFound ? 'Không tìm thấy trang' : 'Đã có lỗi xảy ra'}
      </h1>
      <p className="text-slate-500 dark:text-slate-400">
        {notFound
          ? 'Trang này không tồn tại. Có thể địa chỉ đã đổi hoặc bị thiếu.'
          : 'Trang gặp lỗi ngoài dự kiến. Tải lại thường sẽ hết.'}
      </p>
      <Flex vertical gap={8} className="w-full">
        {!notFound && (
          <Button type="button" variant="primary" onClick={() => window.location.reload()}>
            Tải lại
          </Button>
        )}
        <Button
          type="button"
          variant={notFound ? 'primary' : 'secondary'}
          onClick={() => navigate('/today')}
        >
          Về trang Hôm nay
        </Button>
      </Flex>
    </Flex>
  )
}
