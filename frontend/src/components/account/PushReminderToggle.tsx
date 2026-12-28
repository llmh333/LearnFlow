import { Alert, Flex, Switch } from 'antd'
import { usePush } from '@/hooks/usePush'
import { needsHomeScreen } from '@/lib/webPush'

/** Turns study reminders on or off for this browser, at once: it is not part of the form. */
export function PushReminderToggle() {
  const push = usePush()
  if (needsHomeScreen()) {
    return (
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Để nhận thông báo nhắc học trên iPhone, bạn thêm LearnFlow vào màn hình chính rồi mở từ đó.
      </p>
    )
  }
  if (!push.available) return null
  const refused = Notification.permission === 'denied'
  return (
    <Flex vertical gap={8} className="mb-4">
      <Flex align="center" justify="space-between" gap={12}>
        <Flex vertical>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Thông báo nhắc học
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            Trên thiết bị này, mỗi ngày tối đa một lần
          </span>
        </Flex>
        <Switch
          aria-label="Thông báo nhắc học"
          checked={push.on}
          disabled={refused && !push.on}
          loading={push.enable.isPending || push.disable.isPending}
          onChange={(on) => (on ? push.enable : push.disable).mutate()}
        />
      </Flex>
      {refused && (
        <Alert
          type="info"
          showIcon
          title="Trình duyệt đang chặn thông báo. Bạn cho phép lại trong cài đặt của trang này nhé."
        />
      )}
      {push.enable.isError && (
        <Alert type="error" showIcon title="Chưa bật được thông báo. Bạn thử lại nhé." />
      )}
    </Flex>
  )
}
