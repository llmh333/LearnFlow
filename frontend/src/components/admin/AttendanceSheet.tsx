import { Flex } from 'antd'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { day, daysAgo } from '@/lib/adminFormat'
import type { AdminStats } from '@/types/domain'

const ROW = 'grid gap-x-6 gap-y-2 md:grid-cols-[13rem_minmax(0,1fr)_7rem] md:items-center'

/** Who studied on which day, like a class register: a row per learner, a square per day. */
export function AttendanceSheet({ learners, days }: Pick<AdminStats, 'learners' | 'days'>) {
  if (learners.length === 0) {
    return <p className="text-sm">Chưa ai học trong 30 ngày qua.</p>
  }
  return (
    <>
      <div aria-hidden="true" className={cn(ROW, 'mb-2 max-md:hidden')}>
        <Flex gap={3} className="col-start-2 text-xs text-slate-600 dark:text-slate-300">
          {days.map(({ date }, i) => (
            <span
              key={date}
              className={cn(
                'min-w-0 flex-1 text-center tabular-nums',
                i === days.length - 1 && 'font-bold text-slate-900 dark:text-white',
              )}
            >
              {Number(date.slice(8))}
            </span>
          ))}
        </Flex>
      </div>
      <ul className="space-y-5 md:space-y-3">
        {learners.map((learner) => {
          const studied = new Set(learner.studiedOn)
          const last = daysAgo(learner.studiedOn.at(-1)!)
          return (
            <li key={learner.id} className={ROW}>
              <Link
                to={`/users?q=${encodeURIComponent(learner.email)}`}
                className="min-w-0 text-slate-900! hover:underline dark:text-white!"
              >
                <span className="block truncate text-sm font-bold">{learner.displayName}</span>
                <span className="block truncate text-xs text-slate-600 dark:text-slate-300">
                  {learner.email}
                </span>
              </Link>
              <Flex
                gap={3}
                role="img"
                aria-label={`Học ${studied.size} trong 30 ngày, gần nhất: ${last}`}
              >
                {days.map(({ date }) => (
                  <span
                    key={date}
                    title={`${day(date)}: ${studied.has(date) ? 'có học' : 'không học'}`}
                    className={cn(
                      'h-6 min-w-0 flex-1 rounded-xs md:rounded-sm',
                      studied.has(date)
                        ? 'bg-play-green-shadow dark:bg-play-green'
                        : 'bg-slate-100 dark:bg-white/5',
                    )}
                  />
                ))}
              </Flex>
              <div className="text-sm max-md:flex max-md:gap-2">
                <span className="block font-bold">{studied.size} ngày</span>
                <span className="block text-slate-600 dark:text-slate-300">{last}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
