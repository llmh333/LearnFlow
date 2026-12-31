import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { CoursePage } from './CoursePage'
import type { CourseProgress } from '@/types/domain'

const COURSE: CourseProgress = {
  key: 'c1',
  title: 'A1',
  description: null,
  nextLessonKey: null,
  units: [
    {
      key: 'u1',
      title: 'Chào hỏi',
      description: null,
      canDo: [],
      canTestOut: false,
      lessons: [
        { key: 'l1', title: 'Hello', itemCount: 3, state: 'COMPLETED', score: 90 },
        { key: 'l2', title: 'Name', itemCount: 3, state: 'PRO', score: null },
      ],
    },
  ],
}

vi.mock('@/api/learning', () => ({ fetchCourseProgress: () => Promise.resolve(COURSE) }))

it('says the course goes on with Pro and does not link its lessons', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/courses/c1']}>
        <Routes>
          <Route path="/courses/:courseKey" element={<CoursePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  expect(await screen.findByText('Phần tiếp theo thuộc gói Pro')).toBeInTheDocument()
  expect(screen.queryByText('Bạn đã học xong mọi bài của khoá này.')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Name (thuộc gói Pro)')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Name' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Hello' })).toBeInTheDocument()
})
