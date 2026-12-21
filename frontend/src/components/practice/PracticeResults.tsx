import type { ReactNode } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Flex, Alert } from 'antd'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { WEAK_BELOW } from '@/lib/skillExercises'
import type { ExerciseResult } from '@/components/learning/SkillPartRunner'

function scoreClass(score: number | null): string {
  if (score === null) return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
  if (score >= WEAK_BELOW)
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
  if (score >= 50) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
  return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
}

function duration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m} min ${s} s` : `${s} s`
}

/**
 * The end of a practice session or role-play (D59): the average, the time, every item with its
 * score, and a way to practise the weak ones again at once.
 */
export function PracticeResults({
  title,
  results,
  seconds,
  saving,
  saveFailed,
  onRetry,
  backLabel,
  onBack,
  children,
}: {
  title: string
  results: ExerciseResult[]
  seconds: number
  saving: boolean
  saveFailed: boolean
  /** Practise again what scored below 80 or was skipped; no button without it or nothing weak. */
  onRetry?: (weak: ExerciseResult[]) => void
  backLabel: string
  onBack: () => void
  /** More actions, shown before the way back. */
  children?: ReactNode
}) {
  const study = useStudyLanguage()
  const scored = results.filter((r) => r.score !== null)
  const average =
    scored.length === 0
      ? null
      : Math.round(scored.reduce((sum, r) => sum + (r.score ?? 0), 0) / scored.length)
  const weak = results.filter((r) => r.score === null || r.score < WEAK_BELOW)

  return (
    <Flex vertical gap={20} role="status" className="w-full">
      <Flex vertical gap={4} align="center" className="text-center">
        <span className="text-5xl" aria-hidden>
          {average !== null && average >= WEAK_BELOW ? '🎉' : '💪'}
        </span>
        <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">{title}</h2>
        <p className="text-slate-500 dark:text-slate-400">
          {average === null ? 'Nothing scored' : `Average ${average}%`} · {duration(seconds)}
        </p>
      </Flex>

      <Flex component="ul" vertical gap={8} aria-label="Results" className="m-0 list-none p-0">
        {results.map((r) => (
          <Flex
            component="li"
            key={r.index}
            align="center"
            justify="space-between"
            gap={12}
            className="rounded-xl border-2 border-slate-200 px-4 py-3 dark:border-slate-700"
          >
            <span lang={study.code || undefined} className="min-w-0 truncate text-lg font-bold">
              {r.text}
            </span>
            <span
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-sm font-bold',
                scoreClass(r.score),
              )}
            >
              {r.score === null ? 'Skipped' : `${r.score}%`}
            </span>
          </Flex>
        ))}
      </Flex>

      {saveFailed && (
        <Alert type="error" showIcon title="Could not save your practice. Please try again." />
      )}
      <Flex vertical gap={8}>
        {onRetry && weak.length > 0 && (
          <Button type="button" variant="primary" disabled={saving} onClick={() => onRetry(weak)}>
            Practise the {weak.length} weak {weak.length === 1 ? 'one' : 'ones'} again
          </Button>
        )}
        {children}
        <Button
          type="button"
          variant={onRetry && weak.length > 0 ? 'secondary' : 'primary'}
          disabled={saving}
          onClick={onBack}
        >
          {saving ? 'Saving…' : backLabel}
        </Button>
      </Flex>
    </Flex>
  )
}
