import { LogoutOutlined } from '@ant-design/icons'
import { Button, Flex, Result, Spin } from 'antd'
import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ApiError, refreshSession } from '@/api/client'
import { Flowy } from '@/assets'
import { AdminLogin } from '@/components/admin/AdminLogin'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { useAdminStats } from '@/hooks/useAdmin'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/stores/authStore'

const NAV = [
  { to: '/', label: 'Tổng quan' },
  { to: '/users', label: 'Người dùng' },
]

/** Restores the session, or asks to sign in, before any admin page is drawn. */
export function AdminLayout() {
  const status = useAuthStore((state) => state.status)

  useEffect(() => {
    if (status === 'unknown') void refreshSession()
  }, [status])

  if (status === 'unknown') return <Loading />
  if (status === 'anonymous') return <AdminLogin />
  return <SignedIn />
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
    <>
      <header className="border-b border-slate-200 bg-white dark:border-[#2B3940] dark:bg-surface-dark-card">
        <Flex align="center" gap={8} wrap className="mx-auto max-w-6xl px-4 py-2">
          <Flowy size={32} />
          <span className="hidden font-extrabold sm:inline">Quản trị</span>
          <Flex component="nav" gap={4} aria-label="Trang quản trị" className="sm:ml-4">
            {NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3 py-2 text-sm font-bold transition-colors',
                    isActive
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </Flex>
          <Flex align="center" gap={4} className="ml-auto">
            <span className="hidden text-sm text-slate-600 md:inline dark:text-slate-300">
              {user?.email}
            </span>
            <ThemeToggle />
            <Button
              type="text"
              icon={<LogoutOutlined />}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              onClick={() => void logout()}
            />
          </Flex>
        </Flex>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </>
  )
}
