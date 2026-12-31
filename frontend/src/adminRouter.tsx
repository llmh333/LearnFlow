import { createHashRouter, Navigate } from 'react-router-dom'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { RouteErrorPage } from '@/components/common/RouteErrorPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminLearningPage } from '@/pages/admin/AdminLearningPage'
import { AdminRevenuePage } from '@/pages/admin/AdminRevenuePage'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'

/** Hash routes, so the same page works as /admin.html in dev and on the admin subdomain. */
export const adminRouter = createHashRouter([
  {
    element: <AdminLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <AdminDashboardPage /> },
      { path: '/users', element: <AdminUsersPage /> },
      { path: '/revenue', element: <AdminRevenuePage /> },
      { path: '/learning', element: <AdminLearningPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
