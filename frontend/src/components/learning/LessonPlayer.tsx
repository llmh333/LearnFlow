import { useMemo, useState } from 'react'
import { Flex, Progress } from 'antd'
import { Button } from '@/components/ui/Button'
import { LessonIntroCard } from './LessonIntroCard'
import { QuizRunner } from './QuizRunner'
import { SkillPartRunner } from './SkillPartRunner'
import { introItems, type IntroItem } from '@/lib/lessonItems'
import { buildLessonQuiz } from '@/lib/lessonQuiz'
import { scorePercent } from '@/lib/kanaQuiz'
import { isSpeechSupported } from '@/lib/speech'
import { buildSkillParts, SKILL_LABELS, WEAK_BELOW } from '@/lib/skillExercises'
import type { LessonDetail, Skill, SkillAttempt } from '@/types/domain'

/** How a skill part went: its average, null when all of it was skipped or could not be heard. */
interface SkillResult {
  skill: Skill
  score: number | null
}

type Phase =
  | { kind: 'intro'; index: number }
  | { kind: 'quiz' }
  | { kind: 'skills'; part: number; score: number; done: SkillResult[] }
  | { kind: 'done'; score: number; done: SkillResult[] }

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
    parts.length > 0
      ? { kind: 'skills', part: 0, score, done: [] }
      : { kind: 'done', score, done: [] }
  const afterIntro = (): Phase => (questions.length > 0 ? { kind: 'quiz' } : afterQuiz(100))

  const [phase, setPhase] = useState<Phase>(() =>
    intro.length > 0 ? { kind: 'intro', index: 0 } : afterIntro(),
  )

  // A lesson that teaches nothing new is an assessment: its score is that of its skill parts, and
  // what is skipped counts as zero, except speaking, which needs a microphone (D123), and listening
  // in a browser that cannot speak.
  const assessed = intro.length === 0 && questions.length === 0
  const unheard = (skill: Skill) => skill === 'LISTENING' && !isSpeechSupported()
  const counts = (skill: Skill) => skill !== 'SPEAKING' && !unheard(skill)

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
          const saved = results.filter((r) => r.sentenceId ?? r.kanaId)
          if (saved.length > 0) {
            onSkillAttempts?.(
              saved.map((r) => ({
                skill: part.skill,
                lessonKey: lesson.key,
                sentenceId: r.sentenceId,
                kanaId: r.kanaId,
                score: r.score,
              })),
            )
          }
          const tried = results.flatMap((r) => (r.score === null ? [] : [r.score]))
          const outOf = assessed && counts(part.skill) ? results.length : tried.length
          const done = [
            ...phase.done,
            {
              skill: part.skill,
              score:
                tried.length === 0 || (assessed && unheard(part.skill))
                  ? null
                  : Math.round(tried.reduce((sum, s) => sum + s, 0) / outOf),
            },
          ]
          setPhase(
            phase.part + 1 < parts.length
              ? { kind: 'skills', part: phase.part + 1, score: phase.score, done }
              : { kind: 'done', score: phase.score, done },
          )
        }}
      />
    )
  }

  const { done } = phase
  const counted = done.flatMap((d) => d.score ?? (counts(d.skill) ? 0 : []))
  const score = !assessed
    ? phase.score
    : Math.round(counted.reduce((sum, s) => sum + s, 0) / Math.max(1, counted.length))
  const weak = done.filter((d) => d.score !== null && d.score < WEAK_BELOW)
  const low = score < REDO_BELOW
  return (
    <Flex vertical gap={16} align="center" className="w-full" role="status">
      <span className="text-6xl" aria-hidden>
        {low ? '💪' : '🎉'}
      </span>
      <h2 className="text-center text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        {low ? 'Bài này còn khó với bạn' : 'Xong bài học!'}
      </h2>
      {done.length === 0 ? (
        <p className="text-lg font-semibold text-slate-600 dark:text-slate-300">Điểm: {score}%</p>
      ) : (
        <ul className="w-full max-w-md text-base text-slate-700 dark:text-slate-200">
          {[
            { label: assessed ? 'Điểm chung' : 'Nhận biết', value: `${score}%` },
            ...done.map((d) => ({
              label: SKILL_LABELS[d.skill],
              value:
                d.score !== null ? `${d.score}%` : unheard(d.skill) ? 'Chưa đo được' : 'Đã bỏ qua',
            })),
          ].map(({ label, value }) => (
            <li key={label} className="py-1">
              <Flex justify="space-between">
                <span>{label}</span>
                <b>{value}</b>
              </Flex>
            </li>
          ))}
        </ul>
      )}
      {assessed && done.some((d) => d.score === null && d.skill !== 'SPEAKING') && (
        <p className="text-center text-base text-slate-600 dark:text-slate-300">
          Phần bỏ qua tính 0 điểm, trừ phần Nói.
        </p>
      )}
      {weak.length > 0 && (
        <p className="text-center text-base text-slate-600 dark:text-slate-300">
          Nên luyện thêm: {weak.map((d) => SKILL_LABELS[d.skill]).join(', ')}. Câu làm sai đã có
          trong Lỗi của tôi để bạn ôn lại.
        </p>
      )}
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
            onClick={() => setPhase(intro.length > 0 ? { kind: 'intro', index: 0 } : afterIntro())}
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
