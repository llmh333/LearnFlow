import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OnboardingPage } from './OnboardingPage'
import { useUiStore } from '@/stores/uiStore'

const mutate = vi.fn()

vi.mock('@/hooks/useAccount', () => ({
  useUpdateProfile: () => ({
    mutate: (vars: unknown, opts: { onSuccess: () => void }) => {
      mutate(vars)
      opts.onSuccess()
    },
    isPending: false,
    isError: false,
  }),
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

function answer(goal: string, minutes: string, start: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(goal) }))
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  fireEvent.click(screen.getByRole('button', { name: minutes }))
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  fireEvent.click(screen.getByRole('button', { name: new RegExp(start) }))
  fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
}

describe('OnboardingPage', () => {
  beforeEach(() => {
    mutate.mockClear()
    useUiStore.setState({ isOnboarded: false, selectedLanguageCode: 'en' })
  })

  it('saves goal and minutes, then a beginner lands on Today', () => {
    renderOnboarding()

    answer('Pass the JLPT', '15 minutes', 'I am new to Japanese')

    expect(mutate).toHaveBeenCalledWith({ goal: 'JLPT', dailyMinutes: 15 })
    expect(screen.getByText('Today page')).toBeInTheDocument()
    expect(useUiStore.getState().isOnboarded).toBe(true)
    expect(useUiStore.getState().selectedLanguageCode).toBe('ja')
  })

  it('sends a learner who can read kana to the placement test', () => {
    renderOnboarding()

    answer('Travel in Japan', '5 minutes', 'I can read kana')

    expect(screen.getByText('Placement page')).toBeInTheDocument()
  })

  it('cannot continue before choosing a goal', () => {
    renderOnboarding()

    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
  })
})
