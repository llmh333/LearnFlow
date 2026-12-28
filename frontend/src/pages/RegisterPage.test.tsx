import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authApi from '@/api/auth'
import * as learningApi from '@/api/learning'
import { TRIAL_LESSON_KEY, saveTrialScore } from '@/lib/trialLesson'
import { useAuthStore } from '@/stores/authStore'
import { RegisterPage } from './RegisterPage'

vi.mock('@/api/auth')
vi.mock('@/api/learning')

function fillAndSubmit(password: string, confirm: string) {
  fireEvent.change(screen.getByPlaceholderText('Ví dụ: Minh'), { target: { value: 'Minh' } })
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
    target: { value: 'minh@example.com' },
  })
  fireEvent.change(screen.getByPlaceholderText(/Ít nhất 8 ký tự/), { target: { value: password } })
  fireEvent.change(screen.getByPlaceholderText('Nhập lại mật khẩu ở trên'), {
    target: { value: confirm },
  })
  fireEvent.click(screen.getByRole('button', { name: /Bắt đầu học/ }))
}

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    useAuthStore.getState().clearAuth()
    vi.mocked(authApi.register).mockResolvedValue({
      token: 't',
      user: { id: 1, email: 'minh@example.com', displayName: 'Minh', emailVerified: true },
    } as never)
    vi.mocked(learningApi.completeLesson).mockResolvedValue({} as never)
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })

  it('signs up in one step and saves the trial lesson', async () => {
    saveTrialScore(80)
    fillAndSubmit('matkhau123', 'matkhau123')
    await waitFor(() =>
      expect(learningApi.completeLesson).toHaveBeenCalledWith(TRIAL_LESSON_KEY, 80),
    )
    expect(authApi.register).toHaveBeenCalledOnce()
  })

  it('does not send two different passwords', async () => {
    fillAndSubmit('matkhau123', 'matkhau124')
    expect(await screen.findByText(/Hai mật khẩu chưa giống nhau/)).toBeInTheDocument()
    expect(authApi.register).not.toHaveBeenCalled()
  })
})
