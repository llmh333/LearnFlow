import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Alert, Flex, Form, Input, Radio } from 'antd'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useCreateFeedback } from '@/hooks/useFeedback'
import type { FeedbackCategory } from '@/types/domain'

const CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: 'BUG', label: 'Lỗi' },
  { value: 'CONTENT', label: 'Bài học sai' },
  { value: 'IDEA', label: 'Đề xuất' },
  { value: 'OTHER', label: 'Khác' },
]

interface FeedbackForm {
  category: FeedbackCategory
  message: string
}

/** Sends a message to the team with the current page attached. */
export function FeedbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pathname } = useLocation()
  const [form] = Form.useForm<FeedbackForm>()
  const send = useCreateFeedback()
  const [sent, setSent] = useState(false)

  function close() {
    setSent(false)
    send.reset()
    onClose()
  }

  return (
    <Dialog open={open} onClose={close} title="Gửi góp ý">
      {sent ? (
        <Flex vertical gap={16}>
          <p role="status" className="text-base text-slate-700 dark:text-slate-200">
            Cảm ơn bạn. Chúng tôi đã nhận được góp ý.
          </p>
          <Button onClick={close}>Đóng</Button>
        </Flex>
      ) : (
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ category: 'BUG' }}
          onFinish={(values) =>
            send.mutate(
              { ...values, page: pathname.slice(0, 200) },
              { onSuccess: () => setSent(true) },
            )
          }
        >
          <Form.Item name="category" label="Bạn muốn nói về">
            <Radio.Group options={CATEGORIES} />
          </Form.Item>
          <Form.Item
            name="message"
            label="Nội dung"
            extra="Trang bạn đang xem được gửi kèm để chúng tôi tìm đúng chỗ."
            rules={[{ required: true, whitespace: true, message: 'Bạn viết vài chữ nhé.' }]}
          >
            <Input.TextArea rows={5} maxLength={2000} showCount />
          </Form.Item>
          {send.isError && (
            <Alert
              type="error"
              showIcon
              className="mb-4"
              title={
                send.error instanceof ApiError && send.error.status === 429
                  ? 'Hôm nay bạn đã gửi nhiều góp ý. Mai gửi tiếp nhé.'
                  : 'Chưa gửi được. Bạn thử lại nhé.'
              }
            />
          )}
          <Button type="submit" disabled={send.isPending} className="w-full">
            {send.isPending ? 'Đang gửi…' : 'Gửi góp ý'}
          </Button>
        </Form>
      )}
    </Dialog>
  )
}
