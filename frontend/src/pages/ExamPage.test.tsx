import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import * as examsApi from '@/api/exams'
import { speakAll } from '@/lib/speech'
import { ExamPage } from './ExamPage'
import type { Exam, ExamAttempt } from '@/types/domain'

vi.mock('@/api/exams')
vi.mock('@/lib/speech', async (original) => ({
  ...(await original<typeof import('@/lib/speech')>()),
  speakAll: vi.fn(() => () => {}),
}))
const api = vi.mocked(examsApi)

const EXAM: Exam = {
  attempts: [],
  paper: {
    key: 'e1',
    course: 'ja.course.n5',
    title: 'Đề số 1',
    pass: 80,
    sections: [
      {
        name: 'Từ vựng',
        minutes: 20,
        listening: false,
        groups: [
          {
            name: 'Đọc Kanji',
            ask: 'Chọn cách đọc.',
            tip: 'Ôn thẻ Kanji.',
            text: null,
            spoken: false,
            questions: [
              {
                text: 'この　{店}は　東京[とうきょう]です。',
                script: [],
                options: ['えき', 'みせ', 'いえ', 'へや'],
                answer: 2,
                why: '店 đọc là みせ.',
              },
            ],
          },
        ],
      },
      {
        name: 'Nghe',
        minutes: 30,
        listening: true,
        groups: [
          {
            name: 'Đáp lại ngay',
            ask: 'Nghe rồi chọn.',
            tip: 'Luyện nghe.',
            text: null,
            spoken: true,
            questions: [
              {
                text: null,
                script: [{ who: 'man', text: 'お国[くに]は？' }],
                options: ['ベトナムです。', 'あちらです。', 'はい。'],
                answer: 1,
                why: 'Hỏi nước.',
              },
            ],
          },
        ],
      },
    ],
  },
}

const ATTEMPT: ExamAttempt = {
  id: 1,
  answers: [1, 1],
  languageScore: 0,
  listeningScore: 60,
  passed: false,
  durationSeconds: 754,
  finishedAt: '2026-12-31T03:00:00Z',
}

function renderPage() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={['/exams/e1']}>
        <Routes>
          <Route path="/exams/:examKey" element={<ExamPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

async function handInSection() {
  click('Nộp phần này')
  fireEvent.click(await screen.findByRole('button', { name: 'Nộp' }))
}

describe('ExamPage', () => {
  beforeEach(() => {
    localStorage.clear()
    api.fetchExam.mockResolvedValue(EXAM)
    api.createExamAttempt.mockResolvedValue(ATTEMPT)
  })
  afterEach(() => vi.clearAllMocks())

  it('goes through the sections and shows nothing about the answers before the end', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu thi' }))
    fireEvent.click(screen.getByRole('radio', { name: 'えき' }))
    expect(screen.queryByText('店 đọc là みせ.')).not.toBeInTheDocument()
    await handInSection()

    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu phần này' }))
    // The options are heard, not read.
    expect(screen.queryByText('ベトナムです。')).not.toBeInTheDocument()
    click('Nghe câu 2')
    expect(vi.mocked(speakAll).mock.calls[0][0]).toEqual([
      'お国は？',
      'いち。ベトナムです。',
      'に。あちらです。',
      'さん。はい。',
    ])
    fireEvent.click(screen.getByRole('radio', { name: '1' }))
    await handInSection()

    expect(await screen.findByText('60/180 điểm')).toBeInTheDocument()
    expect(api.createExamAttempt).toHaveBeenCalledExactlyOnceWith('e1', {
      answers: [1, 1],
      listening: true,
      durationSeconds: expect.any(Number),
    })
    expect(screen.getByText('Ôn thẻ Kanji.')).toBeInTheDocument()
    expect(screen.getByText('店 đọc là みせ.')).toBeInTheDocument()
    expect(localStorage).toHaveLength(0)
  })

  it('plays each recording once, unless no sound came', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu thi' }))
    await handInSection()
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu phần này' }))

    click('Nghe câu 2')
    const listen = screen.getByRole('button', { name: 'Nghe câu 2' })
    expect(listen).toBeDisabled()
    vi.mocked(speakAll).mock.calls[0][2]?.onEnd?.('failed')
    await waitFor(() => expect(listen).toBeEnabled())
    click('Nghe câu 2')
    vi.mocked(speakAll).mock.calls[1][2]?.onEnd?.('ended')
    await waitFor(() => expect(listen).toHaveTextContent('Đã nghe'))
    expect(listen).toBeDisabled()
  })

  it('goes on after a reload, and closes a section whose time is up', async () => {
    const first = renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu thi' }))
    fireEvent.click(screen.getByRole('radio', { name: 'みせ' }))
    first.unmount()

    const second = renderPage()
    expect(await screen.findByRole('radio', { name: 'みせ' })).toBeChecked()
    second.unmount()

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 21 * 60_000)
    renderPage()
    expect(
      await screen.findByText('Phần tiếp theo: Nghe', undefined, { timeout: 3000 }),
    ).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('can leave the listening part out, and keeps the exam when it cannot be sent', async () => {
    api.createExamAttempt.mockRejectedValueOnce(new Error('offline'))
    api.createExamAttempt.mockResolvedValueOnce({ ...ATTEMPT, listeningScore: null, passed: null })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu thi' }))
    await handInSection()
    fireEvent.click(await screen.findByRole('button', { name: 'Bỏ phần nghe và nộp bài' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Nộp bài' }))
    expect(await screen.findByText('0/120 điểm')).toBeInTheDocument()
    expect(api.createExamAttempt.mock.calls[1][1].listening).toBe(false)
  })

  it('shows the last result with every question on demand', async () => {
    api.fetchExam.mockResolvedValue({ ...EXAM, attempts: [ATTEMPT] })
    renderPage()
    expect(await screen.findByText('60/180 điểm')).toBeInTheDocument()
    expect(screen.queryByText('Hỏi nước.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox'))
    const question = screen.getByText('Hỏi nước.').closest('li')!
    expect(within(question).getByLabelText('Đáp án đúng')).toBeInTheDocument()
  })

  it('offers Pro when the exam is locked', async () => {
    api.fetchExam.mockRejectedValue(new ApiError(403, 'Part of the Pro plan'))
    renderPage()
    expect(await screen.findByText('Phần tiếp theo thuộc gói Pro')).toBeInTheDocument()
  })
})
