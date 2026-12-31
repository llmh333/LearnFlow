import { Flex, Progress } from 'antd'
import { TONES, type Tone } from '@/components/admin/tones'
import { count, percent } from '@/lib/adminFormat'
import { cn } from '@/lib/cn'

/** Parts of a whole, a bar each. */
export function Shares({
  rows,
  tone,
  className,
}: {
  rows: { label: string; part: number; whole: number }[]
  tone: Tone
  className?: string
}) {
  return (
    <ul className={cn('grid gap-x-8 gap-y-8', className)}>
      {rows.map(({ label, part, whole }) => (
        <li key={label} className="text-sm">
          <Flex justify="space-between" gap={8}>
            <span className="font-semibold">{label}</span>
            <span className="text-slate-600 tabular-nums dark:text-slate-300">
              {whole > 0
                ? `${count(part)} trên ${count(whole)} người (${percent(part, whole)}%)`
                : 'Chưa đủ ngày'}
            </span>
          </Flex>
          <Progress
            percent={percent(part, whole)}
            showInfo={false}
            strokeColor="currentColor"
            className={cn(
              TONES[tone].mark,
              'motion-safe:[&_.ant-progress-track]:[animation:reveal_0.7s_cubic-bezier(0.65,0,0.35,1)]',
            )}
            aria-label={label}
          />
        </li>
      ))}
    </ul>
  )
}
