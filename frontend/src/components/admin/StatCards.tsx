import { Flex } from 'antd'
import type { ReactNode } from 'react'
import { SURFACE } from '@/components/admin/Panel'
import { TONES, type Tone } from '@/components/admin/tones'
import { cn } from '@/lib/cn'

export interface Stat {
  label: string
  value: string
  icon: ReactNode
  tone: Tone
  note: string
  /** How the number moved: colours the note. */
  trend?: 'up' | 'down'
}

export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
      {stats.map(({ label, value, icon, tone, note, trend }) => (
        <div key={label} className={cn(SURFACE, 'min-w-0 p-4 sm:p-5')}>
          <Flex align="center" justify="space-between" gap={8}>
            <dt className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
            <span
              aria-hidden="true"
              className={cn(
                'grid size-10 shrink-0 place-items-center rounded-lg text-xl max-sm:hidden',
                TONES[tone].tile,
              )}
            >
              {icon}
            </span>
          </Flex>
          <dd className="mt-1 text-xl font-bold tracking-tight break-words sm:text-3xl">{value}</dd>
          <dd
            className={cn(
              'mt-1 text-sm',
              trend === 'up' && 'font-semibold text-green-700 dark:text-green-300',
              trend === 'down' && 'font-semibold text-red-700 dark:text-red-300',
              !trend && 'text-slate-600 dark:text-slate-300',
            )}
          >
            {note}
          </dd>
        </div>
      ))}
    </dl>
  )
}
