import { useMemo, useState } from 'react'
import { Flex, Progress } from 'antd'
import { Button } from '@/components/ui/Button'
import { LessonIntroCard } from './LessonIntroCard'
import { QuizRunner } from './QuizRunner'
import { SkillPartRunner } from './SkillPartRunner'
import { introItems, type IntroItem } from '@/lib/lessonItems'
import { buildLessonQuiz } from '@/lib/lessonQuiz'
import { scorePercent } from '@/lib/kanaQuiz'
import { buildSkillParts, SKILL_LABELS } from '@/lib/skillExercises'
import type { LessonDetail, SkillAttempt } from '@/types/domain'

type Phase =
  | { kind: 'intro'; index: number }
  | { kind: 'quiz' }
  | { kind: 'skills'; part: number; score: number }
  | { kind: 'done'; score: number }

/** Below this the lesson has not stuck: suggest a second go before celebrating. */
const REDO_BELOW = 60

const INTRO_LABELS: Record<IntroItem['kind'], string> = {
  kana: 'Chữ mới',
  word: 'Từ mới',
  kanji: 'Chữ Hán mới',
  grammar: 'Ngữ pháp',
  sentence: 'Ví dụ',
}

/**
 * A lesson: meet each item (sound, writing, meaning, grammar with examples), a short practice that
 * recognises them, then listening, reading, speaking and writing from the lesson's sentences
 * (D48). Reports the practice score (the page saves it) and each skill part's exercises as it ends.
 */
export function LessonPlayer({
  lesson,
  onComplete,
  onSkillAttempts,
  saving = false,
}: {
  lesson: LessonDetail
  onComplete: (score: number) => void
  onSkillAttempts?: (attempts: SkillAttempt[]) => void
  saving?: boolean
}) {
  const intro = useMemo(() => introItems(lesson), [lesson])
  const questions = useMemo(() => buildLessonQuiz(lesson), [lesson])
  const parts = useMemo(() => buildSkillParts(lesson), [lesson])

  const afterQuiz = (score: number): Phase =>
    parts.length > 0 ? { kind: 'skills', part: 0, score } : { kind: 'done', score }
  const afterIntro = (): Phase => (questions.length > 0 ? { kind: 'quiz' } : afterQuiz(100))

  const [phase, setPhase] = useState<Phase>(() =>
    intro.length > 0 ? { kind: 'intro', index: 0 } : afterIntro(),
  )

  const finishIntro = () => setPhase(afterIntro())

  if (phase.kind === 'intro') {
    const current = intro[phase.index]
    const last = phase.index + 1 >= intro.length
    return (
      <Flex vertical gap={20} align="center" className="w-full">
        <Progress
          percent={Math.round((phase.index / intro.length) * 50)}
          showInfo={false}
          strokeColor="#58cc02"
          className="w-full"
        />
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          {INTRO_LABELS[current.kind]} {phase.index + 1} / {intro.length}
        </p>
        <LessonIntroCard key={`${current.kind}:${current.item.key}`} intro={current} />
        <Button
          type="button"
          variant="primary"
          className="w-full max-w-md"
          onClick={() =>
            last ? finishIntro() : setPhase({ kind: 'intro', index: phase.index + 1 })
          }
        >
          {last ? 'Bắt đầu luyện' : 'Tiếp theo'}
        </Button>
      </Flex>
    )
  }

  if (phase.kind === 'quiz') {
    return (
      <QuizRunner
        items={questions}
        onFinish={(correct, total) => setPhase(afterQuiz(scorePercent(correct, total)))}
      />
    )
  }

  if (phase.kind === 'skills') {
    const part = parts[phase.part]
    return (
      <SkillPartRunner
        key={part.skill}
        skill={part.skill}
        heading={`${phase.part + 1}/${parts.length} · ${SKILL_LABELS[part.skill]}`}
        exercises={part.exercises}
        onFinish={(results) => {
          if (results.length > 0) {
            onSkillAttempts?.(
              results.map((r) => ({
                skill: part.skill,
                lessonKey: lesson.key,
                sentenceId: r.sentenceId,
                kanaId: r.kanaId,
                score: r.score,
              })),
            )
          }
          setPhase(
            phase.part + 1 < parts.length
              ? { kind: 'skills', part: phase.part + 1, score: phase.score }
              : { kind: 'done', score: phase.score },
          )
        }}
      />
    )
  }

  const score = phase.kind === 'done' ? phase.score : 100
  const low = score < REDO_BELOW
  return (
    <Flex vertical gap={16} align="center" className="w-full" role="status">
      <span className="text-6xl" aria-hidden>
        {low ? '💪' : '🎉'}
      </span>
      <h2 className="text-center text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        {low ? 'Bài này còn khó với bạn' : 'Xong bài học!'}
      </h2>
      <p className="text-lg font-semibold text-slate-600 dark:text-slate-300">Điểm: {score}%</p>
      {low && (
        <>
          <p className="text-center text-base text-slate-600 dark:text-slate-300">
            Học lại một lượt ngay bây giờ thì bài sau sẽ dễ hơn.
          </p>
          <Button
            type="button"
            variant="primary"
            className="w-full max-w-md"
            disabled={saving}
            onClick={() =>
              setPhase(intro.length > 0 ? { kind: 'intro', index: 0 } : { kind: 'quiz' })
            }
          >
            Học lại bài này
          </Button>
        </>
      )}
      <Button
        type="button"
        variant={low ? 'secondary' : 'primary'}
        className="w-full max-w-md"
        disabled={saving}
        onClick={() => onComplete(score)}
      >
        {saving ? 'Đang lưu…' : 'Lưu và học tiếp'}
      </Button>
    </Flex>
  )
}
