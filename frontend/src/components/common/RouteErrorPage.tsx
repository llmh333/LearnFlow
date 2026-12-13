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
        {notFound ? 'Page not found' : 'Something went wrong'}
      </h1>
      <p className="text-slate-500 dark:text-slate-400">
        {notFound
          ? 'This page does not exist. It may have moved, or the link is incomplete.'
          : 'The page hit an unexpected error. Reloading usually fixes it.'}
      </p>
      <Flex vertical gap={8} className="w-full">
        {!notFound && (
          <Button type="button" variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
        )}
        <Button
          type="button"
          variant={notFound ? 'primary' : 'secondary'}
          onClick={() => navigate('/today')}
        >
          Go to today
        </Button>
      </Flex>
    </Flex>
  )
}
