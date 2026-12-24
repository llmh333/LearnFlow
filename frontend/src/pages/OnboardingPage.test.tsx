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

let enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]
vi.mock('@/hooks/useLanguages', () => ({
  useLanguages: () => ({ data: enabled }),
}))

let n5Units: unknown[] = []
vi.mock('@/hooks/useLearning', () => ({
  useCourseProgress: () => ({ data: { units: n5Units } }),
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
    useUiStore.setState({ isOnboarded: false })
    enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]
    n5Units = []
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

    expect(mutate).toHaveBeenCalledWith({ goal: 'JLPT', dailyMinutes: 15, studyLanguage: 'ja' })
    expect(screen.getByText('Today page')).toBeInTheDocument()
    expect(useUiStore.getState().isOnboarded).toBe(true)
  })

  it('sends a learner who can read kana to the placement test', () => {
    renderOnboarding()

    answer(/đã đọc được kana/i, /du lịch/i, /^5 phút/i)

    expect(mutate).toHaveBeenCalledWith({ goal: 'TRAVEL', dailyMinutes: 5, studyLanguage: 'ja' })
    expect(screen.getByText('Placement page')).toBeInTheDocument()
  })

  it('saves English as the study language and starts it at A1 unit 1', () => {
    enabled = [
      { id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' },
      { id: 4, code: 'en', name: 'English', speechLocale: 'en-US' },
    ]
    renderOnboarding()

    fireEvent.click(screen.getByRole('button', { name: /english/i }))
    next()
    expect(screen.queryByRole('button', { name: /đã đọc được kana/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /mới bắt đầu/i }))
    next()
    fireEvent.click(screen.getByRole('button', { name: /giao tiếp/i }))
    next()
    fireEvent.click(screen.getByRole('button', { name: /^10 phút/i }))
    next()
    fireEvent.click(screen.getByRole('button', { name: /bắt đầu học ngay/i }))

    expect(mutate).toHaveBeenCalledWith({
      goal: 'CONVERSATION',
      dailyMinutes: 10,
      studyLanguage: 'en',
    })
    expect(screen.getByText('Today page')).toBeInTheDocument()
  })

  it('offers the N5 check only once N5 has all its units', () => {
    renderOnboarding()
    next()
    expect(screen.getByRole('button', { name: /đã đọc được kana/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /đã học n5/i })).toBeNull()
  })

  it('sends a learner who knows N5 to the N5 placement test', () => {
    n5Units = new Array(11).fill({})
    renderOnboarding()
    answer(/đã học n5/i, /du lịch/i, /^5 phút/i)
    expect(screen.getByText('Placement page')).toBeInTheDocument()
  })
})
