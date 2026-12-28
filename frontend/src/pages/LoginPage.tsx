import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Divider, Flex, Form, Input } from 'antd'
import { LockOutlined, LoginOutlined, MailOutlined, PlayCircleOutlined } from '@ant-design/icons'
import { ChinaFlagBadge, EnglishFlagBadge, Flowy, JapanFlagBadge } from '@/assets'
import { useAuth } from '@/hooks/useAuth'
import { authErrorMessage } from '@/lib/authErrors'
import { MOCK_AUTH_RESPONSE, isMockAvailable, setMockMode } from '@/mock'
import { useAuthStore } from '@/stores/authStore'

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const passwordReset = (useLocation().state as { passwordReset?: boolean } | null)?.passwordReset
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function handleSubmit() {
    setMockMode(false)
    login.mutate(
      { email, password },
      {
        onSuccess: () => {
          // AppLayout sends an account that has not onboarded to the wizard.
          navigate('/', { replace: true })
        },
      },
    )
  }

  function handleMockLogin() {
    setMockMode(true)
    useAuthStore.getState().setAuth(MOCK_AUTH_RESPONSE.token, MOCK_AUTH_RESPONSE.user)
    navigate('/', { replace: true })
  }

  return (
    <Flex
      align="center"
      justify="center"
      className="relative min-h-screen p-4 bg-[#F7F9FA] dark:bg-[#131F24] overflow-hidden selection:bg-[#58CC02] selection:text-white"
    >
      {/* Decorative playful floating character badges (EN, ZH, JA) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 -left-8 text-7xl font-black text-slate-200/50 dark:text-[#202F36] select-none"
      >
        A
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 -right-6 text-8xl font-black text-slate-200/50 dark:text-[#202F36] select-none"
      >
        中
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-1/4 text-8xl font-black text-slate-200/50 dark:text-[#202F36] select-none"
      >
        あ
      </div>

      <Card
        className="relative w-full max-w-md !rounded-3xl !border-2 !border-b-4 !border-slate-200 dark:!border-[#2B3940] !bg-white dark:!bg-[#1A262C] shadow-lg"
        styles={{ body: { padding: '2rem 1.5rem' } }}
      >
        {/* Mascot Banner */}
        <Flex vertical align="center" className="mb-6 text-center">
          <Flex align="center" justify="center" className="relative mb-3">
            <Flex
              align="center"
              justify="center"
              className="h-16 w-16 rounded-2xl bg-white dark:bg-[#131F24] shadow-sm border-2 border-b-4 border-slate-200 dark:border-[#2B3940]"
            >
              <Flowy size={46} />
            </Flex>
          </Flex>

          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 dark:bg-[#202F36] px-3.5 py-1 mb-2">
            <Flex align="center" gap={4}>
              <EnglishFlagBadge size={15} />
              <ChinaFlagBadge size={15} />
              <JapanFlagBadge size={15} />
            </Flex>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              English • 中文 • 日本語
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Chào mừng bạn trở lại
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
            Học tiếp tiếng Nhật, tiếng Anh hoặc tiếng Trung từ chỗ bạn dừng.
          </p>
        </Flex>

        {passwordReset && (
          <Alert
            type="success"
            showIcon
            title="Đã đặt lại mật khẩu. Bạn đăng nhập nhé."
            className="mb-4 rounded-2xl"
          />
        )}

        <Form layout="vertical" onFinish={handleSubmit} requiredMark={false} className="space-y-1">
          <Form.Item
            label={
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Email
              </span>
            }
            required
            className="!mb-3"
          >
            <Input
              type="email"
              size="large"
              placeholder="you@example.com"
              prefix={<MailOutlined className="text-slate-400 mr-1.5" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="!rounded-2xl !py-2.5 font-medium"
              required
            />
          </Form.Item>

          <Form.Item
            label={
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Mật khẩu
              </span>
            }
            required
            className="!mb-3"
          >
            <Input.Password
              size="large"
              placeholder="••••••••"
              prefix={<LockOutlined className="text-slate-400 mr-1.5" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="!rounded-2xl !py-2.5 font-medium"
              required
            />
          </Form.Item>

          <Flex justify="flex-end" className="-mt-2 mb-2">
            <Link
              to="/forgot-password"
              className="text-xs font-bold text-[#1CB0F6] hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </Flex>

          {login.isError && (
            <div className="mb-3">
              <Alert
                type="error"
                showIcon
                title={authErrorMessage(login.error, 'Chưa đăng nhập được. Bạn thử lại nhé.')}
                className="!rounded-2xl !border-2 !border-[#FF4B4B]/30 !bg-rose-50 dark:!bg-rose-950/40 text-xs font-bold"
              />
            </div>
          )}

          <Form.Item className="!mb-2 !mt-4">
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={login.isPending}
              icon={<LoginOutlined />}
              className="w-full !h-12 !rounded-2xl !bg-[#58cc02] hover:!bg-[#61e002] !border-b-4 !border-[#46a302] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black !text-base !tracking-wide uppercase shadow-xs transition-all"
            >
              {login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </Button>
          </Form.Item>

          {/* Playground Mock Option: dev builds only */}
          {isMockAvailable() && (
            <>
              <Divider dashed plain className="!my-3 !text-xs !font-bold !text-slate-400">
                hoặc không có máy chủ?
              </Divider>

              <Button
                type="default"
                size="large"
                onClick={handleMockLogin}
                icon={<PlayCircleOutlined />}
                className="w-full !h-11 !rounded-2xl !bg-[#1cb0f6] hover:!bg-[#34bdff] !border-b-4 !border-[#1899d6] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black !text-xs !tracking-wide uppercase shadow-xs transition-all"
              >
                Dùng thử với dữ liệu giả
              </Button>
            </>
          )}
        </Form>

        <p className="mt-6 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          Chưa có tài khoản?{' '}
          <Link
            to="/register"
            className="font-bold text-[#1CB0F6] hover:underline dark:text-[#1CB0F6]"
          >
            Tạo tài khoản miễn phí
          </Link>
        </p>
      </Card>
    </Flex>
  )
}
