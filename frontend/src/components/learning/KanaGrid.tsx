import { Flex } from 'antd'
import { cn } from '@/lib/cn'
import type { Kana, KanaProgress, Mastery } from '@/types/domain'

const MASTERY_STYLES: Record<Mastery, string> = {
  NOT_STARTED:
    'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500',
  LEARNING:
    'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200',
  FAMILIAR:
    'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200',
  MASTERED:
    'border-lime-400 bg-lime-50 text-lime-800 dark:border-lime-700 dark:bg-lime-950 dark:text-lime-200',
}

const MASTERY_LABELS: Record<Mastery, string> = {
  NOT_STARTED: 'Not started',
  LEARNING: 'Learning',
  FAMILIAR: 'Familiar',
  MASTERED: 'Mastered',
}

/** The kana table, one cell per character, coloured by how well the learner knows it. */
export function KanaGrid({
  cells,
  onSelect,
}: {
  cells: KanaProgress[]
  onSelect?: (kana: Kana) => void
}) {
  return (
    <Flex vertical gap={12}>
      <div className="grid grid-cols-5 gap-2">
        {cells.map(({ kana, mastery }) => (
          <button
            key={kana.key}
            type="button"
            onClick={() => onSelect?.(kana)}
            aria-label={`${kana.character} ${kana.romaji}, ${MASTERY_LABELS[mastery]}`}
            className={cn(
              'flex min-h-16 flex-col items-center justify-center rounded-xl border-2 border-b-4 px-1 py-2 transition-transform active:translate-y-[2px]',
              MASTERY_STYLES[mastery],
            )}
          >
            <span lang="ja" className="text-2xl font-bold leading-none">
              {kana.character}
            </span>
            <span className="mt-1 text-[11px] font-semibold">{kana.romaji}</span>
          </button>
        ))}
      </div>
      <Flex wrap gap={12} className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {(Object.keys(MASTERY_LABELS) as Mastery[]).map((m) => (
          <Flex key={m} align="center" gap={6}>
            <span className={cn('h-3 w-3 rounded border-2', MASTERY_STYLES[m])} />
            <span>{MASTERY_LABELS[m]}</span>
          </Flex>
        ))}
      </Flex>
    </Flex>
  )
}
