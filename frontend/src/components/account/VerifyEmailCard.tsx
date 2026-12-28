import { useState } from 'react'
import { Alert, Flex, Form, Input } from 'antd'
import { Button } from '@/components/ui/Button'
import { ApiError } from '@/api/client'
import {
  useConfirmEmailVerification,
  useRequestEmailVerification,
} from '@/hooks/useEmailVerification'
import { useAuthStore } from '@/stores/authStore'

/** Asks for the emailed code until the address is verified, then disappears. */
export function VerifyEmailCard() {
  const user = useAuthStore((state) => state.user)
  const request = useRequestEmailVerification()
  const confirm = useConfirmEmailVerification()
  const [sent, setSent] = useState(false)

  if (!user || user.emailVerified) return null
  const wrongCode = confirm.error instanceof ApiError && Boolean(confirm.error.errors?.code)

  function send() {
    confirm.reset()
    request.mutate(undefined, { onSuccess: () => setSent(true) })
  }

  return (
    <Flex
      vertical
      gap={12}
      role="region"
      aria-label="Xác minh email"
      className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-4 py-4 dark:border-slate-700 dark:bg-slate-900"
    >
      <Flex vertical gap={2}>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
          Xác minh email
        </h2>
        <p className="text-base break-words text-slate-600 dark:text-slate-300">
          {sent
            ? `Mã 6 số đã được gửi tới ${user.email}. Bạn xem cả mục thư rác nhé.`
            : 'Để lấy lại được tài khoản khi bạn quên mật khẩu.'}
        </p>
      </Flex>
      {request.isError && (
        <Alert type="error" showIcon title="Chưa gửi được mã. Bạn thử lại nhé." />
      )}
      {sent ? (
        <Form
          layout="vertical"
          onFinish={({ code }: { code: string }) => confirm.mutate(code)}
          requiredMark={false}
        >
          <Form.Item
            name="code"
            label="Mã 6 số"
            rules={[{ required: true, pattern: /^\d{6}$/, message: 'Nhập đủ 6 số' }]}
            validateStatus={wrongCode ? 'error' : undefined}
            help={wrongCode ? 'Mã chưa đúng hoặc đã hết hạn.' : undefined}
          >
            <Input.OTP length={6} size="large" />
          </Form.Item>
          {confirm.isError && !wrongCode && (
            <Alert
              type="error"
              showIcon
              className="mb-4"
              title="Chưa xác minh được. Bạn thử lại nhé."
            />
          )}
          <Flex gap={8} wrap>
            <Button type="submit" variant="primary" disabled={confirm.isPending}>
              Xác minh
            </Button>
            <Button type="button" variant="secondary" disabled={request.isPending} onClick={send}>
              Gửi lại mã
            </Button>
          </Flex>
        </Form>
      ) : (
        <Button
          type="button"
          variant="secondary"
          className="self-start"
          disabled={request.isPending}
          onClick={send}
        >
          Gửi mã
        </Button>
      )}
    </Flex>
  )
}
