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
  daysAway: 0,
}

describe('TodayPage', () => {
  const review = {
    kind: 'REVIEW' as const,
    title: 'Ôn tập',
    lessonKey: null,
    cardCount: 40,
    done: false,
    skill: null,
  }

  it('offers a short review to a learner who was away', async () => {
    renderToday({ ...BASE, steps: [review], daysAway: 3 })

    fireEvent.click(await screen.findByRole('button', { name: 'Ôn 5 thẻ' }))
    expect(screen.getByText(/at \/review/)).toBeInTheDocument()
  })

  it('does not welcome back a learner who studied two days ago', async () => {
    renderToday({ ...BASE, steps: [review], daysAway: 2 })

    expect(await screen.findByRole('button', { name: 'Bắt đầu' })).toBeInTheDocument()
    expect(screen.queryByText('Mừng bạn quay lại!')).not.toBeInTheDocument()
  })

  it('shows the steps and opens the first unfinished one', async () => {
    renderToday({
      ...BASE,
      steps: [
        {
          kind: 'REVIEW',
          title: 'Ôn tập',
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

    expect(await screen.findByText('12 thẻ')).toBeInTheDocument()
    expect(screen.getByText('Âm ngắt っ/ッ')).toBeInTheDocument()
    expect(screen.getByLabelText('Hôm nay học 4 trên 10 phút')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Học tiếp' }))

    expect(screen.getByText('at /lessons/ja.n5.u00.l01 from today')).toBeInTheDocument()
  })

  it('starts with reviews when they are due', async () => {
    renderToday({
      ...BASE,
      steps: [
        {
          kind: 'REVIEW',
          title: 'Ôn tập',
          lessonKey: null,
          cardCount: 5,
          done: false,
          skill: null,
        },
      ],
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu' }))

    expect(screen.getByText('at /review from today')).toBeInTheDocument()
  })

  it('says that the rest needs Pro instead of sending the learner to the path', async () => {
    renderToday({ ...BASE, needsPro: true })

    expect(await screen.findByText('Phần tiếp theo thuộc gói Pro')).toBeInTheDocument()
    expect(screen.queryByText('Hôm nay chưa có việc nào.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Nhắn để mở gói Pro' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('celebrates when everything is done', async () => {
    renderToday({
      ...BASE,
      steps: [
        { kind: 'LESSON', title: 'L1', lessonKey: 'l1', cardCount: 0, done: true, skill: null },
      ],
      allDone: true,
    })

    expect(await screen.findByText('Xong việc hôm nay!')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Bắt đầu/ })).not.toBeInTheDocument()
  })
  it('opens the practice of the weakest skill', async () => {
    renderToday({
      ...BASE,
      steps: [
        {
          kind: 'PRACTICE',
          title: 'Luyện tập',
          lessonKey: null,
          cardCount: 0,
          done: false,
          skill: 'SPEAKING',
        },
      ],
    })

    expect(await screen.findByText('Luyện nói')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }))

    expect(screen.getByText('at /practice/speaking from today')).toBeInTheDocument()
  })
})
