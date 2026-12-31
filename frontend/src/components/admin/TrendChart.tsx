import { Flex, Tooltip } from 'antd'
import { TONES, type Tone } from '@/components/admin/tones'
import { axisTicks } from '@/lib/adminFormat'
import { cn } from '@/lib/cn'

export interface Point {
  label: string
  value: number
}

interface TrendChartProps {
  points: Point[]
  tone: Tone
  /** `area` for a running total, `bar` for an amount per day or month. */
  kind: 'area' | 'bar'
  /** A value in full, for the tooltip and the table. */
  format: (n: number) => string
  /** A value on the axis; `format` by default. */
  formatTick?: (n: number) => string
  /** Shown in place of the chart when every value is 0. */
  empty: string
}

/** One series over time. Hover shows a value; screen readers get a table. */
export function TrendChart({
  points,
  tone,
  kind,
  format,
  formatTick = format,
  empty,
}: TrendChartProps) {
  const max = Math.max(...points.map((point) => point.value))
  if (max === 0) {
    return (
      <Flex
        align="center"
        justify="center"
        className="h-64 rounded-lg bg-slate-50 px-6 text-center text-sm text-slate-600 dark:bg-white/5 dark:text-slate-300"
      >
        {empty}
      </Flex>
    )
  }

  // With a handful of people, one of them must not fill the whole chart.
  const ticks = axisTicks(Math.max(max, 4))
  const top = ticks.at(-1)!
  const height = (value: number) => (value / top) * 100
  // About six dates fit on a phone; counted from the end so the latest always has its own.
  const labelEvery = Math.ceil(points.length / 6)
  const line = points.map(({ value }, i) => `${i + 0.5},${100 - height(value)}`).join(' ')

  return (
    <>
      <Flex gap={10} aria-hidden="true" className="text-xs text-slate-600 dark:text-slate-300">
        <div className="relative h-64 w-9 shrink-0 text-right tabular-nums">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${height(tick)}%` }}
            >
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className={cn('relative h-64', TONES[tone].mark)}>
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-slate-200 dark:border-[#2B3940]"
                style={{ bottom: `${height(tick)}%` }}
              />
            ))}
            {kind === 'area' && (
              <svg
                viewBox={`0 0 ${points.length} 100`}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible"
              >
                <polygon
                  points={`0.5,100 ${line} ${points.length - 0.5},100`}
                  className="fill-current opacity-10"
                />
                <polyline
                  points={line}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
            <Flex className="absolute inset-0">
              {points.map(({ label, value }) => (
                <Tooltip key={label} title={`${label}: ${format(value)}`}>
                  <div className="group relative h-full min-w-0 flex-1 hover:bg-slate-500/10">
                    {kind === 'bar' ? (
                      <div
                        className="absolute bottom-0 left-1/2 w-3/5 max-w-7 -translate-x-1/2 rounded-t bg-current"
                        style={{ height: `${height(value)}%` }}
                      />
                    ) : (
                      <div
                        className="absolute left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-current opacity-0 ring-2 ring-white group-hover:opacity-100 dark:ring-surface-dark-card"
                        style={{ bottom: `${height(value)}%` }}
                      />
                    )}
                  </div>
                </Tooltip>
              ))}
            </Flex>
          </div>
          <Flex className="mt-2 h-4">
            {points.map(({ label }, i) => (
              <div key={label} className="relative min-w-0 flex-1">
                {(points.length - 1 - i) % labelEvery === 0 && (
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                    {label}
                  </span>
                )}
              </div>
            ))}
          </Flex>
        </div>
      </Flex>
      <div className="sr-only">
        <table>
          <tbody>
            {points.map(({ label, value }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{format(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
