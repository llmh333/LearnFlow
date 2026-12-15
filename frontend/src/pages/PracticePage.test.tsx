import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PracticePage } from './PracticePage'
import type {
  Kana,
  PracticeOptions,
  PracticeOverview,
  PracticeSession,
  PracticeSessionResult,
} from '@/types/domain'

let session: PracticeSession
const requested: PracticeOptions[] = []
const saved: PracticeSessionResult[] = []
const OVERVIEW: PracticeOverview = {
  skills: [
    { skill: 'SPEAKING', score: 40, count: 3, open: true, mistakes: 2, suggested: true },
    { skill: 'LISTENING', score: null, count: 0, open: true, mistakes: 0, suggested: false },
    { skill: 'READING', score: 90, count: 5, open: true, mistakes: 0, suggested: false },
    { skill: 'WRITING', score: 70, count: 4, open: true, mistakes: 0, suggested: false },
  ],
  units: [{ key: 'ja.n5.u02', title: 'Đồ vật quanh ta', courseTitle: 'Sơ cấp N5' }],
  dialogues: 1,
}
vi.mock('@/api/practice', () => ({
  fetchPracticeOverview: () => Promise.resolve(OVERVIEW),
  fetchPracticeSession: (_skill: string, options: PracticeOptions) => {
    requested.push(options)
    return Promise.resolve(session)
  },
  createPracticeSession: (result: PracticeSessionResult) => {
    saved.push(result)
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
          <Route path="/practice" element={<div>practice hub</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function sentence(id: number, text: string, translationVi: string) {
  return { id, key: `s${id}`, text, reading: text, furigana: text, translationVi }
}

const S1 = sentence(7, '私は学生です。', 'Tôi là sinh viên.')
const S2 = sentence(8, 'これは本です。', 'Đây là quyển sách.')

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `k${id}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'a',
    position: id,
  }
}

const start = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }))

describe('PracticePage', () => {
  beforeEach(() => {
    requested.length = 0
    saved.length = 0
  })

  it('asks for the length and source before loading (D55)', async () => {
    renderPractice('/practice/speaking', {
      skill: 'SPEAKING',
      source: 'MIXED',
      sentences: [S1],
      kana: [],
    })

    expect(screen.getByText('🗣️ Practise speaking')).toBeInTheDocument()
    fireEvent.click(screen.getByText('20'))
    start()

    await screen.findByRole('button', { name: 'I said it well' })
    expect(requested).toEqual([{ size: 20, source: 'MIXED', unit: undefined }])
  })

  it('needs a unit for the unit source', async () => {
    renderPractice('/practice/reading', {
      skill: 'READING',
      source: 'UNIT',
      sentences: [],
      kana: [],
    })

    fireEvent.click(screen.getByLabelText('One unit'))
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled()
  })

  it('starts from mistakes when the link says so, with their count', async () => {
    renderPractice('/practice/speaking?source=mistakes', {
      skill: 'SPEAKING',
      source: 'MISTAKES',
      sentences: [],
      kana: [],
    })

    expect(await screen.findByLabelText('My mistakes (2)')).toBeChecked()
    start()
    expect(await screen.findByText('No mistakes to practise again')).toBeInTheDocument()
  })

  it('saves the session with its time and shows each score (D58, D59)', async () => {
    renderPractice('/practice/speaking', {
      skill: 'SPEAKING',
      source: 'MIXED',
      sentences: [S1, S2],
      kana: [],
    })
    start()

    fireEvent.click(await screen.findByRole('button', { name: 'I said it well' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Not yet' }))

    expect(await screen.findByText('Practice done!')).toBeInTheDocument()
    const results = screen.getByRole('list', { name: 'Results' })
    expect(within(results).getByText('100%')).toBeInTheDocument()
    expect(within(results).getByText('30%')).toBeInTheDocument()
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].attempts).toEqual([
      { skill: 'SPEAKING', sentenceId: 7, kanaId: undefined, score: 100 },
      { skill: 'SPEAKING', sentenceId: 8, kanaId: undefined, score: 30 },
    ])
    expect(saved[0].durationSeconds).toBeGreaterThanOrEqual(0)
  })

  it('practises only the weak ones again', async () => {
    renderPractice('/practice/speaking', {
      skill: 'SPEAKING',
      source: 'MIXED',
      sentences: [S1, S2],
      kana: [],
    })
    start()
    fireEvent.click(await screen.findByRole('button', { name: 'I said it well' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Not yet' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Practise the 1 weak one again' }))

    expect(await screen.findByText('Đây là quyển sách.')).toBeInTheDocument()
    expect(screen.queryByText('Tôi là sinh viên.')).not.toBeInTheDocument()
  })

  it('practises kana when there is no sentence yet (D56)', async () => {
    renderPractice('/practice/reading', {
      skill: 'READING',
      source: 'MIXED',
      sentences: [],
      kana: [kana(1, 'あ', 'a'), kana(2, 'い', 'i')],
    })
    start()

    expect(await screen.findByText('Pick how it is read')).toBeInTheDocument()
    const shown = screen.getByText(/^[あい]$/).textContent
    fireEvent.click(screen.getByRole('button', { name: shown === 'あ' ? 'a' : 'i' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].attempts.map((a) => a.kanaId).sort()).toEqual([1, 2])
    expect(saved[0].attempts.every((a) => a.sentenceId === undefined)).toBe(true)
  })

  it('goes back to the practice page at the end', async () => {
    renderPractice('/practice/speaking', {
      skill: 'SPEAKING',
      source: 'MIXED',
      sentences: [S1],
      kana: [],
    })
    start()
    fireEvent.click(await screen.findByRole('button', { name: 'I said it well' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Back to practice' }))
    expect(screen.getByText('practice hub')).toBeInTheDocument()
  })

  it('rejects an unknown skill', () => {
    renderPractice('/practice/singing', {
      skill: 'SPEAKING',
      source: 'MIXED',
      sentences: [],
      kana: [],
    })
    expect(screen.getByText('Unknown skill.')).toBeInTheDocument()
  })
})
