import { Alert, Flex, Form, Input } from 'antd'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useAuth } from '@/hooks/useAuth'

/** Asks for the password again before erasing the account for good. */
export function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { deleteAccount } = useAuth()
  const wrongPassword =
    deleteAccount.error instanceof ApiError && Boolean(deleteAccount.error.errors?.password)

  function close() {
    deleteAccount.reset()
    onClose()
  }

  return (
    <Dialog open={open} onClose={close} title="Xoá tài khoản">
      <Form
        layout="vertical"
        requiredMark={false}
        onFinish={({ password }: { password: string }) => deleteAccount.mutate(password)}
      >
        <p className="mb-4 text-base text-slate-700 dark:text-slate-200">
          Tiến độ học, thẻ ôn, sổ lỗi và các cuộc trò chuyện của bạn sẽ bị xoá ngay. Không thể khôi
          phục.
        </p>
        <Form.Item
          name="password"
          label="Nhập mật khẩu để xác nhận"
          rules={[{ required: true, message: 'Bạn nhập mật khẩu nhé.' }]}
          validateStatus={wrongPassword ? 'error' : undefined}
          help={wrongPassword ? 'Mật khẩu chưa đúng.' : undefined}
        >
          <Input.Password size="large" autoComplete="current-password" />
        </Form.Item>
        {deleteAccount.isError && !wrongPassword && (
          <Alert
            type="error"
            showIcon
            className="mb-4"
            title="Chưa xoá được tài khoản. Bạn thử lại nhé."
          />
        )}
        <Flex gap={12} justify="flex-end">
          <Button variant="secondary" onClick={close}>
            Giữ tài khoản
          </Button>
          <Button type="submit" variant="danger" disabled={deleteAccount.isPending}>
            {deleteAccount.isPending ? 'Đang xoá…' : 'Xoá vĩnh viễn'}
          </Button>
        </Flex>
      </Form>
    </Dialog>
  )
}
