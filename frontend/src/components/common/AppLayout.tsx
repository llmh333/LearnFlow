import { useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Avatar, Button, Drawer, Flex, Progress, Tooltip } from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  FireFilled,
  LogoutOutlined,
  MenuOutlined,
  SettingOutlined,
  ThunderboltFilled,
  TrophyFilled,
} from '@ant-design/icons'
import { Flowy, QuestTargetBadge, StreakFlameBadge } from '@/assets'
import { ProfileDialog } from '@/components/account/ProfileDialog'
import { ConfirmModal } from '@/components/common/ConfirmModal'
import { CourseSwitcher } from '@/components/common/CourseSwitcher'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { FeedbackButton } from '@/components/feedback/FeedbackButton'
import { cn } from '@/lib/cn'
import { useProfile } from '@/hooks/useAccount'
import { useAuth } from '@/hooks/useAuth'
import { useHealth } from '@/hooks/useHealth'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { useLearnerProgress, useToday } from '@/hooks/useLearning'
import { isMockAvailable, isMockMode, setMockMode } from '@/mock'
import { useUiStore } from '@/stores/uiStore'

const NAV_ITEMS = [
  { to: '/today', label: 'Hôm nay', emoji: '🏠' },
  { to: '/courses', label: 'Lộ trình', emoji: '🗺️' },
  { to: '/review', label: 'Ôn tập', emoji: '🔁' },
  { to: '/practice', label: 'Luyện tập', emoji: '🎯' },
  { to: '/vocabulary', label: 'Từ vựng', emoji: '📖' },
  { to: '/grammar', label: 'Ngữ pháp', emoji: '📘' },
  { to: '/ai-tutor', label: 'AI Tutor', emoji: '💬' },
  { to: '/me', label: 'Tôi và tiến độ', emoji: '🏆' },
]

const WEEKDAY_LETTERS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

/** Day letter of an ISO date (`2026-12-09`), read as a calendar date with no time zone shift. */
function weekdayLetter(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return WEEKDAY_LETTERS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
}

/**
 * The open page, started afresh when the study language changes: a page kept open would still hold
 * the card, filter or answers of the previous language.
 */
