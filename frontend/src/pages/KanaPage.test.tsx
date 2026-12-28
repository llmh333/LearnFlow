import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { KanaPage } from './KanaPage'
import type { CourseProgress } from '@/types/domain'

const COURSE: CourseProgress = {
  key: 'ja.course.kana',
  title: 'Bảng chữ Kana',
  description: null,
  nextLessonKey: 'ja.kana.u01.l02',
  units: [
    {
      key: 'ja.kana.u01',
      title: 'Hiragana cơ bản',
      description: null,
      canDo: [],
      canTestOut: true,
      lessons: [
        { key: 'ja.kana.u01.l01', title: 'Hàng あ', itemCount: 5, state: 'COMPLETED', score: 90 },
        { key: 'ja.kana.u01.l02', title: 'Hàng か', itemCount: 5, state: 'AVAILABLE', score: null },
        { key: 'ja.kana.u01.l03', title: 'Hàng さ', itemCount: 5, state: 'LOCKED', score: null },
      ],
    },
  ],
}

vi.mock('@/api/learning', () => ({
  fetchCourseProgress: () => Promise.resolve(COURSE),
  fetchKanaChart: () => Promise.resolve([]),
}))
vi.mock('@/api/reviews', () => ({
  fetchDueCards: () => Promise.resolve({ totalDue: 4, cards: [] }),
}))

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <KanaPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('KanaPage', () => {
  it('links open lessons, keeps locked ones out of reach and offers the unit test', async () => {
    renderPage()

    expect(await screen.findByRole('link', { name: 'Hàng か' })).toHaveAttribute(
      'href',
      '/lessons/ja.kana.u01.l02',
    )
    expect(screen.getByRole('link', { name: 'Hàng あ' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Hàng さ/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Hàng さ (chưa mở)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Học tiếp' })).toBeEnabled()
    expect(
      screen.getByRole('button', { name: /Biết rồi\? Làm bài kiểm tra để bỏ qua/ }),
    ).toBeInTheDocument()
  })

  it('shows how many reviews are due', async () => {
    renderPage()

    expect(await screen.findByRole('button', { name: 'Ôn tập (4)' })).toBeEnabled()
  })
})
