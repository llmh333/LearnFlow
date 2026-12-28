import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { MistakesPage } from './MistakesPage'
import type { Mistake, PageResponse } from '@/types/domain'

const explain = vi.fn()

const BASE: Mistake = {
  id: 1,
  source: 'EXERCISE',
  skill: 'WRITING',
  sentence: {
    id: 601,
    key: 'ja.sentence.s601',
    text: 'これは本です。',
    reading: null,
    furigana: null,
    translationVi: 'Đây là quyển sách.',
  },
  kana: null,
  grammar: null,
  original: null,
  corrected: null,
  explanation: null,
  timesWrong: 2,
  fixes: 1,
  lastWrongAt: '2026-12-17T00:00:00Z',
  dueOn: '2026-12-20',
  resolvedAt: null,
}

const OPEN: PageResponse<Mistake> = {
  content: [
    BASE,
    {
      ...BASE,
      id: 2,
      source: 'AI_CONVERSATION',
      skill: null,
      sentence: null,
      original: '私は学生がです',
      corrected: '私は学生です',
      explanation: 'Không dùng が trước です ở đây.',
      dueOn: null,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
}

vi.mock('@/api/mistakes', () => ({
  fetchMistakes: (status: string) =>
    Promise.resolve(status === 'open' ? OPEN : { ...OPEN, content: [], totalElements: 0 }),
}))
vi.mock('@/api/account', () => ({ fetchProfile: () => Promise.resolve({ timezone: 'UTC' }) }))
vi.mock('@/hooks/useLanguages', () => ({ useStudyLanguage: () => ({ code: 'ja' }) }))
vi.mock('@/api/ai', () => ({
  fetchAiUsage: () => Promise.resolve({ used: 0, limit: 20 }),
  explainGrammar: (...args: unknown[]) => {
    explain(...args)
    return Promise.resolve({ explanation: 'Vì が không đi với です.' })
  },
}))

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <MistakesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('MistakesPage', () => {
  it('shows exercise mistakes with their progress and AI mistakes as a correction', async () => {
    renderPage()

    expect(await screen.findByText('これは本です。')).toBeInTheDocument()
    expect(screen.getByText('Đã sửa 1/2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Luyện ngay' })).toBeInTheDocument()
    expect(screen.getByText('私は学生がです')).toBeInTheDocument()
    expect(screen.getByText('私は学生です')).toBeInTheDocument()
    expect(screen.getByText('Không dùng が trước です ở đây.')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Đã sửa'))
    expect(await screen.findByText('Chưa sửa lỗi nào')).toBeInTheDocument()
  })

  it('asks AI about one mistake', async () => {
    renderPage()

    const askButtons = await screen.findAllByRole('button', { name: /✨ Hỏi AI/ })
    fireEvent.click(askButtons[1])
    fireEvent.click(await screen.findByRole('button', { name: 'Vì sao câu này sai?' }))

    expect(await screen.findByText('Vì が không đi với です.')).toBeInTheDocument()
    await waitFor(() => expect(explain).toHaveBeenCalledWith('ja', 'Vì sao câu này sai?', null, 2))
  })
})
