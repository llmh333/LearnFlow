import { Alert, Flex, Form, InputNumber, Select, Spin, Switch } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api/client'
import { fieldErrorMessage } from '@/lib/authErrors'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useProfile, useUpdateProfile } from '@/hooks/useAccount'
import type { LearningGoal, Profile } from '@/types/domain'

const DAILY_MINUTES = [5, 10, 15, 20]
const GOALS: { value: LearningGoal | ''; label: string }[] = [
  { value: '', label: 'Chưa chọn' },
  { value: 'JLPT', label: 'Thi chứng chỉ' },
  { value: 'CONVERSATION', label: 'Giao tiếp hằng ngày' },
  { value: 'TRAVEL', label: 'Du lịch' },
]
const labelClass = 'text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300'

interface ProfileFormValues {
  timezone: string
  goal: LearningGoal | ''
  dailyMinutes: number
  dailyNewItems: number
  reminderEnabled: boolean
  reminderHour: number
}

interface ProfileDialogProps {
  open: boolean
  onClose: () => void
}

export function ProfileDialog({ open, onClose }: ProfileDialogProps) {
  const profile = useProfile(open)

  return (
    <Dialog open={open} onClose={onClose} title="Cài đặt học tập">
      {profile.isLoading && <Spin className="block py-6" />}
      {profile.isError && <Alert type="error" showIcon title="Chưa tải được cài đặt của bạn." />}
      {/* Keyed so the form starts from the latest saved values each time it opens. */}
      {profile.data && open && (
        <ProfileForm key={JSON.stringify(profile.data)} profile={profile.data} onSaved={onClose} />
      )}
    </Dialog>
  )
}

function ProfileForm({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const navigate = useNavigate()
  const update = useUpdateProfile()
  const [form] = Form.useForm<ProfileFormValues>()
  const timezones = Intl.supportedValuesOf('timeZone')
  // Keep the saved zone selectable even if this browser does not list it.
  const timezoneOptions = (
    timezones.includes(profile.timezone) ? timezones : [profile.timezone, ...timezones]
  ).map((tz) => ({ value: tz, label: tz }))

  function handleFinish(values: ProfileFormValues) {
    update.mutate(
      { ...values, goal: values.goal || undefined },
      {
        onSuccess: onSaved,
        onError: (error) => {
          // Show the backend's per-field messages (400 errors.<field>) under the matching input.
          if (error instanceof ApiError && error.errors) {
            form.setFields(
              Object.entries(error.errors).map(([name, message]) => ({
                name: name as keyof ProfileFormValues,
                errors: [fieldErrorMessage(message)],
              })),
            )
          }
        },
      },
    )
  }

  return (
    <Form<ProfileFormValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{
        timezone: profile.timezone,
        goal: profile.goal ?? '',
        dailyMinutes: profile.dailyMinutes,
        dailyNewItems: profile.dailyNewItems,
        reminderEnabled: profile.reminderEnabled,
        reminderHour: profile.reminderHour,
      }}
      onFinish={handleFinish}
    >
      {/* Shortcuts */}
      <div className="mb-4 space-y-2">
        <Flex
          align="center"
          justify="space-between"
          className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
        >
          <div>
            <p className="text-xs font-black text-slate-800 dark:text-white">Thiết lập ban đầu</p>
            <p className="text-[11px] text-slate-400">
              Chọn lại ngôn ngữ, điểm bắt đầu và thời gian học
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              onSaved()
              navigate('/onboarding')
            }}
            className="text-xs font-bold"
          >
            Mở
          </Button>
        </Flex>

        <Flex
          align="center"
          justify="space-between"
          className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
        >
          <div>
            <p className="text-xs font-black text-slate-800 dark:text-white">Bảo mật tài khoản</p>
            <p className="text-[11px] text-slate-400">
              Đổi mật khẩu &amp; thu hồi các phiên đăng nhập khác
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              onSaved()
              navigate('/change-password')
            }}
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            Đổi mật khẩu
          </Button>
        </Flex>
      </div>

      <Form.Item
        name="timezone"
        label={<span className={labelClass}>Múi giờ (ngày mới bắt đầu lúc 0 giờ)</span>}
        rules={[{ required: true, message: 'Bạn chọn múi giờ nhé' }]}
      >
        <Select showSearch size="large" options={timezoneOptions} />
      </Form.Item>

      <Form.Item name="goal" label={<span className={labelClass}>Mục tiêu</span>}>
        <Select size="large" options={GOALS} />
      </Form.Item>

      <Form.Item name="dailyMinutes" label={<span className={labelClass}>Số phút mỗi ngày</span>}>
        <Select
          size="large"
          options={DAILY_MINUTES.map((m) => ({ value: m, label: `${m} phút` }))}
        />
      </Form.Item>

      <Form.Item
        name="dailyNewItems"
        label={<span className={labelClass}>Số mục mới mỗi ngày</span>}
        rules={[
          { required: true, type: 'integer', min: 0, max: 50, message: 'Nhập số từ 0 đến 50' },
        ]}
      >
        <InputNumber size="large" min={0} max={50} precision={0} className="w-full" />
      </Form.Item>

      <Form.Item
        name="reminderEnabled"
        valuePropName="checked"
        label={<span className={labelClass}>Email nhắc học mỗi ngày</span>}
      >
        <Switch aria-label="Email nhắc học mỗi ngày" />
      </Form.Item>

      <Form.Item
        noStyle
        shouldUpdate={(prev, next) => prev.reminderEnabled !== next.reminderEnabled}
      >
        {({ getFieldValue }) =>
          getFieldValue('reminderEnabled') && (
            <Form.Item name="reminderHour" label={<span className={labelClass}>Nhắc tôi lúc</span>}>
              <Select
                size="large"
                aria-label="Giờ nhắc"
                options={Array.from({ length: 24 }, (_, h) => ({
                  value: h,
                  label: `${String(h).padStart(2, '0')}:00`,
                }))}
              />
            </Form.Item>
          )
        }
      </Form.Item>

      {update.isError && !(update.error instanceof ApiError && update.error.errors) && (
        <Alert type="error" showIcon className="mb-4" title={'Chưa lưu được. Bạn thử lại nhé.'} />
      )}

      <Button
        type="submit"
        variant="primary"
        className="w-full py-2.5 font-extrabold uppercase tracking-wide"
        disabled={update.isPending}
      >
        {update.isPending ? 'Đang lưu…' : 'Lưu'}
      </Button>
    </Form>
  )
}
