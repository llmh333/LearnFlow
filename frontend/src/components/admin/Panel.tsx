import { Flex } from 'antd'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const SURFACE =
  'rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#2B3940] dark:bg-surface-dark-card'

/** A titled area of the admin site; `aside` sits at the right of the title. */
export function Panel({
  title,
  note,
  aside,
  className,
  children,
}: {
  title: string
  note?: string
  aside?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn(SURFACE, 'min-w-0 p-5', className)}>
      <Flex align="center" justify="space-between" gap="8px 16px" wrap className="mb-5">
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          {note && <p className="text-sm text-slate-600 dark:text-slate-300">{note}</p>}
        </div>
        {aside}
      </Flex>
      {children}
    </section>
  )
}
