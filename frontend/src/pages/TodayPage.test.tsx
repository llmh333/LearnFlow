import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { TodayPage } from './TodayPage'
import type { TodayPlan } from '@/types/domain'

let plan: TodayPlan

vi.mock('@/api/learning', () => ({ fetchToday: () => Promise.resolve(plan) }))

function Where() {
  const location = useLocation()
  return (
    <div>
      at {location.pathname} from {(location.state as { from?: string } | null)?.from}
    </div>
  )
}

function renderToday(p: TodayPlan) {
  plan = p
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/today']}>
        <Routes>
          <Route path="/today" element={<TodayPage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const BASE: TodayPlan = {
  date: '2026-12-09',
  goalMinutes: 10,
  minutesToday: 4,
  streak: { current: 3, studiedToday: true, freezeUsedThisWeek: false },
  courseKey: 'ja.course.n5',
  courseTitle: 'Sơ cấp N5',
  steps: [],
  allDone: false,
}

describe('TodayPage', () => {
  it('shows the steps and opens the first unfinished one', async () => {
    renderToday({
      ...BASE,
      steps: [
        {
          kind: 'REVIEW',
          title: 'Review',
          lessonKey: null,
          cardCount: 12,
          done: true,
          skill: null,
        },
        {
          kind: 'LESSON',
          title: 'Âm ngắt っ/ッ',
          lessonKey: 'ja.n5.u00.l01',
          cardCount: 0,
          done: false,
          skill: null,
        },
      ],
    })

    expect(await screen.findByText('12 cards')).toBeInTheDocument()
    expect(screen.getByText('Âm ngắt っ/ッ')).toBeInTheDocument()
    expect(screen.getByLabelText('4 of 10 minutes today')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByText('at /lessons/ja.n5.u00.l01 from today')).toBeInTheDocument()
  })

  it('starts with reviews when they are due', async () => {
    renderToday({
      ...BASE,
      steps: [
        {
          kind: 'REVIEW',
          title: 'Review',
          lessonKey: null,
          cardCount: 5,
          done: false,
          skill: null,
        },
      ],
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))

    expect(screen.getByText('at /review from today')).toBeInTheDocument()
  })

  it('celebrates when everything is done', async () => {
    renderToday({
      ...BASE,
      steps: [
        { kind: 'LESSON', title: 'L1', lessonKey: 'l1', cardCount: 0, done: true, skill: null },
      ],
      allDone: true,
    })

    expect(await screen.findByText('All done for today!')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Start|Continue/ })).not.toBeInTheDocument()
  })
  it('opens the practice of the weakest skill', async () => {
    renderToday({
      ...BASE,
      steps: [
        {
          kind: 'PRACTICE',
          title: 'Practice',
          lessonKey: null,
          cardCount: 0,
          done: false,
          skill: 'SPEAKING',
        },
      ],
    })

    expect(await screen.findByText('Practice speaking')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))

    expect(screen.getByText('at /practice/speaking from today')).toBeInTheDocument()
  })
})
