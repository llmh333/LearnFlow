import { Flex, Tooltip } from 'antd'

export interface Bar {
  label: string
  value: number
}

/** One series over time. Hover shows a value; the table below holds them all. */
export function BarChart({ bars, format }: { bars: Bar[]; format: (n: number) => string }) {
  const max = Math.max(...bars.map((bar) => bar.value))
  return (
    <div>
      <div aria-hidden="true">
        <div className="mb-1 text-xs text-slate-600 dark:text-slate-300">
          {max > 0 ? `Cao nhất ${format(max)}` : 'Chưa có dữ liệu'}
        </div>
        <Flex gap={2} className="h-28 border-b border-slate-300 dark:border-slate-600">
          {bars.map((bar) => (
            <Tooltip key={bar.label} title={`${bar.label}: ${format(bar.value)}`}>
              <Flex align="end" className="group h-full min-w-0 flex-1">
                <div
                  className="w-full rounded-t bg-sky-600 group-hover:bg-sky-800 dark:bg-sky-400 dark:group-hover:bg-sky-200"
                  style={{ height: max > 0 ? `${(bar.value / max) * 100}%` : 0 }}
                />
              </Flex>
            </Tooltip>
          ))}
        </Flex>
        <Flex justify="space-between" className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          <span>{bars[0]?.label}</span>
          <span>{bars.at(-1)?.label}</span>
        </Flex>
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-slate-600 dark:text-slate-300">Xem số liệu</summary>
        <div className="mt-2 max-h-48 overflow-y-auto">
          <table className="w-full tabular-nums">
            <tbody>
              {bars.map((bar) => (
                <tr key={bar.label}>
                  <th scope="row" className="py-0.5 text-left font-normal">
                    {bar.label}
                  </th>
                  <td className="text-right">{format(bar.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
