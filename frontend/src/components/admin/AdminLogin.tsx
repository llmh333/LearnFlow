import { Alert, Button, Flex, Form, Input } from 'antd'
import { Flowy } from '@/assets'
import type { LoginPayload } from '@/api/auth'
import { useAuth } from '@/hooks/useAuth'
import { authErrorMessage } from '@/lib/authErrors'

export function AdminLogin() {
  const { login } = useAuth()
  return (
    <Flex align="center" justify="center" className="min-h-screen p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white dark:border-[#2B3940] p-6 dark:bg-surface-dark-card">
        <Flex align="center" gap={12} className="mb-6">
          <Flowy size={40} />
          <h1 className="text-xl font-extrabold">LearnFlow quản trị</h1>
        </Flex>
        <Form<LoginPayload>
          layout="vertical"
          requiredMark={false}
          onFinish={(values) => login.mutate(values)}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, message: 'Bạn nhập email nhé.' }]}
          >
            <Input type="email" size="large" autoComplete="username" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Bạn nhập mật khẩu nhé.' }]}
          >
            <Input.Password size="large" autoComplete="current-password" />
          </Form.Item>
          {login.isError && (
            <Alert
              type="error"
              showIcon
              className="mb-4"
              title={authErrorMessage(login.error, 'Chưa đăng nhập được. Bạn thử lại nhé.')}
            />
          )}
          <Button type="primary" htmlType="submit" size="large" block loading={login.isPending}>
            Đăng nhập
          </Button>
        </Form>
      </div>
    </Flex>
  )
}
