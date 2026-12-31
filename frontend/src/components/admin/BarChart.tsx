import { Flex, Tooltip } from 'antd'
import { axisTicks } from '@/lib/adminFormat'

export interface Bar {
  label: string
  value: number
}

interface BarChartProps {
  bars: Bar[]
  /** A value in full, for the tooltip and the table. */
  format: (n: number) => string
  /** A value on the axis; `format` by default. */
  formatTick?: (n: number) => string
}

/** One series over time, as tall as its panel. Hover shows a value; the table holds them all. */
export function BarChart({ bars, format, formatTick = format }: BarChartProps) {
  const ticks = axisTicks(Math.max(...bars.map((bar) => bar.value)))
  const top = ticks.at(-1)!
  // About six dates fit on a phone; counted from the end so the latest always has its own.
  const labelEvery = Math.ceil(bars.length / 6)

  return (
    <div className="flex flex-1 flex-col">
      <Flex
        gap={10}
        aria-hidden="true"
        className="flex-1 text-xs text-slate-600 dark:text-slate-300"
      >
        <div className="relative mb-6 w-9 shrink-0 text-right tabular-nums">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <Flex vertical className="min-w-0 flex-1">
          <div className="relative min-h-64 flex-1">
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-slate-200 dark:border-[#2B3940]"
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
            <Flex className="absolute inset-0">
              {bars.map((bar) => (
                <Tooltip key={bar.label} title={`${bar.label}: ${format(bar.value)}`}>
                  <Flex
                    align="end"
                    justify="center"
                    className="h-full min-w-0 flex-1 px-px hover:bg-slate-500/10"
                  >
                    <div
                      className="w-full max-w-4 rounded-t bg-play-green-shadow dark:bg-play-green"
                      style={{ height: `${(bar.value / top) * 100}%` }}
                    />
                  </Flex>
                </Tooltip>
              ))}
            </Flex>
          </div>
          <Flex className="mt-2 h-4">
            {bars.map((bar, i) => (
              <div key={bar.label} className="relative min-w-0 flex-1">
                {(bars.length - 1 - i) % labelEvery === 0 && (
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                    {bar.label}
                  </span>
                )}
              </div>
            ))}
          </Flex>
        </Flex>
      </Flex>
      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer text-slate-600 dark:text-slate-300">
          Xem dạng bảng
        </summary>
        <div className="mt-2 max-h-56 max-w-xs overflow-y-auto">
          <table className="w-full tabular-nums">
            <tbody>
              {bars.map((bar) => (
                <tr key={bar.label}>
                  <th scope="row" className="py-1 text-left font-normal">
                    {bar.label}
                  </th>
                  <td className="pr-3 text-right">{format(bar.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
