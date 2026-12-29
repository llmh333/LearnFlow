import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RoleplayPage } from './RoleplayPage'
import type { Dialogue, PracticeSessionResult } from '@/types/domain'

const saved: PracticeSessionResult[] = []
const spoken: string[] = []

function sentence(id: number, text: string, translationVi: string) {
  return { id, key: `s${id}`, text, reading: text, furigana: text, translationVi }
}

const DIALOGUE: Dialogue = {
  lessonKey: 'ja.n5.u02.l01',
  lessonTitle: 'Cái này là gì?',
  bestScore: null,
  passage: {
    key: 'ja.passage.n5.u02.l01',
    kind: 'DIALOGUE',
    title: 'Trong lớp học',
    gist: [],
    question: null,
    answers: [],
    lines: [
      { speaker: 'Mai', sentence: sentence(1, 'これは何ですか。', 'Đây là cái gì?') },
      { speaker: 'Tanaka', sentence: sentence(2, 'それは本です。', 'Đó là quyển sách.') },
      { speaker: 'Mai', sentence: sentence(3, 'ありがとう。', 'Cảm ơn.') },
    ],
  },
}

vi.mock('@/api/practice', () => ({
  fetchDialogues: () => Promise.resolve([DIALOGUE]),
  createPracticeSession: (result: PracticeSessionResult) => {
    saved.push(result)
    return Promise.resolve()
  },
}))
vi.mock('@/lib/speech', () => ({
  isSpeechSupported: () => false,
  // The partner's line is "spoken" at once.
  speak: (text: string) => {
    spoken.push(text)
    return Promise.resolve('ended')
  },
  stopSpeaking: () => {},
  speakAll: () => () => {},
}))
vi.mock('@/lib/speechRecognition', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/speechRecognition')>()),
  isRecognitionSupported: () => false,
}))

function renderRoleplay(key: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/practice/roleplay/${key}`]}>
        <Routes>
          <Route path="/practice/roleplay/:passageKey" element={<RoleplayPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('RoleplayPage', () => {
  beforeEach(() => {
    saved.length = 0
    spoken.length = 0
  })

  it('reads the other part aloud and scores the learner lines (D57)', async () => {
    renderRoleplay(DIALOGUE.passage.key)

    expect(await screen.findByText('Bạn nói 2 câu, ứng dụng đọc phần còn lại.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu hội thoại' }))

    let turn = await screen.findByRole('group', { name: 'Lượt của bạn' })
    fireEvent.click(within(turn).getByRole('button', { name: 'Tôi nói tốt' }))
    await waitFor(() => expect(spoken).toContain('それは本です。'))
    turn = await screen.findByRole('group', { name: 'Lượt của bạn' })
    expect(within(turn).getByText('Cảm ơn.')).toBeInTheDocument()
    fireEvent.click(within(turn).getByRole('button', { name: 'Gần được' }))

    expect(await screen.findByText('Xong hội thoại!')).toBeInTheDocument()
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].attempts).toEqual([
      { skill: 'SPEAKING', sentenceId: 1, score: 100 },
      { skill: 'SPEAKING', sentenceId: 3, score: 65 },
    ])
    expect(screen.getByRole('button', { name: 'Đổi sang vai Tanaka' })).toBeInTheDocument()
  })

  it('hides the learner lines in challenge until a hint is asked', async () => {
    renderRoleplay(DIALOGUE.passage.key)
    fireEvent.click(await screen.findByText('Thử thách'))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu hội thoại' }))

    const turn = await screen.findByRole('group', { name: 'Lượt của bạn' })
    expect(within(turn).getByText('Đây là cái gì?')).toBeInTheDocument()
    expect(within(turn).queryByText('これは何ですか。')).not.toBeInTheDocument()
    fireEvent.click(within(turn).getByRole('button', { name: 'Hiện câu' }))
    expect(within(turn).queryByRole('button', { name: 'Hiện câu' })).not.toBeInTheDocument()
  })

  it('lets a line be skipped', async () => {
    renderRoleplay(DIALOGUE.passage.key)
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu hội thoại' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Bỏ qua câu này' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Bỏ qua câu này' }))

    expect(await screen.findByText('Xong hội thoại!')).toBeInTheDocument()
    expect(screen.getAllByText('Đã bỏ qua')).toHaveLength(2)
  })

  it('says when the dialogue is not open', async () => {
    renderRoleplay('ja.passage.unknown')
    expect(await screen.findByText('Hội thoại này chưa mở')).toBeInTheDocument()
  })
})
