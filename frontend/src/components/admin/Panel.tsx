import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A titled box of the admin site. */
export function Panel({
  title,
  className,
  children,
}: {
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={cn(
        'min-w-0 rounded-2xl border border-slate-200 bg-white dark:border-[#2B3940] p-4 dark:bg-surface-dark-card',
        className,
      )}
    >
      <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-200">{title}</h2>
      {children}
    </section>
  )
}
