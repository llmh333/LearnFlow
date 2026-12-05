import { useState } from 'react'
import { Navigate, NavLink, Outlet } from 'react-router-dom'
import { Flex, Tooltip } from 'antd'
import { FireFilled } from '@ant-design/icons'
import { Flowy } from '@/assets'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { MainNav } from '@/components/layout/MainNav'
import { useProfile } from '@/hooks/useAccount'
import { useToday } from '@/hooks/useLearning'
import { isMockMode, setMockMode } from '@/mock'
import { useUiStore } from '@/stores/uiStore'
import { cn } from '@/lib/cn'

/**
 * Shell of the signed-in app: a slim header (brand, real streak, theme), the main navigation
 * (D33) and the page. Profile, settings and log-out live on the "Me" page.
 */
export function AppLayout() {
  const { data: profile, isLoading: isProfileLoading } = useProfile()
  const isOnboarded = useUiStore((state) => state.isOnboarded)
  const [mockActive, setMockActive] = useState(() => isMockMode())
  const today = useToday()

  // A newly registered user goes through onboarding first.
  if (!isProfileLoading && profile && profile.onboardedAt === null && !isOnboarded) {
    return <Navigate to="/onboarding" replace />
  }

  function toggleMockMode() {
    const next = !mockActive
    setMockMode(next)
    setMockActive(next)
    window.location.reload()
  }

  const streak = today.data?.streak

  return (
    <div className="min-h-screen bg-[#F7F9FA] text-[#374151] dark:bg-[#131F24] dark:text-[#E5E7EB]">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b-2 border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6 dark:border-[#2B3940] dark:bg-[#1B272C]/95">
        <NavLink to="/today" className="flex items-center gap-2 select-none">
          <Flowy size={30} />
          <span className="text-lg font-black tracking-tight text-slate-800 dark:text-white">
            LearnFlow
          </span>
        </NavLink>
        <Flex align="center" gap={8}>
          {mockActive && (
            <button
              type="button"
              onClick={toggleMockMode}
              className="rounded-xl border-2 border-emerald-200 bg-[#D7FFB8] px-2 py-0.5 text-[11px] font-bold text-[#347800] dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              title="Switch to the real backend"
            >
              Mock data
            </button>
          )}
          {streak && (
            <Tooltip title={streak.studiedToday ? 'Streak kept today' : 'Study today to keep it'}>
              <Flex
                align="center"
                gap={4}
                aria-label={`${streak.current} day streak`}
                className={cn(
                  'rounded-xl border-2 px-2.5 py-0.5 text-xs font-black',
                  streak.studiedToday
                    ? 'border-amber-200 bg-[#FFF5CC] text-[#A16800] dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-400 dark:border-[#2B3940] dark:bg-[#1A262C]',
                )}
              >
                <FireFilled />
                <span>{streak.current}</span>
              </Flex>
            </Tooltip>
          )}
          <ThemeToggle />
        </Flex>
      </header>

      <Flex gap={24} className="mx-auto max-w-5xl p-0 md:p-6">
        <MainNav />
        <main className="min-w-0 flex-1 pb-20 md:pb-0">
          <Outlet />
        </main>
      </Flex>
    </div>
  )
}
