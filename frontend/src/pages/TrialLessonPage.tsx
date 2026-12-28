import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Flex, Progress } from 'antd'
import { LessonIntroCard } from '@/components/learning/LessonIntroCard'
import { QuizRunner } from '@/components/learning/QuizRunner'
import { PublicLayout } from '@/components/public/PublicLayout'
import { Button } from '@/components/ui/Button'
import { scorePercent } from '@/lib/kanaQuiz'
import { buildLessonQuiz } from '@/lib/lessonQuiz'
import { TRIAL_KANA, TRIAL_LESSON, saveTrialScore } from '@/lib/trialLesson'

type Phase =
  | { kind: 'intro'; index: number }
  | { kind: 'quiz'; attempt: number }
  | { kind: 'done'; correct: number }

/** Below this the visitor is offered another round before being asked to sign up. */
const GOOD_SCORE = 60

/** The first Kana lesson without an account: meet five kana, recognise them, then sign up. */
export function TrialLessonPage() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>({ kind: 'intro', index: 0 })
  const attempt = phase.kind === 'quiz' ? phase.attempt : 0
  const questions = useMemo(
    // A new attempt reshuffles the questions.
    () => (attempt > 0 ? buildLessonQuiz(TRIAL_LESSON) : []),
    [attempt],
  )
  const total = TRIAL_KANA.length

  function finish(correct: number) {
    saveTrialScore(scorePercent(correct, total))
    setPhase({ kind: 'done', correct })
  }

  return (
    <PublicLayout>
      <Flex vertical gap={20} align="center" className="mx-auto w-full max-w-xl px-4 py-6">
        <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
          Học thử: 5 chữ Hiragana đầu tiên
        </h1>

        {phase.kind === 'intro' && (
          <>
            <Progress
              percent={Math.round((phase.index / total) * 50)}
              showInfo={false}
              strokeColor="#58cc02"
              aria-label={`Chữ ${phase.index + 1} trên ${total}`}
            />
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              Chữ {phase.index + 1} / {total}
            </p>
            <LessonIntroCard
              key={TRIAL_KANA[phase.index].key}
              intro={{ kind: 'kana', item: TRIAL_KANA[phase.index] }}
            />
            <Button
              type="button"
              size="lg"
              className="w-full max-w-md"
              onClick={() =>
                setPhase(
                  phase.index + 1 < total
                    ? { kind: 'intro', index: phase.index + 1 }
                    : { kind: 'quiz', attempt: 1 },
                )
              }
            >
              {phase.index + 1 < total ? 'Chữ tiếp theo' : 'Kiểm tra xem nhớ chưa'}
            </Button>
          </>
        )}

        {phase.kind === 'quiz' && (
          <QuizRunner key={phase.attempt} items={questions} onFinish={finish} />
        )}

        {phase.kind === 'done' && (
          <TrialResult
            correct={phase.correct}
            total={total}
            onRetry={() => setPhase({ kind: 'intro', index: 0 })}
            onRegister={() => navigate('/register')}
          />
        )}
      </Flex>
    </PublicLayout>
  )
}

function TrialResult({
  correct,
  total,
  onRetry,
  onRegister,
}: {
  correct: number
  total: number
  onRetry: () => void
  onRegister: () => void
}) {
  const good = scorePercent(correct, total) >= GOOD_SCORE
  const save = (
    <Button
      key="save"
      type="button"
      size="lg"
      variant={good ? 'primary' : 'secondary'}
      className="w-full"
      onClick={onRegister}
    >
      Lưu lại và học tiếp
    </Button>
  )
  const retry = (
    <Button
      key="retry"
      type="button"
      size="lg"
      variant={good ? 'secondary' : 'primary'}
      className="w-full"
      onClick={onRetry}
    >
      Học lại 5 chữ này
    </Button>
  )
  return (
    <Flex vertical gap={16} align="center" role="status" className="w-full text-center">
      <p lang="ja" className="text-4xl font-bold text-slate-800 dark:text-slate-100">
        {TRIAL_KANA.map((k) => k.character).join(' ')}
      </p>
      <h2 className="text-2xl font-black text-slate-900 dark:text-white">
        {good
          ? `Bạn vừa đọc đúng ${correct}/${total} chữ tiếng Nhật`
          : `Mới đúng ${correct}/${total} chữ, xem lại một lượt nhé`}
      </h2>
      <p className="max-w-md text-base text-slate-600 dark:text-slate-300">
        Tạo tài khoản để lưu bài này. Những chữ vừa học sẽ có trong phần ôn tập của bạn.
      </p>
      <Flex vertical gap={10} className="w-full max-w-md">
        {good ? [save, retry] : [retry, save]}
      </Flex>
    </Flex>
  )
}
