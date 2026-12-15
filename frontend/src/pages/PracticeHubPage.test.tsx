import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PracticeHubPage } from './PracticeHubPage'
import type { PracticeOverview } from '@/types/domain'

let overview: PracticeOverview
vi.mock('@/api/practice', () => ({ fetchPracticeOverview: () => Promise.resolve(overview) }))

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

    const speaking = await screen.findByRole('region', { name: 'Speaking' })
    expect(within(speaking).getByText('Suggested')).toBeInTheDocument()
    expect(within(speaking).getByText('Not practised yet')).toBeInTheDocument()
    const listening = screen.getByRole('region', { name: 'Listening' })
    expect(within(listening).getByText('8 exercises in 30 days')).toBeInTheDocument()
  })

  it('opens a session of a skill', async () => {
    renderHub(OPEN)
    fireEvent.click(await screen.findByRole('button', { name: 'Practise reading' }))
    expect(screen.getByText('session page')).toBeInTheDocument()
  })

  it('offers the mistakes to practise again', async () => {
    renderHub(OPEN)
    const mistakes = await screen.findByRole('region', { name: 'To practise again' })
    expect(within(mistakes).getByText('3 to practise again')).toBeInTheDocument()
    fireEvent.click(within(mistakes).getByRole('button', { name: 'Listening · 3' }))
    expect(screen.getByText('session page')).toBeInTheDocument()
  })

  it('opens role-play when there are dialogues (D57)', async () => {
    renderHub(OPEN)
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a dialogue (2)' }))
    expect(screen.getByText('roleplay list')).toBeInTheDocument()
  })

  it('shows locked skills and no role-play before the first lesson', async () => {
    renderHub({
      skills: OPEN.skills.map((s) => ({ ...s, open: s.skill !== 'SPEAKING', mistakes: 0 })),
      units: [],
      dialogues: 0,
    })

    const speaking = await screen.findByRole('region', { name: 'Speaking' })
    expect(within(speaking).getByText('Unlocks after your first N5 lesson.')).toBeInTheDocument()
    expect(within(speaking).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(/Unlocks with the first N5 lesson/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'To practise again' })).not.toBeInTheDocument()
  })
})
