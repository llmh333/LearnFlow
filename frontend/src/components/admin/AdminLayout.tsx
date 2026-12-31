import {
  DashboardOutlined,
  LogoutOutlined,
  MoonOutlined,
  ReadOutlined,
  SunOutlined,
  TeamOutlined,
  WalletOutlined,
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
  { to: '/', label: 'Tổng quan', icon: <DashboardOutlined /> },
  { to: '/users', label: 'Người dùng', icon: <TeamOutlined /> },
  { to: '/revenue', label: 'Doanh thu', icon: <WalletOutlined /> },
  { to: '/learning', label: 'Học tập', icon: <ReadOutlined /> },
]

const ITEM =
  'flex cursor-pointer items-center rounded-lg text-sm font-semibold transition-colors duration-150'
const QUIET =
  'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
const CURRENT = 'bg-[#15803d] text-white'

/** Restores the session, or asks to sign in, before any admin page is drawn. */
export function AdminLayout() {
  const status = useAuthStore((state) => state.status)
  const isDark = useUiStore((state) => state.theme === 'dark')

  useEffect(() => {
    if (status === 'unknown') void refreshSession()
  }, [status])

  return (
    // Calmer than the learners' app, with colours dark enough for white text and small print.
    <ConfigProvider
      theme={{
        token: {
          borderRadius: 8,
          colorPrimary: '#15803d',
          colorSuccess: '#16a34a',
          colorError: isDark ? '#f87171' : '#dc2626',
          ...(isDark && { colorBgContainer: '#1b272c', colorBgLayout: '#0d171b' }),
        },
        components: { Segmented: { itemSelectedBg: '#15803d', itemSelectedColor: '#ffffff' } },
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
      <main className="min-w-0 flex-1 px-4 py-5 lg:p-8">
        <div className="mx-auto max-w-[100rem]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

/** On top of the page on phones, a column beside it on wide screens. */
function Sidebar({ email, onLogout }: { email?: string; onLogout: () => void }) {
  const isDark = useUiStore((state) => state.theme === 'dark')
  const toggleTheme = useUiStore((state) => state.toggleTheme)
  const themeLabel = isDark ? 'Nền sáng' : 'Nền tối'
  const button = cn(ITEM, QUIET, 'gap-3 p-3 lg:py-2.5')

  return (
    <header className="border-slate-200 bg-white p-2 max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:p-4 dark:border-[#2B3940] dark:bg-surface-dark-card">
      <div className="flex items-center justify-between lg:contents">
        <Flex align="center" gap={10} className="px-2 lg:mb-6 lg:py-1">
          <Flowy size={32} />
          <span className="font-bold">LearnFlow quản trị</span>
        </Flex>
        <div className="flex lg:order-last lg:mt-auto lg:flex-col lg:border-t lg:border-slate-200 lg:pt-3 dark:border-[#2B3940]">
          <p
            className="truncate px-3 pb-1 text-sm text-slate-600 max-lg:hidden dark:text-slate-300"
            title={email}
          >
            {email}
          </p>
          <button type="button" aria-label={themeLabel} onClick={toggleTheme} className={button}>
            <span className="text-lg leading-none">
              {isDark ? <SunOutlined /> : <MoonOutlined />}
            </span>
            <span className="max-lg:hidden">{themeLabel}</span>
          </button>
          <button type="button" aria-label="Đăng xuất" onClick={onLogout} className={button}>
            <LogoutOutlined className="text-lg leading-none" />
            <span className="max-lg:hidden">Đăng xuất</span>
          </button>
        </div>
      </div>
      <nav aria-label="Trang quản trị" className="grid grid-cols-4 gap-1 lg:grid-cols-1">
        {NAV.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                ITEM,
                'gap-1 py-2 max-lg:flex-col max-lg:text-xs lg:gap-3 lg:px-3 lg:py-2.5',
                isActive ? CURRENT : QUIET,
              )
            }
          >
            <span className="text-lg leading-none">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