function PageOutlet() {
  const { code } = useStudyLanguage()
  const [language, setLanguage] = useState(code)
  const [switches, setSwitches] = useState(0)
  if (code !== language) {
    setLanguage(code)
    // The code is empty until the profile has loaded, which is not a switch.
    if (language) setSwitches(switches + 1)
  }
  return <Outlet key={switches} />
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { data: profile, isLoading: isProfileLoading } = useProfile()
  const isOnboarded = useUiStore((state) => state.isOnboarded)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mockActive, setMockActive] = useState(() => isMockMode())
  const health = useHealth(!mockActive)
  const today = useToday()
  const progress = useLearnerProgress()
  const { pathname } = useLocation()

  // If newly registered user has not completed onboarding, redirect to onboarding wizard
  if (!isProfileLoading && profile && profile.onboardedAt === null && !isOnboarded) {
    return <Navigate to="/onboarding" replace />
  }

  function toggleMockMode() {
    const next = !mockActive
    setMockMode(next)
    setMockActive(next)
    window.location.reload()
  }

  const streak = today.data?.streak ?? progress.data?.streak
  // Today shows the streak large; repeating it in the header there showed it twice.
  const showStreakPill = pathname !== '/today'
  const steps = today.data?.steps ?? []
  const stepsDone = steps.filter((step) => step.done).length
  const lastWeek = progress.data?.lastWeek ?? []
  const currentCourse =
    progress.data?.courses.find((course) => course.key === today.data?.courseKey) ??
    progress.data?.courses[0]
  const coursePercent = currentCourse?.lessonsTotal
    ? Math.round((currentCourse.lessonsDone / currentCourse.lessonsTotal) * 100)
    : 0
  const userInitial =
    user?.displayName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'

  return (
    <div className="min-h-screen bg-[#F7F9FA] text-[#374151] dark:bg-[#131F24] dark:text-[#E5E7EB]">
      {/* Top Gaming HUD Bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b-2 border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-md dark:border-[#2B3940] dark:bg-[#1B272C]/95">
        {/* Left: Brand Logo & Mascot */}
        <Flex align="center" gap={12}>
          <NavLink to="/today" className="group flex items-center gap-2.5 select-none">
            <Flex
              align="center"
              justify="center"
              className="h-11 w-11 rounded-2xl bg-white dark:bg-[#1B272C] border-2 border-b-4 border-slate-200 dark:border-[#2B3940] shadow-sm transition-transform group-hover:scale-105 active:scale-95"
            >
              <Flowy size={32} />
            </Flex>
            <div>
              <Flex align="center" gap={4}>
                <span className="text-xl font-black tracking-tight text-slate-800 dark:text-white">
                  LearnFlow
                </span>
                <span className="h-2 w-2 rounded-full bg-[#58CC02]" />
              </Flex>
              <p className="text-[11px] font-extrabold tracking-wide text-[#58CC02] uppercase">
                EN • 中文 • 日本語
              </p>
            </div>
          </NavLink>
        </Flex>

        {/* Center: Language & Stats HUD */}
        <div className="hidden sm:flex items-center gap-2.5">
          {/* Target Language & Level Switcher */}
          <CourseSwitcher />

          {/* Streak Flame Pill with Ant Design Tooltip */}
          {streak && showStreakPill && (
            <Tooltip
              title={
                streak.studiedToday
                  ? 'Hôm nay bạn đã giữ được chuỗi ngày học!'
                  : 'Học hôm nay để giữ chuỗi ngày học'
              }
            >
              <Flex
                align="center"
                gap={6}
                aria-label={`Chuỗi ${streak.current} ngày`}
                className={cn(
                  'rounded-2xl border-2 px-3 py-1.5 text-xs font-black',
                  streak.studiedToday
                    ? 'border-amber-200 bg-[#FFF5CC] text-[#A16800] dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-500 dark:border-[#2B3940] dark:bg-[#1A262C] dark:text-slate-400',
                )}
              >
                <FireFilled
                  className={cn(
                    'text-sm',
                    streak.studiedToday ? 'text-amber-500' : 'text-slate-300',
                  )}
                />
                <span>{streak.current} ngày</span>
              </Flex>
            </Tooltip>
          )}

          {/* Mock / Live Backend Status Pill: a development aid, never shown in production */}
          {!isMockAvailable() ? null : mockActive ? (
            <Flex
              align="center"
              gap={6}
              className="rounded-2xl border-2 border-emerald-200 bg-[#D7FFB8] px-3 py-1 text-xs font-bold text-[#347800] dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <span className="h-2 w-2 rounded-full bg-[#58CC02] animate-pulse" />
              <span>Dữ liệu giả</span>
              <button
                type="button"
                onClick={toggleMockMode}
                className="ml-1 text-[10px] font-extrabold underline opacity-80 hover:opacity-100 cursor-pointer"
                title="Chuyển sang máy chủ thật"
              >
                Tắt
              </button>
            </Flex>
          ) : (
            <Flex
              align="center"
              gap={6}
              className="rounded-2xl border-2 border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 dark:border-[#2B3940] dark:bg-[#1A262C] dark:text-slate-300"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  health.data?.status === 'UP' ? 'bg-[#58CC02] animate-pulse' : 'bg-amber-400',
                )}
              />
              <span>{health.data?.status === 'UP' ? 'Live API 🟢' : 'Connecting API…'}</span>
            </Flex>
          )}
        </div>

        {/* Right: Actions, Theme & Profile */}
        <Flex align="center" gap={8}>
          <FeedbackButton />
          <ThemeToggle />

          {/* Profile Trigger Button with Ant Design Avatar */}
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all dark:border-[#2B3940] dark:bg-[#1B272C] dark:text-slate-200 cursor-pointer select-none"
            title="Cài đặt học tập"
          >
            <Avatar size={26} style={{ backgroundColor: '#1CB0F6', fontWeight: 800, fontSize: 12 }}>
              {userInitial}
            </Avatar>
            <span className="hidden md:inline font-bold max-w-[110px] truncate">
              {user?.displayName || 'Người học'}
            </span>
            <SettingOutlined className="!hidden text-slate-400 sm:!inline-flex" />
          </button>

          {/* Logout Button */}
          <Button
            type="text"
            danger
            onClick={() => setLogoutConfirmOpen(true)}
            icon={<LogoutOutlined />}
            className="hidden sm:inline-flex !rounded-xl !border-2 !border-slate-200 !h-9 text-xs font-bold dark:!border-[#2B3940]"
            title="Đăng xuất"
          />

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Mở hoặc đóng menu"
            className="rounded-2xl border-2 border-slate-200 p-2 text-slate-600 hover:bg-slate-100 sm:hidden dark:border-[#2B3940] dark:text-slate-300 dark:hover:bg-[#1B272C]"
          >
            {mobileMenuOpen ? <CloseOutlined /> : <MenuOutlined />}
          </button>
        </Flex>
      </header>

      {/* Main 3-Column Learning Playground */}
      <Flex gap={24} className="mx-auto max-w-[1536px] p-4 sm:p-6 lg:p-8">
        {/* Column 1: Left Navigation Rail (Desktop) */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-6">
          <nav className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-extrabold transition-all duration-100 select-none cursor-pointer border-2 border-b-4',
                    isActive
                      ? 'border-[#46A302] bg-[#58CC02] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:border-b-2 active:translate-y-[2px] dark:border-[#2B3940] dark:bg-[#1B272C] dark:text-slate-200 dark:hover:bg-[#223238]',
                  )
                }
              >
                {() => (
                  <Flex align="center" gap={12}>
                    <span className="text-lg transition-transform group-hover:scale-110">
                      {item.emoji}
                    </span>
                    <span>{item.label}</span>
                  </Flex>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Cheerful Mascot Motivational Card */}
          <div className="rounded-3xl border-2 border-b-4 border-amber-200 bg-[#FFF5CC] p-4 text-[#A16800] dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200 shadow-xs">
            <Flex align="center" gap={8} className="mb-2">
              <Flowy size={32} className="animate-bounce-playful" />
              <span className="text-xs font-black uppercase tracking-wider">Flowy nhắn bạn</span>
            </Flex>
            <p className="text-xs leading-relaxed font-bold">
              Học ít mà đều tốt hơn học dồn. Hôm nay bạn dành 10 phút nhé.
            </p>
          </div>
        </aside>

        {/* Column 2: Center Main Workspace Outlet */}
        <main className="min-w-0 flex-1">
          <PageOutlet />
        </main>

        {/* Column 3: Right Quests & Daily Activity Rail (Visible on xl screens) */}
        <aside className="hidden xl:flex w-72 shrink-0 flex-col gap-5">
          {/* Daily Quests Board: today's plan (D31) */}
          <div className="rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-5 dark:border-[#2B3940] dark:bg-[#1B272C] shadow-xs">
            <Flex align="center" justify="space-between" className="mb-3">
              <Flex align="center" gap={8}>
                <QuestTargetBadge size={22} />
                <h3 className="font-black text-slate-800 dark:text-white text-sm">Việc hôm nay</h3>
              </Flex>
              <span className="text-xs font-bold text-[#58CC02]">
                {stepsDone} / {steps.length} xong
              </span>
            </Flex>

            <Progress
              percent={steps.length ? Math.round((stepsDone / steps.length) * 100) : 0}
              strokeColor="#58CC02"
              showInfo={false}
              className="!mb-3"
            />

            <div className="space-y-3">
              {steps.length === 0 && (
                <p className="text-xs text-slate-400">
                  {today.isLoading ? 'Đang tải kế hoạch…' : 'Hôm nay chưa có việc nào.'}
                </p>
              )}
              {steps.map((step, index) => (
                <NavLink
                  key={`${step.kind}-${step.lessonKey ?? index}`}
                  to={step.kind === 'REVIEW' ? '/review' : '/today'}
                  className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-[#131F24] border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <Flex
                    align="center"
                    justify="center"
                    className={cn(
                      'h-8 w-8 shrink-0 rounded-xl text-white',
                      step.done ? 'bg-[#58CC02]' : 'bg-[#1CB0F6]',
                    )}
                  >
                    {step.done ? <CheckOutlined /> : <ThunderboltFilled />}
                  </Flex>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {step.title}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {step.done
                        ? 'Đã xong hôm nay'
                        : step.kind === 'REVIEW'
                          ? `${step.cardCount} thẻ cần ôn`
                          : 'Bài tiếp theo'}
                    </p>
                  </div>
                </NavLink>
              ))}
            </div>
          </div>

          {/* Weekly Habit Tracker */}
          <div className="rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-5 dark:border-[#2B3940] dark:bg-[#1B272C] shadow-xs">
            <Flex align="center" gap={8} className="mb-3">
              <StreakFlameBadge size={22} />
              <h3 className="font-black text-slate-800 dark:text-white text-sm">Tuần này</h3>
            </Flex>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {lastWeek.map((day, index) => {
                const d = {
                  label: weekdayLetter(day.date),
                  done: day.studied,
                  current: index === lastWeek.length - 1 && !day.studied,
                }
                return (
                  <Flex key={day.date} vertical align="center" gap={4}>
                    <span className="text-[11px] font-bold text-slate-400">{d.label}</span>
                    <div
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-xl font-black text-xs transition-transform',
                        d.done
                          ? 'bg-[#FF9600] text-white border-b-2 border-[#D97706]'
                          : d.current
                            ? 'border-2 border-dashed border-[#FF9600] text-[#FF9600]'
                            : 'bg-slate-100 text-slate-300 dark:bg-slate-800 dark:text-slate-600',
                      )}
                    >
                      {d.done ? '✓' : ''}
                    </div>
                  </Flex>
                )
              })}
            </div>
          </div>

          {/* Language Progress Milestone */}
          <div className="rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-5 dark:border-[#2B3940] dark:bg-[#1B272C] shadow-xs">
            <Flex align="center" justify="space-between" className="mb-2">
              <Flex align="center" gap={8}>
                <TrophyFilled className="text-amber-500 text-base" />
                <h3 className="font-black text-slate-800 dark:text-white text-sm truncate">
                  {currentCourse ? currentCourse.title : 'Lộ trình của bạn'}
                </h3>
              </Flex>
              <NavLink
                to="/courses"
                className="shrink-0 text-[11px] font-bold text-[#1CB0F6] hover:underline"
              >
                Mở lộ trình
              </NavLink>
            </Flex>
            <p className="text-xs text-slate-500 mb-3">
              {currentCourse
                ? `Xong ${currentCourse.lessonsDone} trên ${currentCourse.lessonsTotal} bài`
                : 'Học xong một bài là tiến độ hiện ở đây.'}
            </p>
            <Progress
              percent={coursePercent}
              strokeColor={{ '0%': '#58CC02', '100%': '#1CB0F6' }}
              showInfo={false}
              className="!mb-1"
            />
            <Flex justify="space-between" className="text-[11px] font-bold text-slate-400 mt-1.5">
              <span>Đã học</span>
              <span className="text-[#58CC02]">{coursePercent}%</span>
            </Flex>
          </div>
        </aside>
      </Flex>

      {/* Mobile Ant Design Drawer Navigation */}
      <Drawer
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={
          <Flex align="center" gap={8} className="font-black text-lg">
            <Flowy size={28} />
            <span>LearnFlow</span>
          </Flex>
        }
        className="dark:!bg-[#1B272C]"
      >
        <Flex vertical gap={16}>
          <CourseSwitcher className="w-full" onNavigate={() => setMobileMenuOpen(false)} />

          <nav className="flex flex-col gap-2 my-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-extrabold border-2 border-b-4',
                    isActive
                      ? 'border-[#46A302] bg-[#58CC02] text-white'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-[#2B3940] dark:bg-[#131F24] dark:text-slate-200',
                  )
                }
              >
                <Flex align="center" gap={10}>
                  <span>{item.emoji}</span>
                  <span>{item.label}</span>
                </Flex>
              </NavLink>
            ))}
          </nav>

          <Button
            type="primary"
            danger
            size="large"
            icon={<LogoutOutlined />}
            onClick={() => {
              setMobileMenuOpen(false)
              setLogoutConfirmOpen(true)
            }}
            className="w-full !rounded-2xl font-bold"
          >
            Đăng xuất
          </Button>
        </Flex>
      </Drawer>

      {/* Logout Confirmation Dialog */}
      <ConfirmModal
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false)
          void logout()
        }}
        title="Xác nhận đăng xuất"
        description="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản LearnFlow không?"
        confirmText="Đăng xuất"
        cancelText="Hủy bỏ"
        variant="danger"
        icon="logout"
      />

      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  )
}
