import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Flex, Progress } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Flowy } from '@/assets'
import { Button } from '@/components/ui/Button'
import { useUpdateProfile } from '@/hooks/useAccount'
import { cn } from '@/lib/cn'
import { useUiStore } from '@/stores/uiStore'
import type { LearningGoal } from '@/types/domain'

type Start = 'NEW' | 'KNOWS_KANA'

const GOALS: { value: LearningGoal; label: string; hint: string }[] = [
  { value: 'JLPT', label: 'Pass the JLPT', hint: 'Follow the N5 → N4 → N3 path' },
  { value: 'CONVERSATION', label: 'Talk with people', hint: 'Everyday Japanese' },
  { value: 'TRAVEL', label: 'Travel in Japan', hint: 'Read signs, order, ask the way' },
]

const MINUTES = [5, 10, 15, 20]

const STARTS: { value: Start; label: string; hint: string }[] = [
  { value: 'NEW', label: 'I am new to Japanese', hint: 'Start with Hiragana and Katakana' },
  {
    value: 'KNOWS_KANA',
    label: 'I can read kana',
    hint: 'Take a 10-question test to skip the Kana course',
  },
]

function Choice({
  selected,
  label,
  hint,
  onSelect,
}: {
  selected: boolean
  label: string
  hint?: string
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'w-full rounded-2xl border-2 border-b-4 px-4 py-3 text-left',
        selected
          ? 'border-sky-400 bg-sky-50 dark:border-sky-700 dark:bg-sky-950/40'
          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900',
      )}
    >
      <span className="block font-extrabold text-slate-800 dark:text-slate-100">{label}</span>
      {hint && <span className="block text-sm text-slate-500 dark:text-slate-400">{hint}</span>}
    </button>
  )
}

/**
 * First run (§4.1, D32): goal, minutes a day, then where to start. "I can read kana" goes to the
 * kana placement test; everyone else lands on Today.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const updateProfile = useUpdateProfile()
  const setOnboarded = useUiStore((s) => s.setOnboarded)
  const setSelectedLanguageCode = useUiStore((s) => s.setSelectedLanguageCode)
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState<LearningGoal | null>(null)
  const [minutes, setMinutes] = useState(10)
  const [start, setStart] = useState<Start | null>(null)

  const finish = () => {
    if (!goal || !start) return
    updateProfile.mutate(
      { goal, dailyMinutes: minutes },
      {
        onSuccess: () => {
          setOnboarded(true)
          // D3: Japanese is the only language with content for now.
          setSelectedLanguageCode('ja')
          navigate(start === 'KNOWS_KANA' ? '/placement' : '/today', { replace: true })
        },
      },
    )
  }

  const canContinue = [goal !== null, true, start !== null][step]

  return (
    <Flex
      vertical
      gap={20}
      className="mx-auto min-h-screen w-full max-w-md bg-[#F7F9FA] px-4 py-6 dark:bg-[#131F24]"
    >
      <Flex align="center" gap={12}>
        {step > 0 ? (
          <button type="button" aria-label="Back" onClick={() => setStep(step - 1)}>
            <ArrowLeftOutlined />
          </button>
        ) : (
          <Flowy size={28} />
        )}
        <Progress percent={((step + 1) / 3) * 100} showInfo={false} strokeColor="#58cc02" />
      </Flex>

      {step === 0 && (
        <Flex vertical gap={10}>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
            Why are you learning Japanese?
          </h1>
          {GOALS.map((g) => (
            <Choice
              key={g.value}
              selected={goal === g.value}
              label={g.label}
              hint={g.hint}
              onSelect={() => setGoal(g.value)}
            />
          ))}
        </Flex>
      )}

      {step === 1 && (
        <Flex vertical gap={10}>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
            How long a day?
          </h1>
          <div className="grid grid-cols-2 gap-3">
            {MINUTES.map((m) => (
              <Choice
                key={m}
                selected={minutes === m}
                label={`${m} minutes`}
                onSelect={() => setMinutes(m)}
              />
            ))}
          </div>
          <p className="text-sm text-slate-500">You can change this later under Me.</p>
        </Flex>
      )}

      {step === 2 && (
        <Flex vertical gap={10}>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
            Where do you start?
          </h1>
          {STARTS.map((s) => (
            <Choice
              key={s.value}
              selected={start === s.value}
              label={s.label}
              hint={s.hint}
              onSelect={() => setStart(s.value)}
            />
          ))}
        </Flex>
      )}

      {updateProfile.isError && (
        <Alert type="error" showIcon message="Could not save your choices. Please try again." />
      )}

      <Button
        type="button"
        variant="primary"
        size="lg"
        className="mt-auto w-full"
        disabled={!canContinue || updateProfile.isPending}
        onClick={() => (step < 2 ? setStep(step + 1) : finish())}
      >
        {step < 2 ? 'Continue' : updateProfile.isPending ? 'Saving…' : 'Start learning'}
      </Button>
    </Flex>
  )
}
