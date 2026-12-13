import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PracticePage } from './PracticePage'
import type { PracticeSession, SkillAttempt } from '@/types/domain'

let session: PracticeSession
const saved: SkillAttempt[][] = []
vi.mock('@/api/practice', () => ({ fetchPracticeSession: () => Promise.resolve(session) }))
vi.mock('@/api/learning', () => ({
  createSkillAttempts: (attempts: SkillAttempt[]) => {
    saved.push(attempts)
    return Promise.resolve()
  },
}))
vi.mock('@/lib/speechRecognition', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/speechRecognition')>()),
  isRecognitionSupported: () => false,
}))

function renderPractice(path: string, s: PracticeSession) {
  session = s
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/practice/:skill" element={<PracticePage />} />
          <Route path="/today" element={<div>today page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const SENTENCE = {
  id: 7,
  key: 's7',
  text: '私は学生です。',
  reading: 'わたしはがくせいです。',
  furigana: '私[わたし]は学生[がくせい]です。',
  translationVi: 'Tôi là sinh viên.',
}

describe('PracticePage', () => {
  it('practises the sentences and saves them without a lesson', async () => {
    renderPractice('/practice/speaking', { skill: 'SPEAKING', sentences: [SENTENCE] })

    expect(await screen.findByText('Practice speaking')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'I said it well' }))

    expect(await screen.findByText('Practice done!')).toBeInTheDocument()
    await waitFor(() =>
      expect(saved).toContainEqual([{ skill: 'SPEAKING', sentenceId: 7, score: 100 }]),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Back to today' }))
    expect(screen.getByText('today page')).toBeInTheDocument()
  })

  it('says when there is nothing to practise yet', async () => {
    renderPractice('/practice/reading', { skill: 'READING', sentences: [] })
    expect(await screen.findByText('Nothing to practise yet')).toBeInTheDocument()
  })

  it('rejects an unknown skill', () => {
    renderPractice('/practice/singing', { skill: 'SPEAKING', sentences: [] })
    expect(screen.getByText('Unknown skill.')).toBeInTheDocument()
  })
})
