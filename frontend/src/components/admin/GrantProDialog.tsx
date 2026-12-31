import { Alert, Button, Form, Input, InputNumber } from 'antd'
import { ApiError } from '@/api/client'
import { Dialog } from '@/components/ui/Dialog'
import { useAdminActions } from '@/hooks/useAdmin'
import { day, vnd } from '@/lib/adminFormat'
import type { AdminUser } from '@/types/domain'

/** D98 */
const MONTH_PRICE_VND = 59_000

interface GrantProDialogProps {
  user: AdminUser
  onClose: () => void
  onDone: () => void
}

interface GrantProValues {
  months: number
  amountVnd: number
  reference: string
}

export function GrantProDialog({ user, onClose, onDone }: GrantProDialogProps) {
  const [form] = Form.useForm<GrantProValues>()
  const { grantPro } = useAdminActions()
  const isUsedReference = grantPro.error instanceof ApiError && grantPro.error.status === 409

  return (
    <Dialog
      open
      onClose={onClose}
      title={user.proUntil ? 'Gia hạn gói Pro' : 'Kích hoạt gói Pro'}
      className="max-w-md"
    >
      <p className="mb-4 text-sm break-words">
        <b>{user.email}</b>
        <br />
        {user.proUntil
          ? `Đang có Pro tới ${day(user.proUntil)}. Các tháng mới được nối tiếp vào đó.`
          : 'Gói bắt đầu ngay khi bạn bấm Kích hoạt.'}
      </p>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ months: 1, amountVnd: MONTH_PRICE_VND }}
        onValuesChange={(changed) => {
          if (changed.months) form.setFieldValue('amountVnd', changed.months * MONTH_PRICE_VND)
        }}
        onFinish={(values) =>
          grantPro.mutate({ userId: user.id, ...values }, { onSuccess: onDone })
        }
      >
        <Form.Item
          name="months"
          label="Số tháng (1 đến 12)"
          rules={[{ required: true, message: 'Bạn nhập số tháng nhé.' }]}
        >
          <InputNumber min={1} max={12} precision={0} className="w-full" />
        </Form.Item>
        <Form.Item
          name="amountVnd"
          label="Số tiền đã nhận (đồng)"
          extra={`Tính vào doanh thu. Một tháng là ${vnd(MONTH_PRICE_VND)}; tặng thì để 0.`}
          rules={[{ required: true, message: 'Bạn nhập số tiền nhé.' }]}
        >
          <InputNumber<number>
            min={0}
            max={100_000_000}
            precision={0}
            className="w-full"
            formatter={(value) => `${value ?? ''}`.replace(/\B(?=(\d{3})+$)/g, '.')}
            parser={(text) => Number(text?.replace(/\D/g, ''))}
          />
        </Form.Item>
        <Form.Item
          name="reference"
          label="Mã giao dịch"
          extra="Mỗi mã chỉ dùng được một lần, để một khoản tiền không kích hoạt gói hai lần."
          validateStatus={isUsedReference ? 'error' : undefined}
          help={isUsedReference ? 'Mã này đã dùng rồi.' : undefined}
          rules={[{ required: true, whitespace: true, message: 'Bạn nhập mã giao dịch nhé.' }]}
        >
          <Input maxLength={100} autoComplete="off" />
        </Form.Item>
        {grantPro.isError && !isUsedReference && (
          <Alert
            type="error"
            showIcon
            className="mb-4"
            title="Chưa kích hoạt được. Bạn thử lại nhé."
          />
        )}
        <Button type="primary" htmlType="submit" size="large" block loading={grantPro.isPending}>
          {user.proUntil ? 'Gia hạn' : 'Kích hoạt'}
        </Button>
      </Form>
    </Dialog>
  )
}
