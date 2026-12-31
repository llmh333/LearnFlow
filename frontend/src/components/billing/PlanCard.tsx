import { CrownOutlined } from '@ant-design/icons'
import { Flex } from 'antd'
import { usePlan } from '@/hooks/useBilling'
import { AskProButton } from './AskProButton'

/** The learner's plan on "Me"; hidden while plans do not apply to them. */
export function PlanCard() {
  const { data: plan } = usePlan()
  if (!plan || (!plan.limited && !plan.proUntil)) return null
  return (
    <Flex
      align="center"
      justify="space-between"
      gap={12}
      wrap
      className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900"
    >
      <span className="text-base font-bold text-slate-800 dark:text-slate-100">
        <CrownOutlined className="mr-2 text-amber-500" />
        {plan.proUntil
          ? `Gói Pro, dùng tới ${new Date(plan.proUntil).toLocaleDateString('vi')}`
          : 'Gói miễn phí'}
      </span>
      {!plan.proUntil && <AskProButton />}
    </Flex>
  )
}
