import { useState } from 'react'
import { Alert, Flex } from 'antd'
import { Button } from '@/components/ui/Button'
import { usePush } from '@/hooks/usePush'

const ASKED_KEY = 'learnflow.pushAsked'

/**
 * Offers study reminders once, after the learner has studied something: before that they have no
 * reason to say yes, and a browser asks its own question only once.
 */
export function PushPrompt() {
  const push = usePush()
  const [asked, setAsked] = useState(() => localStorage.getItem(ASKED_KEY) !== null)

  if (push.enable.data === true) {
    return <Alert type="success" showIcon title="Đã bật nhắc học. Đổi giờ trong Cài đặt học tập." />
  }
  if (asked || !push.available || push.on || Notification.permission !== 'default') return null

  function close() {
    localStorage.setItem(ASKED_KEY, 'yes')
    setAsked(true)
  }

  return (
    <Flex
      vertical
      gap={12}
      role="region"
      aria-label="Nhắc học"
      className="rounded-2xl border-2 border-b-4 border-sky-200 bg-sky-50 px-4 py-4 dark:border-sky-900 dark:bg-sky-950/30"
    >
      <Flex vertical gap={2}>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
          Nhắc bạn học mỗi ngày nhé?
        </h2>
        <p className="text-base text-slate-600 dark:text-slate-300">
          Mỗi ngày tối đa một thông báo, chỉ khi hôm đó bạn chưa học.
        </p>
      </Flex>
      {push.enable.isError && (
        <Alert type="error" showIcon title="Chưa bật được thông báo. Bạn thử lại nhé." />
      )}
      <Flex gap={8}>
        <Button
          type="button"
          variant="primary"
          disabled={push.enable.isPending}
          onClick={() => push.enable.mutate(undefined, { onSuccess: close })}
        >
          Bật nhắc học
        </Button>
        <Button type="button" variant="secondary" onClick={close}>
          Để sau
        </Button>
      </Flex>
    </Flex>
  )
}
