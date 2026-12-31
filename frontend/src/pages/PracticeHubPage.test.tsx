import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PracticeHubPage } from './PracticeHubPage'
import type { ExamSummary, PracticeOverview } from '@/types/domain'

let overview: PracticeOverview
vi.mock('@/api/practice', () => ({ fetchPracticeOverview: () => Promise.resolve(overview) }))
vi.mock('@/api/exams', () => ({ fetchExams: () => Promise.resolve(exams) }))
let exams: ExamSummary[] = []

const OPEN: PracticeOverview = {
  skills: [
    { skill: 'SPEAKING', score: null, count: 0, open: true, mistakes: 0, suggested: true },
    { skill: 'LISTENING', score: 62, count: 8, open: true, mistakes: 3, suggested: false },
    { skill: 'READING', score: 90, count: 5, open: true, mistakes: 0, suggested: false },
    { skill: 'WRITING', score: 70, count: 1, open: true, mistakes: 0, suggested: false },
  ],
  units: [],
  dialogues: 2,
}

function renderHub(o: PracticeOverview) {
  overview = o
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/practice']}>
        <Routes>
          <Route path="/practice" element={<PracticeHubPage />} />
          <Route path="/practice/roleplay" element={<div>roleplay list</div>} />
          <Route path="/practice/:skill" element={<div>session page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('PracticeHubPage', () => {
  it('shows each skill with its score and suggests the weakest (D53, D54)', async () => {
    renderHub(OPEN)

    const speaking = await screen.findByRole('region', { name: 'Nói' })
    expect(within(speaking).getByText('Nên luyện')).toBeInTheDocument()
    expect(within(speaking).getByText('Chưa luyện')).toBeInTheDocument()
    const listening = screen.getByRole('region', { name: 'Nghe' })
    expect(within(listening).getByText('8 bài trong 30 ngày')).toBeInTheDocument()
  })

  it('lists the mock exams with the last score (D127)', async () => {
    const exam = { key: 'e1', title: 'Đề N5', minutes: 90, questions: 67, locked: true }
    const last = { languageScore: 70, listeningScore: 30 } as ExamSummary['last']
    exams = [{ ...exam, last }]
    renderHub(OPEN)
    exams = []
    const card = await screen.findByRole('region', { name: 'Đề N5' })
    expect(card).toHaveTextContent('Lần gần nhất: 100/180')
    expect(card).toHaveTextContent('Gói Pro')
  })

  it('opens a session of a skill', async () => {
    renderHub(OPEN)
    fireEvent.click(await screen.findByRole('button', { name: 'Luyện đọc' }))
    expect(screen.getByText('session page')).toBeInTheDocument()
  })

  it('offers the mistakes to practise again', async () => {
    renderHub(OPEN)
    const mistakes = await screen.findByRole('region', { name: 'Cần luyện lại' })
    expect(within(mistakes).getByText('3 câu cần luyện lại')).toBeInTheDocument()
    fireEvent.click(within(mistakes).getByRole('button', { name: 'Nghe · 3' }))
    expect(screen.getByText('session page')).toBeInTheDocument()
  })

  it('opens role-play when there are dialogues (D57)', async () => {
    renderHub(OPEN)
    fireEvent.click(await screen.findByRole('button', { name: 'Chọn hội thoại (2)' }))
    expect(screen.getByText('roleplay list')).toBeInTheDocument()
  })

  it('shows locked skills and no role-play before the first lesson', async () => {
    renderHub({
      skills: OPEN.skills.map((s) => ({ ...s, open: s.skill !== 'SPEAKING', mistakes: 0 })),
      units: [],
      dialogues: 0,
    })

    const speaking = await screen.findByRole('region', { name: 'Nói' })
    expect(within(speaking).getByText('Mở sau bài học đầu tiên.')).toBeInTheDocument()
    expect(within(speaking).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(/Mở khi bạn học tới bài đầu tiên có hội thoại\./)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Cần luyện lại' })).not.toBeInTheDocument()
  })
})
