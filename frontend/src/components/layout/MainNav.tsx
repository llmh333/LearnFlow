import { NavLink } from 'react-router-dom'
import { CompassOutlined, HomeOutlined, SyncOutlined, UserOutlined } from '@ant-design/icons'
import { cn } from '@/lib/cn'

/** The four main sections (D33); everything else is reached from "Me". */
const MAIN_NAV = [
  { to: '/today', label: 'Today', icon: HomeOutlined },
  { to: '/courses', label: 'Path', icon: CompassOutlined },
  { to: '/review', label: 'Review', icon: SyncOutlined },
  { to: '/me', label: 'Me', icon: UserOutlined },
] as const

/**
 * Main navigation: a bottom tab bar under 768px, a left rail from 768px up (D33). Both render the
 * same four links; CSS shows one or the other.
 */
export function MainNav() {
  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t-2 border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-[#2B3940] dark:bg-[#1B272C]/95"
      >
        {MAIN_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-bold',
                isActive ? 'text-[#1CB0F6]' : 'text-slate-500 dark:text-slate-400',
              )
            }
          >
            <Icon className="text-xl" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <nav aria-label="Main" className="hidden w-56 shrink-0 flex-col gap-2 md:flex">
        {MAIN_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-extrabold uppercase tracking-wide',
                isActive
                  ? 'border-sky-300 bg-sky-50 text-[#1CB0F6] dark:border-sky-800 dark:bg-sky-950/40'
                  : 'border-transparent text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1B272C]',
              )
            }
          >
            <Icon className="text-lg" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}
