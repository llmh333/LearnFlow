import { Flex, Progress } from 'antd'
import { ThunderboltFilled } from '@ant-design/icons'
import { useAiUsage } from '@/hooks/useAiTutor'

/** How many of today's AI requests are used, e.g. "5 / 20" (D8). Hidden when it can't be loaded. */
export function AiUsageMeter() {
  const { data, isError } = useAiUsage()
  if (isError) return null

  const left = data ? Math.max(0, data.limit - data.used) : null
  const low = data !== undefined && data.used >= data.limit * 0.8

  return (
    <Flex vertical gap={2} className="w-full sm:w-52" data-testid="ai-usage-meter">
      <Flex align="center" justify="space-between" gap={8} className="text-xs font-bold">
        <span className="text-slate-600 dark:text-slate-300">
          <ThunderboltFilled className="mr-1 text-amber-500" />
          Lượt AI hôm nay
        </span>
        <span className="text-sm font-black text-slate-900 dark:text-white">
          {data ? `${data.used} / ${data.limit}` : '–'}
        </span>
      </Flex>
      <Progress
        percent={data ? Math.min(100, (data.used / data.limit) * 100) : 0}
        showInfo={false}
        strokeColor={left === 0 ? '#ff4b4b' : low ? '#ffc800' : '#58cc02'}
        aria-label={data ? `Đã dùng ${data.used} trên ${data.limit} lượt AI hôm nay` : 'Đang tải'}
      />
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        {left === null
          ? 'Đang tải…'
          : left === 0
            ? 'Hết lượt. Có lại lúc 0 giờ'
            : `Còn ${left} lượt`}
      </span>
    </Flex>
  )
}
