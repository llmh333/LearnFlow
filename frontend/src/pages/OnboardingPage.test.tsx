import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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

function PlacementStub() {
  return <div>Placement page{useLocation().search}</div>
}

function renderOnboarding() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/onboarding']}>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/today" element={<div>Today page</div>} />
          <Route path="/placement" element={<PlacementStub />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const next = () => fireEvent.click(screen.getByRole('button', { name: /tiếp tục/i }))

function answer(start: RegExp, minutes: RegExp) {
  next() // step 1: Japanese is preselected
  fireEvent.click(screen.getByRole('button', { name: start }))
  next()
  fireEvent.click(screen.getByRole('button', { name: minutes }))
  fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }))
}

describe('OnboardingPage', () => {
  beforeEach(() => {
    mutate.mockClear()
    useUiStore.setState({ isOnboarded: false })
    enabled = [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }]
  })

  it('offers only enabled languages; English and Chinese are coming soon', () => {
    renderOnboarding()

    expect(screen.getByRole('button', { name: /tiếng nhật/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /tiếng anh/i })).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: /tiếng trung/i,
      }),
    ).toBeDisabled()
    expect(screen.getAllByText('Sắp ra mắt')).toHaveLength(2)
  })

  it('saves the language and minutes, then a beginner lands on Today', () => {
    renderOnboarding()

    answer(/mới bắt đầu/i, /15 phút/i)

    expect(mutate).toHaveBeenCalledWith({ dailyMinutes: 15, studyLanguage: 'ja' })
    expect(screen.getByText('Today page')).toBeInTheDocument()
    expect(useUiStore.getState().isOnboarded).toBe(true)
  })

  it('sends a learner who can read kana to the placement test', () => {
    renderOnboarding()

    answer(/đã đọc được kana/i, /^5 phút/i)

    expect(mutate).toHaveBeenCalledWith({ dailyMinutes: 5, studyLanguage: 'ja' })
    expect(screen.getByText('Placement page')).toBeInTheDocument()
  })

  it('saves English as the study language and starts it at A1 unit 1', () => {
    enabled = [
      { id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' },
      { id: 4, code: 'en', name: 'English', speechLocale: 'en-US' },
    ]
    renderOnboarding()

    fireEvent.click(screen.getByRole('button', { name: /tiếng anh/i }))
    next()
    expect(screen.queryByRole('button', { name: /đã đọc được kana/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /mới bắt đầu/i }))
    next()
    fireEvent.click(screen.getByRole('button', { name: /^10 phút/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }))

    expect(mutate).toHaveBeenCalledWith({
      dailyMinutes: 10,
      studyLanguage: 'en',
    })
    expect(screen.getByText('Today page')).toBeInTheDocument()
  })

  it('sends a learner who knows N5 to the N5 placement test', () => {
    renderOnboarding()
    answer(/đã học n5/i, /^5 phút/i)
    expect(screen.getByText('Placement page?course=ja.course.n5')).toBeInTheDocument()
  })

  it('sends a learner who knows A1 to the A1 placement test', () => {
    enabled = [{ id: 4, code: 'en', name: 'English', speechLocale: 'en-US' }]
    renderOnboarding()
    answer(/đã học a1/i, /^5 phút/i)
    expect(screen.getByText('Placement page?course=en.course.a1')).toBeInTheDocument()
  })
})
