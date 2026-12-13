import { useState } from 'react'
import { Flex, Progress } from 'antd'
import { Button } from '@/components/ui/Button'
import { SkillExerciseView } from './SkillExerciseView'
import { isScored, SKILL_LABELS, type Exercise } from '@/lib/skillExercises'
import type { Skill } from '@/types/domain'

/** A scored exercise: its sentence and score, null when skipped (D49). */
export interface ExerciseResult {
  sentenceId: number
  score: number | null
}

function sentenceIdOf(e: Exercise): number | null {
  return e.kind === 'passage' ? null : e.sentence.id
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

  const record = (e: Exercise, score: number | null): ExerciseResult[] => {
    const id = sentenceIdOf(e)
    return isScored(e) && id !== null ? [{ sentenceId: id, score }] : []
  }

  const next = (score: number | null) => {
    const all = [...results, ...record(exercise, score)]
    if (index + 1 >= exercises.length) {
      onFinish(all)
      return
    }
    setResults(all)
    setIndex(index + 1)
  }

  const skip = () =>
    onFinish([...results, ...exercises.slice(index).flatMap((e) => record(e, null))])

  return (
    <Flex vertical gap={20} className="w-full">
      <Flex align="center" justify="space-between" gap={8}>
        <span className="text-sm font-extrabold uppercase tracking-wide text-sky-600 dark:text-sky-400">
          {heading ?? SKILL_LABELS[skill]}
        </span>
        <Button type="button" variant="ghost" size="sm" onClick={skip}>
          Skip
        </Button>
      </Flex>
      <Progress
        percent={Math.round((index / exercises.length) * 100)}
        showInfo={false}
        strokeColor="#1cb0f6"
        aria-label={`${SKILL_LABELS[skill]} ${index + 1} of ${exercises.length}`}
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
