import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/authStore'
import { LandingPage } from './LandingPage'

vi.mock('@/api/client', () => ({ refreshSession: vi.fn() }))

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/today" element={<p>today page</p>} />
        <Route path="/try" element={<p>trial page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LandingPage', () => {
  beforeEach(() => useAuthStore.getState().clearAuth())

  it('tells a visitor what the app is and opens the trial lesson', async () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Học ngoại ngữ từ số\s0/)
    screen.getByRole('button', { name: 'Học thử 5 chữ tiếng Nhật' }).click()
    expect(await screen.findByText('trial page')).toBeInTheDocument()
  })

  it('sends a signed-in learner to Today', () => {
    useAuthStore
      .getState()
      .setAuth('token', { id: 1, email: 'a@b.c', displayName: 'A', emailVerified: true } as never)
    renderPage()
    expect(screen.getByText('today page')).toBeInTheDocument()
  })
})
