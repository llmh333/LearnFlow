import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'
import { useUiStore } from '@/stores/uiStore'
import type { LearnerProgress, TodayPlan } from '@/types/domain'

const TODAY: TodayPlan = {
  date: '2026-12-09',
  goalMinutes: 10,
  minutesToday: 4,
  streak: { current: 3, studiedToday: true, freezeUsedThisWeek: false },
  courseKey: 'ja.course.kana',
  courseTitle: 'Kana',
  steps: [
    {
      kind: 'REVIEW',
      title: 'Review due cards',
      lessonKey: null,
      cardCount: 12,
      done: true,
      skill: null,
    },
    {
      kind: 'LESSON',
      title: 'Hiragana: か row',
      lessonKey: 'ja.kana.l02',
      cardCount: 0,
      done: false,
      skill: null,
    },
  ],
  allDone: false,
  daysAway: 0,
}

const PROGRESS: LearnerProgress = {
  streak: TODAY.streak,
  goalMinutes: 10,
  lastWeek: [
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
    '2026-12-07',
    '2026-12-08',
    '2026-12-09',
  ].map((date, i) => ({ date, minutes: i > 3 ? 10 : 0, studied: i > 3 })),
  courses: [{ key: 'ja.course.kana', title: 'Kana', lessonsDone: 3, lessonsTotal: 12 }],
  items: [],
  canDo: [],
  skills: [],
  memory: { correct: 0, answers: 0, rate: null },
}

vi.mock('@/hooks/useLearning', () => ({
  useToday: () => ({ data: TODAY, isLoading: false }),
  useLearnerProgress: () => ({ data: PROGRESS }),
}))
vi.mock('@/hooks/useAccount', () => ({
  useProfile: () => ({ data: { onboardedAt: '2026-12-01T00:00:00Z' }, isLoading: false }),
  useChangeStudyLanguage: () => ({ mutate: () => {}, isPending: false }),
}))
vi.mock('@/hooks/useHealth', () => ({ useHealth: () => ({ data: undefined }) }))
vi.mock('@/hooks/useLanguages', () => ({
  useLanguages: () => ({ data: [{ id: 3, code: 'ja', name: 'Japanese', speechLocale: 'ja-JP' }] }),
  useStudyLanguage: () => ({ code: 'ja', separatesWords: false, usesKana: true }),
}))
vi.mock('@/components/account/ProfileDialog', () => ({ ProfileDialog: () => null }))

function renderLayout(path = '/today') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route path="today" element={<div>Today content</div>} />
            <Route path="review" element={<div>Review content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AppLayout', () => {
  beforeEach(() => {
    useUiStore.setState({ isOnboarded: true })
  })

  it('links every learning section from the navigation rail', () => {
    renderLayout()

    for (const [name, href] of [
      [/Hôm nay/i, '/today'],
      [/Lộ trình/i, '/courses'],
      [/Ôn tập/i, '/review'],
      [/Tôi và tiến độ/i, '/me'],
    ] as const) {
      expect(screen.getAllByRole('link', { name })[0]).toHaveAttribute('href', href)
    }
  })

  it('keeps data sources out of the main navigation', () => {
    renderLayout()

    expect(screen.queryByRole('link', { name: /curriculum & sources/i })).not.toBeInTheDocument()
  })

  it('shows the real streak, today’s plan and course progress instead of sample numbers', () => {
    renderLayout('/review')

    expect(screen.getByLabelText('Chuỗi 3 ngày')).toHaveTextContent('3 ngày')
    expect(screen.getByText('1 / 2 xong')).toBeInTheDocument()
    expect(screen.getByText('Hiragana: か row')).toBeInTheDocument()
    expect(screen.getByText('Xong 3 trên 12 bài')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
    expect(screen.queryByText('7 ngày')).not.toBeInTheDocument()
  })

  it('leaves the streak to the Today page instead of showing it twice', () => {
    renderLayout('/today')

    expect(screen.queryByLabelText('Chuỗi 3 ngày')).not.toBeInTheDocument()
  })

  it('renders the page inside the layout', () => {
    renderLayout()

    expect(within(screen.getByRole('main')).getByText('Today content')).toBeInTheDocument()
  })
})
