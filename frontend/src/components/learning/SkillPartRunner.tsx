import { useState } from 'react'
import { Flex, Progress } from 'antd'
import { Button } from '@/components/ui/Button'
import { SkillExerciseView } from './SkillExerciseView'
import { exerciseTarget, SKILL_LABELS, type Exercise } from '@/lib/skillExercises'
import type { Skill } from '@/types/domain'

/**
 * A scored exercise: the sentence or kana it was about (D56), what it showed, and its score, null
 * when skipped (D49). `index` is its place in the exercises given.
 */
export interface ExerciseResult {
  index: number
  sentenceId?: number
  kanaId?: number
  text: string
  score: number | null
}

/**
 * Runs the exercises of one skill one at a time. "Skip" (no mic, a quiet place…) ends the part and
 * reports the rest as skipped.
 */
export function SkillPartRunner({
  skill,
  exercises,
  heading,
  onFinish,
}: {
  skill: Skill
  exercises: Exercise[]
  heading?: string
  onFinish: (results: ExerciseResult[]) => void
}) {
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<ExerciseResult[]>([])
  const exercise = exercises[index]
  if (!exercise) return null

  const record = (e: Exercise, at: number, score: number | null): ExerciseResult[] => {
    const target = exerciseTarget(e)
    return target ? [{ index: at, ...target, score }] : []
  }

  const next = (score: number | null) => {
    const all = [...results, ...record(exercise, index, score)]
    if (index + 1 >= exercises.length) {
      onFinish(all)
      return
    }
    setResults(all)
    setIndex(index + 1)
  }

  const skip = () =>
    onFinish([...results, ...exercises.slice(index).flatMap((e, i) => record(e, index + i, null))])

  return (
    <Flex vertical gap={20} className="w-full">
      <Flex align="center" justify="space-between" gap={8}>
        <span className="text-sm font-extrabold uppercase tracking-wide text-sky-600 dark:text-sky-400">
          {heading ?? SKILL_LABELS[skill]}
        </span>
        <Button type="button" variant="ghost" size="sm" onClick={skip}>
          Bỏ qua
        </Button>
      </Flex>
      <Progress
        percent={Math.round((index / exercises.length) * 100)}
        showInfo={false}
        strokeColor="#1cb0f6"
        aria-label={`${SKILL_LABELS[skill]} ${index + 1} trên ${exercises.length}`}
      />
      <SkillExerciseView
        // A new key per exercise resets its state.
        key={`${skill}:${index}`}
        exercise={exercise}
        onDone={next}
      />
    </Flex>
  )
}
