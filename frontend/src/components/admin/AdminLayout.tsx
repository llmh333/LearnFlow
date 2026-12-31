import {
  BarChartOutlined,
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { Button, ConfigProvider, Flex, Result, Spin } from 'antd'
import { useEffect } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router-dom'
import { ApiError, refreshSession } from '@/api/client'
import { Flowy } from '@/assets'
import { AdminLogin } from '@/components/admin/AdminLogin'
import { useAdminStats } from '@/hooks/useAdmin'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'

const NAV = [
  { to: '/', label: 'Tổng quan', icon: <BarChartOutlined /> },
  { to: '/users', label: 'Người dùng', icon: <TeamOutlined /> },
]

const SIDE_ITEM =
  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors'

/** Restores the session, or asks to sign in, before any admin page is drawn. */
export function AdminLayout() {
  const status = useAuthStore((state) => state.status)
  const isDark = useUiStore((state) => state.theme === 'dark')

  useEffect(() => {
    if (status === 'unknown') void refreshSession()
  }, [status])

  return (
    // Calmer corners than the learners' app, and tables on the same surface as the panels.
    <ConfigProvider
      theme={{
        token: {
          borderRadius: 8,
          ...(isDark && { colorBgContainer: '#1b272c', colorBgLayout: '#0d171b' }),
        },
      }}
    >
      {status === 'unknown' && <Loading />}
      {status === 'anonymous' && <AdminLogin />}
      {status === 'authenticated' && <SignedIn />}
    </ConfigProvider>
  )
}

function Loading() {
  return (
    <Flex role="status" align="center" justify="center" className="min-h-screen">
      <Spin size="large" aria-label="Đang tải" />
    </Flex>
  )
}

function SignedIn() {
  const { user, logout } = useAuth()
  // The server decides who is an admin; any admin call tells.
  const { error, isPending } = useAdminStats()

  if (isPending) return <Loading />
  if (error instanceof ApiError && error.status === 403) {
    return (
      <Result
        status="403"
        title="Tài khoản này không có quyền quản trị"
        subTitle={user?.email}
        extra={
          <Button type="primary" onClick={() => void logout()}>
            Đăng nhập tài khoản khác
          </Button>
        }
      />
    )
  }

  return (
    <div className="lg:flex">
      <ScrollRestoration />
      <Sidebar email={user?.email} onLogout={() => void logout()} />
      <main className="min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-[90rem]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

/** A bar on top of the page on phones, a column beside it on wide screens. */
function Sidebar({ email, onLogout }: { email?: string; onLogout: () => void }) {
  const isDark = useUiStore((state) => state.theme === 'dark')
  const toggleTheme = useUiStore((state) => state.toggleTheme)
  const themeLabel = isDark ? 'Nền sáng' : 'Nền tối'
  const quiet = cn(SIDE_ITEM, 'text-slate-300 hover:bg-white/10 hover:text-white')

  return (
    <header className="flex items-center gap-1 border-[#2B3940] bg-surface-dark-bg p-2 text-white max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-r lg:p-4">
      <Flex align="center" gap={12} className="max-lg:hidden lg:mb-6 lg:px-2">
        <Flowy size={36} />
        <span className="text-base leading-tight font-bold">LearnFlow quản trị</span>
      </Flex>
      <nav aria-label="Trang quản trị" className="flex gap-1 lg:flex-col">
        {NAV.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => (isActive ? cn(SIDE_ITEM, 'bg-white/15') : quiet)}
          >
            <span className="text-lg leading-none max-lg:hidden">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="ml-auto flex lg:mt-auto lg:ml-0 lg:flex-col lg:gap-1">
        <p className="mb-1 truncate px-3 text-sm text-slate-300 max-lg:hidden" title={email}>
          {email}
        </p>
        <button type="button" aria-label={themeLabel} onClick={toggleTheme} className={quiet}>
          <span className="text-lg leading-none">
            {isDark ? <SunOutlined /> : <MoonOutlined />}
          </span>
          <span className="max-lg:hidden">{themeLabel}</span>
        </button>
        <button type="button" aria-label="Đăng xuất" onClick={onLogout} className={quiet}>
          <LogoutOutlined className="text-lg leading-none" />
          <span className="max-lg:hidden">Đăng xuất</span>
        </button>
      </div>
    </header>
  )
}
