import { useMemo, useState } from 'react'
import { Flex, Progress } from 'antd'
import { Button } from '@/components/ui/Button'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { WordStrokeOrder } from '@/components/review/WordStrokeOrder'
import { KanaQuiz } from './KanaQuiz'
import { buildRomajiQuiz, scorePercent } from '@/lib/kanaQuiz'
import type { Kana } from '@/types/domain'

type Phase = { kind: 'intro'; index: number } | { kind: 'quiz' } | { kind: 'done'; score: number }

/**
 * A kana lesson: meet each character (sound + stroke order), then recognise every one of them.
 * Reports the quiz score; the page saves it.
 */
export function LessonPlayer({
  kana,
  onComplete,
  saving = false,
}: {
  kana: Kana[]
  onComplete: (score: number) => void
  saving?: boolean
}) {
  const [phase, setPhase] = useState<Phase>({ kind: 'intro', index: 0 })
  const questions = useMemo(() => buildRomajiQuiz(kana, kana, kana.length), [kana])

  if (phase.kind === 'intro') {
    const current = kana[phase.index]
    const last = phase.index + 1 >= kana.length
    return (
      <Flex vertical gap={20} align="center" className="w-full">
        <Progress
          percent={Math.round((phase.index / kana.length) * 50)}
          showInfo={false}
          strokeColor="#58cc02"
          className="w-full"
        />
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          New kana {phase.index + 1} / {kana.length}
        </p>
        <Flex align="center" gap={16}>
          <span lang="ja" className="text-7xl font-bold text-slate-800 dark:text-slate-100">
            {current.character}
          </span>
          <Flex vertical align="center" gap={4}>
            <span className="text-3xl font-extrabold text-slate-600 dark:text-slate-300">
              {current.romaji}
            </span>
            <PronounceButton word={current.character} languageCode="ja" size={20} />
          </Flex>
        </Flex>
        <WordStrokeOrder word={current.character} languageCode="ja" />
        <Button
          type="button"
          variant="primary"
          className="w-full max-w-md"
          onClick={() =>
            setPhase(last ? { kind: 'quiz' } : { kind: 'intro', index: phase.index + 1 })
          }
        >
          {last ? 'Start practice' : 'Next'}
        </Button>
      </Flex>
    )
  }

  if (phase.kind === 'quiz') {
    return (
      <KanaQuiz
        questions={questions}
        onFinish={(correct, total) =>
          setPhase({ kind: 'done', score: scorePercent(correct, total) })
        }
      />
    )
  }

  return (
    <Flex vertical gap={16} align="center" className="w-full" role="status">
      <span className="text-6xl" aria-hidden>
        🎉
      </span>
      <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">Lesson done!</h2>
      <p className="text-lg font-semibold text-slate-600 dark:text-slate-300">
        Score: {phase.score}%
      </p>
      <Button
        type="button"
        variant="primary"
        className="w-full max-w-md"
        disabled={saving}
        onClick={() => onComplete(phase.score)}
      >
        {saving ? 'Saving…' : 'Save and continue'}
      </Button>
    </Flex>
  )
}
