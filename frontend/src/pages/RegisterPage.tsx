import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Divider, Flex, Form, Input } from 'antd'
import {
  LockOutlined,
  MailOutlined,
  PlayCircleOutlined,
  RocketFilled,
  UserOutlined,
} from '@ant-design/icons'
import { completeLesson } from '@/api/learning'
import { ChinaFlagBadge, EnglishFlagBadge, Flowy, JapanFlagBadge } from '@/assets'
import { useAuth } from '@/hooks/useAuth'
import { authErrorMessage } from '@/lib/authErrors'
import { TRIAL_LESSON_KEY, takeTrialScore } from '@/lib/trialLesson'
import { MOCK_AUTH_RESPONSE, isMockAvailable, setMockMode } from '@/mock'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'

export function RegisterPage() {
  const { isAuthenticated, register } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMismatch, setPasswordMismatch] = useState(false)
  const [displayName, setDisplayName] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function handleMockLogin() {
    setMockMode(true)
    useAuthStore.getState().setAuth(MOCK_AUTH_RESPONSE.token, MOCK_AUTH_RESPONSE.user)
    useUiStore.getState().setOnboarded(false)
    navigate('/onboarding', { replace: true })
  }

  function handleSubmit() {
    if (password !== confirmPassword) {
      setPasswordMismatch(true)
      return
    }
    setPasswordMismatch(false)
    setMockMode(false)
    register.mutate(
      {
        email,
        password,
        confirmPassword,
        displayName,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      {
        onSuccess: () => {
          useUiStore.getState().setOnboarded(false)
          const trialScore = takeTrialScore()
          if (trialScore !== null) {
            // A bonus: when it cannot be saved the learner simply starts from the first lesson.
            void completeLesson(TRIAL_LESSON_KEY, trialScore).catch(() => {})
          }
          navigate('/onboarding', { replace: true })
        },
      },
    )
  }

  return (
    <Flex
      align="center"
      justify="center"
      className="relative min-h-screen p-4 bg-[#F7F9FA] dark:bg-[#131F24] overflow-hidden selection:bg-[#58CC02] selection:text-white"
    >
      {/* Decorative playful floating character badges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 -right-8 text-7xl font-black text-slate-200/50 dark:text-[#202F36] select-none"
      >
        A
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-6 text-8xl font-black text-slate-200/50 dark:text-[#202F36] select-none"
      >
        学
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 right-1/4 text-8xl font-black text-slate-200/50 dark:text-[#202F36] select-none"
      >
        語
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
            <span className="absolute -bottom-1 -right-2 inline-flex items-center rounded-full bg-[#58CC02] px-2 py-0.5 text-[10px] font-black uppercase text-white border border-[#46A302]">
              Level 1
            </span>
          </Flex>

          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 dark:bg-[#202F36] px-3.5 py-1 mb-2">
            <Flex align="center" gap={4}>
              <EnglishFlagBadge size={15} />
              <ChinaFlagBadge size={15} />
              <JapanFlagBadge size={15} />
            </Flex>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Miễn phí</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Tạo tài khoản
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
            Học tiếng Nhật, tiếng Anh hoặc tiếng Trung từ số 0, mỗi ngày vài phút.
          </p>
        </Flex>

        <Form layout="vertical" onFinish={handleSubmit} requiredMark={false} className="space-y-1">
          <Form.Item
            label={
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Tên của bạn
              </span>
            }
            required
            className="!mb-3"
          >
            <Input
              size="large"
              placeholder="Ví dụ: Minh"
              prefix={<UserOutlined className="text-slate-400 mr-1.5" />}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="!rounded-2xl !py-2.5 font-medium"
              required
            />
          </Form.Item>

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
              placeholder="Ít nhất 8 ký tự, có chữ và số"
              prefix={<LockOutlined className="text-slate-400 mr-1.5" />}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (passwordMismatch) setPasswordMismatch(false)
              }}
              minLength={8}
              className="!rounded-2xl !py-2.5 font-medium"
              required
            />
          </Form.Item>

          <Form.Item
            label={
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Nhập lại mật khẩu
              </span>
            }
            required
            className="!mb-3"
          >
            <Input.Password
              size="large"
              placeholder="Nhập lại mật khẩu ở trên"
              prefix={<LockOutlined className="text-slate-400 mr-1.5" />}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                if (passwordMismatch) setPasswordMismatch(false)
              }}
              minLength={8}
              className="!rounded-2xl !py-2.5 font-medium"
              required
            />
          </Form.Item>

          {passwordMismatch && (
            <div className="mb-3">
              <Alert
                type="error"
                showIcon
                title="Hai mật khẩu chưa giống nhau. Bạn nhập lại giúp nhé."
                className="!rounded-2xl !border-2 !border-[#FF4B4B]/30 !bg-rose-50 dark:!bg-rose-950/40 text-xs font-bold"
              />
            </div>
          )}

          {register.isError && (
            <div className="mb-3">
              <Alert
                type="error"
                showIcon
                title={authErrorMessage(
                  register.error,
                  'Chưa tạo được tài khoản. Hãy kiểm tra email và mật khẩu (ít nhất 8 ký tự, có chữ và số).',
                )}
                className="!rounded-2xl !border-2 !border-[#FF4B4B]/30 !bg-rose-50 dark:!bg-rose-950/40 text-xs font-bold"
              />
            </div>
          )}

          <Form.Item className="!mb-2 !mt-4">
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={register.isPending}
              icon={<RocketFilled />}
              className="w-full !h-12 !rounded-2xl !bg-[#58cc02] hover:!bg-[#61e002] !border-b-4 !border-[#46a302] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black !text-base !tracking-wide uppercase shadow-xs transition-all"
            >
              {register.isPending ? 'Đang tạo tài khoản…' : 'Bắt đầu học'}
            </Button>
          </Form.Item>
          <p className="text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Khi tạo tài khoản, bạn đồng ý với{' '}
            <Link to="/terms" className="font-bold text-sky-700 underline dark:text-sky-300">
              Điều khoản sử dụng
            </Link>{' '}
            và{' '}
            <Link to="/privacy" className="font-bold text-sky-700 underline dark:text-sky-300">
              Chính sách riêng tư
            </Link>
            .
          </p>

          {/* Playground Mock Option: dev builds only */}
          {isMockAvailable() && (
            <>
              <Divider dashed plain className="!my-3 !text-xs !font-bold !text-slate-400">
                hoặc thử ngay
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
          Đã có tài khoản?{' '}
          <Link
            to="/login"
            className="font-bold text-[#1CB0F6] hover:underline dark:text-[#1CB0F6]"
          >
            Đăng nhập
          </Link>
        </p>
      </Card>
    </Flex>
  )
}
