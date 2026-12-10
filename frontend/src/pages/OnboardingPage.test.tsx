import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OnboardingPage } from './OnboardingPage'
import { useUiStore } from '@/stores/uiStore'

const mutate = vi.fn()

vi.mock('@/hooks/useAccount', () => ({
  useProfile: () => ({ data: undefined }),
  useUpdateProfile: () => ({
    mutate: (vars: unknown, opts: { onSuccess: () => void }) => {
      mutate(vars)
      opts.onSuccess()
    },
    isPending: false,
    isError: false,
  }),
}))

vi.mock('@/hooks/useLanguages', () => ({
  useLanguages: () => ({ data: [{ id: 3, code: 'ja', name: 'Japanese' }] }),
}))

function renderOnboarding() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/onboarding']}>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/today" element={<div>Today page</div>} />
          <Route path="/placement" element={<div>Placement page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const next = () => fireEvent.click(screen.getByRole('button', { name: /tiếp tục/i }))

function answer(start: RegExp, goal: RegExp, minutes: RegExp) {
  next() // step 1: Japanese is preselected
  fireEvent.click(screen.getByRole('button', { name: start }))
  next()
  fireEvent.click(screen.getByRole('button', { name: goal }))
  next()
  fireEvent.click(screen.getByRole('button', { name: minutes }))
  next()
  fireEvent.click(screen.getByRole('button', { name: /bắt đầu học ngay/i }))
}

describe('OnboardingPage', () => {
  beforeEach(() => {
    mutate.mockClear()
    useUiStore.setState({ isOnboarded: false, selectedLanguageCode: 'en' })
  })

  it('offers only enabled languages; English and Chinese are coming soon', () => {
    renderOnboarding()

    expect(screen.getByRole('button', { name: /japanese/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /english/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /chinese/i })).toBeDisabled()
    expect(screen.getAllByText('Sắp ra mắt')).toHaveLength(2)
  })

  it('saves goal and minutes, then a beginner lands on Today', () => {
    renderOnboarding()

    answer(/mới bắt đầu/i, /thi chứng chỉ/i, /15 phút/i)

    expect(mutate).toHaveBeenCalledWith({ goal: 'JLPT', dailyMinutes: 15 })
    expect(screen.getByText('Today page')).toBeInTheDocument()
    expect(useUiStore.getState().isOnboarded).toBe(true)
    expect(useUiStore.getState().selectedLanguageCode).toBe('ja')
  })

  it('sends a learner who can read kana to the placement test', () => {
    renderOnboarding()

    answer(/đã đọc được kana/i, /du lịch/i, /^5 phút/i)

    expect(mutate).toHaveBeenCalledWith({ goal: 'TRAVEL', dailyMinutes: 5 })
    expect(screen.getByText('Placement page')).toBeInTheDocument()
  })
})
