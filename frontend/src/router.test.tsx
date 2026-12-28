import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from './router'

vi.mock('@/components/common/ProtectedRoute', () => ({
  ProtectedRoute: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('@/components/common/AppLayout', () => ({ AppLayout: () => <Outlet /> }))
vi.mock('@/hooks/useLanguages', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks/useLanguages')>()),
  StudyLanguageProvider: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('@/pages/CoursesPage', () => ({ CoursesPage: () => <p>courses page</p> }))
vi.mock('@/pages/TodayPage', () => ({ TodayPage: () => <p>today page</p> }))
vi.mock('@/pages/PracticeHubPage', () => ({ PracticeHubPage: () => <p>practice page</p> }))
vi.mock('@/pages/RoleplayListPage', () => ({ RoleplayListPage: () => <p>roleplay list</p> }))
vi.mock('@/pages/KanaPage', () => ({
  KanaPage: () => {
    throw new Error('boom')
  },
}))

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('router', () => {
  it('sends a lesson path without a key to the courses', async () => {
    renderAt('/lessons/')
    expect(await screen.findByText('courses page')).toBeInTheDocument()
  })

  it('opens the practice page without a skill, and role-play before a skill (D53)', async () => {
    renderAt('/practice/')
    expect(await screen.findByText('practice page')).toBeInTheDocument()
  })

  it('matches role-play before a skill', async () => {
    renderAt('/practice/roleplay')
    expect(await screen.findByText('roleplay list')).toBeInTheDocument()
  })

  it('shows a not-found page for an unknown address', async () => {
    renderAt('/no/such/page')
    expect(await screen.findByRole('heading', { name: 'Không tìm thấy trang' })).toBeInTheDocument()
    screen.getByRole('button', { name: 'Về trang Hôm nay' }).click()
    expect(await screen.findByText('today page')).toBeInTheDocument()
  })

  it('shows a friendly error when a page throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderAt('/kana')
    expect(await screen.findByRole('heading', { name: 'Đã có lỗi xảy ra' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tải lại' })).toBeInTheDocument()
  })
})
