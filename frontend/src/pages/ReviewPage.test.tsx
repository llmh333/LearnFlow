import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StudyLanguageContext, studyLanguageOf } from '@/hooks/useLanguages'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReviewPage } from './ReviewPage'
import { sentencePieces } from '@/lib/furigana'
import type { DueCards, DueMistakes, Kana, SentenceItem } from '@/types/domain'

vi.mock('@/components/review/WordStrokeOrder', () => ({
  WordStrokeOrder: () => <div>stroke order</div>,
}))

const submitReview = vi.fn()

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `ja.kana.hira.${romaji}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'a',
    position: id,
  }
}

const DUE: DueCards = {
  totalDue: 3,
  cards: [
    {
      cardId: 10,
      state: 'NEW',
      questionType: 'KANA_TO_ROMAJI',
      kana: kana(1, 'あ', 'a'),
      word: null,
      character: null,
      answer: 'a',
      options: ['a', 'i', 'u', 'e'],
    },
    {
      cardId: 11,
      state: 'REVIEW',
      questionType: 'AUDIO_TO_KANA',
      kana: kana(2, 'い', 'i'),
      word: null,
      character: null,
      answer: 'い',
      options: ['あ', 'い', 'う', 'え'],
    },
    {
      cardId: 12,
      state: 'REVIEW',
      questionType: 'WRITE_KANA',
      kana: kana(3, 'う', 'u'),
      word: null,
      character: null,
      answer: 'う',
      options: [],
    },
  ],
}

vi.mock('@/api/reviews', () => ({
  fetchDueCards: () => Promise.resolve(DUE),
  submitReview: (cardId: number, answer: unknown) => {
    submitReview(cardId, answer)
    return Promise.resolve({})
  },
}))

const finishPractice = vi.fn()
const DUE_MISTAKES: DueMistakes = { totalDue: 0, mistakes: [] }

vi.mock('@/api/mistakes', () => ({
  fetchDueMistakes: () => Promise.resolve(DUE_MISTAKES),
}))

vi.mock('@/api/practice', () => ({
  createPracticeSession: (result: unknown) => {
    finishPractice(result)
    return Promise.resolve()
  },
}))

const SENTENCE: SentenceItem = {
  id: 601,
  key: 'ja.sentence.s601',
  text: 'これは本です。',
  reading: 'これはほんです。',
  furigana: null,
  translationVi: 'Đây là quyển sách.',
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ReviewPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ReviewPage', () => {
  beforeEach(() => {
    submitReview.mockClear()
    finishPractice.mockClear()
    DUE_MISTAKES.totalDue = 0
    DUE_MISTAKES.mistakes = []
  })

  it('asks each card in its own way and sends each answer', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ReviewPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    // 1. See あ, pick its romaji (wrong on purpose).
    fireEvent.click(await screen.findByRole('button', { name: 'i' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    // 2. Hear い, pick the kana.
    expect(screen.getByText('Chọn chữ bạn nghe được')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'い' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    // 3. Write う, reveal the strokes and grade yourself.
    fireEvent.click(screen.getByRole('button', { name: 'Xem thứ tự nét' }))
    fireEvent.click(screen.getByRole('button', { name: 'Khó' }))

    expect(await screen.findByText('Xong! Bạn đã ôn 3 thẻ.')).toBeInTheDocument()
    expect(submitReview).toHaveBeenNthCalledWith(
      1,
      10,
      expect.objectContaining({ questionType: 'KANA_TO_ROMAJI', correct: false }),
    )
    expect(submitReview).toHaveBeenNthCalledWith(
      2,
      11,
      expect.objectContaining({ questionType: 'AUDIO_TO_KANA', correct: true }),
    )
    expect(submitReview).toHaveBeenNthCalledWith(3, 12, {
      questionType: 'WRITE_KANA',
      rating: 'HARD',
    })
  })

  it('asks word cards by meaning and by typing the reading', async () => {
    const word = {
      id: 7,
      key: 'ja.word.kitte',
      language: 'ja',
      written: '切手',
      reading: 'きって',
      meaningsVi: ['tem (thư)'],
      partOfSpeech: ['noun'],
      level: 'n5',
      note: null,
    }
    DUE.cards = [
      {
        cardId: 20,
        state: 'NEW',
        questionType: 'WORD_TO_MEANING',
        kana: null,
        word,
        character: null,
        answer: 'tem (thư)',
        options: ['tem (thư)', 'vé', 'trường học', 'một chút'],
      },
      {
        cardId: 21,
        state: 'REVIEW',
        questionType: 'MEANING_TO_KANA',
        kana: null,
        word,
        character: null,
        answer: 'きって',
        options: [],
      },
    ]
    DUE.totalDue = 2
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ReviewPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'tem (thư)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: 'kitte' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(await screen.findByText('Xong! Bạn đã ôn 2 thẻ.')).toBeInTheDocument()
    expect(submitReview).toHaveBeenNthCalledWith(
      1,
      20,
      expect.objectContaining({ questionType: 'WORD_TO_MEANING', correct: true }),
    )
    expect(submitReview).toHaveBeenNthCalledWith(
      2,
      21,
      expect.objectContaining({ questionType: 'MEANING_TO_KANA', correct: true }),
    )
  })

  it('asks a grammar cloze card with its blank and pattern', async () => {
    DUE.cards = [
      {
        cardId: 30,
        state: 'REVIEW',
        questionType: 'GRAMMAR_CLOZE',
        kana: null,
        word: null,
        character: null,
        grammar: {
          id: 1,
          key: 'ja.grammar.wa-desu',
          pattern: 'N1 は N2 です',
          meaningVi: 'N1 là N2',
          explanationVi: '',
          level: 'N5',
          examples: [],
        },
        sentence: SENTENCE,
        cloze: { before: 'これ', after: '本です。' },
        answer: 'は',
        options: ['は', 'が', 'を', 'に'],
      },
    ]
    DUE.totalDue = 1
    renderPage()

    expect(await screen.findByText('Chọn phần còn thiếu')).toBeInTheDocument()
    expect(screen.getByText('N1 は N2 です')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'は' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(await screen.findByText('Xong! Bạn đã ôn 1 thẻ.')).toBeInTheDocument()
    expect(submitReview).toHaveBeenCalledWith(
      30,
      expect.objectContaining({ questionType: 'GRAMMAR_CLOZE', correct: true }),
    )
  })

  it('runs the due mistakes after the cards and saves them as practice', async () => {
    DUE.cards = []
    DUE.totalDue = 0
    DUE_MISTAKES.totalDue = 1
    DUE_MISTAKES.mistakes = [
      {
        id: 5,
        source: 'EXERCISE',
        skill: 'WRITING',
        sentence: SENTENCE,
        kana: null,
        grammar: null,
        original: null,
        corrected: null,
        explanation: null,
        timesWrong: 1,
        fixes: 0,
        lastWrongAt: '2026-12-17T00:00:00Z',
        dueOn: '2026-12-18',
        resolvedAt: null,
      },
    ]
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Sửa lỗi (1)' }))
    for (const piece of sentencePieces(SENTENCE.text)) {
      fireEvent.click(screen.getByRole('button', { name: piece }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(await screen.findByText('Đã luyện lại các lỗi!')).toBeInTheDocument()
    expect(finishPractice).toHaveBeenCalledWith(
      expect.objectContaining({
        attempts: [{ skill: 'WRITING', sentenceId: 601, kanaId: undefined, score: 100 }],
      }),
    )
  })

  it('asks an English word by its spelling, ignoring case', async () => {
    const apple = {
      id: 9,
      key: 'en.word.apple',
      language: 'en',
      written: 'apple',
      reading: 'ˈæpəl',
      meaningsVi: ['quả táo'],
      partOfSpeech: ['noun'],
      level: 'A1',
      note: null,
    }
    DUE.cards = [
      {
        cardId: 40,
        state: 'REVIEW',
        questionType: 'MEANING_TO_SPELLING',
        kana: null,
        word: apple,
        character: null,
        answer: 'apple',
        options: [],
      },
    ]
    DUE.totalDue = 1
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <StudyLanguageContext.Provider value={studyLanguageOf('en')}>
            <ReviewPage />
          </StudyLanguageContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('quả táo')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Gõ từ này')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: ' Apple ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(await screen.findByText('Xong! Bạn đã ôn 1 thẻ.')).toBeInTheDocument()
    expect(submitReview).toHaveBeenCalledWith(
      40,
      expect.objectContaining({ questionType: 'MEANING_TO_SPELLING', correct: true }),
    )
  })
})
