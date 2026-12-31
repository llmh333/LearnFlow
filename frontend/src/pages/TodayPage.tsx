import { useNavigate } from 'react-router-dom'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Alert, Flex, Progress, Spin } from 'antd'
import {
  AimOutlined,
  CheckCircleFilled,
  FireFilled,
  ReadOutlined,
  SyncOutlined,
} from '@ant-design/icons'
import { VerifyEmailCard } from '@/components/account/VerifyEmailCard'
import { ProNotice } from '@/components/billing/ProNotice'
import { PushPrompt } from '@/components/learning/PushPrompt'
import { Button } from '@/components/ui/Button'
import { useToday } from '@/hooks/useLearning'
import { lessonPath } from '@/lib/learningPaths'
import { cn } from '@/lib/cn'
import { SKILL_LABELS } from '@/lib/skillExercises'
import type { TodayStep } from '@/types/domain'

function greeting(hour: number): string {
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

/** Where a step opens; lessons, reviews and practice come back to Today when they finish. */
function stepPath(step: TodayStep): string {
  if (step.kind === 'REVIEW') return '/review'
  if (step.kind === 'PRACTICE') return `/practice/${(step.skill ?? 'SPEAKING').toLowerCase()}`
  return lessonPath(step.lessonKey ?? '')
}

const STEP_ICONS = { REVIEW: SyncOutlined, LESSON: ReadOutlined, PRACTICE: AimOutlined }

function stepTitle(step: TodayStep): string {
  if (step.kind === 'REVIEW') return 'Ôn tập'
  if (step.kind === 'PRACTICE')
    return `Luyện ${SKILL_LABELS[step.skill ?? 'SPEAKING'].toLowerCase()}`
  return step.title
}

function stepDetail(step: TodayStep): string {
  if (step.kind === 'REVIEW') {
    const cards = `${step.cardCount} thẻ`
    const mistakes = step.mistakeCount ?? 0
    return mistakes > 0 ? `${cards} · ${mistakes} lỗi` : cards
  }
  if (step.kind === 'PRACTICE') return 'Kỹ năng yếu nhất · 5 câu'
  return 'Bài mới'
}

function StepRow({ step }: { step: TodayStep }) {
  const study = useStudyLanguage()
  const Icon = STEP_ICONS[step.kind]
  return (
    <Flex
      align="center"
      gap={12}
      className={cn(
        'rounded-2xl border-2 border-b-4 px-4 py-3',
        step.done
          ? 'border-lime-200 bg-lime-50 text-lime-800 dark:border-lime-900 dark:bg-lime-950/40 dark:text-lime-300'
          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
      )}
    >
      {step.done ? <CheckCircleFilled className="text-lg" /> : <Icon className="text-lg" />}
      <Flex vertical className="min-w-0 flex-1">
        <span
          lang={step.kind === 'LESSON' ? study.code || undefined : undefined}
          className="truncate font-bold"
        >
          {stepTitle(step)}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{stepDetail(step)}</span>
      </Flex>
      {step.done && <span className="text-xs font-bold">Xong</span>}
    </Flex>
  )
}

/** From this many days away, a short review comes before the usual plan. */
const AWAY_DAYS = 3
const SHORT_REVIEW_CARDS = 5

/** One button a day (§4.4): reviews that are due, then the next lesson of the current course. */
export function TodayPage() {
  const navigate = useNavigate()
  const today = useToday()

  if (today.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (today.isError || !today.data) {
    return <Alert type="error" showIcon message="Chưa tải được kế hoạch hôm nay." className="m-4" />
  }

  const plan = today.data
  const next = plan.steps.find((s) => !s.done)
  const review = plan.steps.find((s) => s.kind === 'REVIEW' && !s.done)
  const comeback =
    (plan.daysAway ?? 0) >= AWAY_DAYS && (review?.cardCount ?? 0) > SHORT_REVIEW_CARDS
  const goalPercent = Math.min(100, Math.round((plan.minutesToday / plan.goalMinutes) * 100))

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <Flex vertical gap={2}>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
          {greeting(new Date().getHours())}!
        </h1>
        {plan.courseTitle && (
          <p className="text-sm text-slate-500 dark:text-slate-400">Đang học: {plan.courseTitle}</p>
        )}
      </Flex>

      <Flex
        align="center"
        justify="space-around"
        gap={16}
        className="rounded-3xl border-2 border-b-4 border-slate-200 bg-white px-4 py-5 dark:border-slate-700 dark:bg-slate-900"
      >
        <Flex vertical align="center" gap={6}>
          <Progress
            type="circle"
            size={96}
            percent={goalPercent}
            strokeColor="#58cc02"
            format={() => `${plan.minutesToday}/${plan.goalMinutes}`}
            aria-label={`Hôm nay học ${plan.minutesToday} trên ${plan.goalMinutes} phút`}
          />
          <span className="text-xs font-semibold text-slate-500">phút hôm nay</span>
        </Flex>
        <Flex vertical align="center" gap={6}>
          <Flex
            align="center"
            justify="center"
            className={cn(
              'h-24 w-24 rounded-full text-3xl font-black',
              plan.streak.studiedToday
                ? 'bg-[#FFF5CC] text-[#A16800] dark:bg-amber-950/40 dark:text-amber-300'
                : 'bg-slate-100 text-slate-400 dark:bg-slate-800',
            )}
          >
            <FireFilled className="mr-1" />
            {plan.streak.current}
          </Flex>
          <span className="text-xs font-semibold text-slate-500">
            ngày liên tiếp{plan.streak.freezeUsedThisWeek ? ' · đã dùng ngày nghỉ' : ''}
          </span>
        </Flex>
      </Flex>

      {comeback && (
        <Flex
          vertical
          gap={12}
          role="region"
          aria-label="Quay lại học"
          className="rounded-2xl border-2 border-b-4 border-lime-200 bg-lime-50 px-4 py-4 dark:border-lime-900 dark:bg-lime-950/40"
        >
          <Flex vertical gap={2}>
            <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
              Mừng bạn quay lại!
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300">
              Không cần học bù. Ôn {SHORT_REVIEW_CARDS} thẻ, khoảng 2 phút, là đủ để nhớ lại.
            </p>
          </Flex>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => navigate(`/review?limit=${SHORT_REVIEW_CARDS}`)}
          >
            Ôn {SHORT_REVIEW_CARDS} thẻ
          </Button>
        </Flex>
      )}

      {plan.streak.studiedToday && <PushPrompt />}
      {/* Not on the first day: by the second the account holds something worth keeping. */}
      {plan.streak.current >= 2 && <VerifyEmailCard />}

      {plan.needsPro && <ProNotice />}

      {plan.steps.length > 0 ? (
        <Flex vertical gap={8}>
          {plan.steps.map((step, i) => (
            <StepRow key={`${step.kind}:${step.lessonKey ?? i}`} step={step} />
          ))}
        </Flex>
      ) : (
        !plan.needsPro && (
          <Alert
            type="info"
            showIcon
            message="Hôm nay chưa có việc nào."
            description="Không có thẻ tới hạn và không có bài đang mở. Bạn xem lộ trình để chọn bài nhé."
          />
        )
      )}

      {next ? (
        <Button
          type="button"
          variant={comeback ? 'secondary' : 'primary'}
          size="lg"
          className="w-full"
          onClick={() => navigate(stepPath(next), { state: { from: 'today' } })}
        >
          {plan.steps.some((s) => s.done) ? 'Học tiếp' : 'Bắt đầu'}
        </Button>
      ) : (
        plan.steps.length > 0 && (
          <Alert
            type="success"
            showIcon
            message="Xong việc hôm nay!"
            description="Mai quay lại để giữ chuỗi ngày học nhé."
          />
        )
      )}
    </Flex>
  )
}
