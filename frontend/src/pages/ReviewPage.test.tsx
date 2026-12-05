import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReviewPage } from './ReviewPage'
import type { DueCards, Kana } from '@/types/domain'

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
      options: ['a', 'i', 'u', 'e'],
    },
    {
      cardId: 11,
      state: 'REVIEW',
      questionType: 'AUDIO_TO_KANA',
      kana: kana(2, 'い', 'i'),
      options: ['あ', 'い', 'う', 'え'],
    },
    {
      cardId: 12,
      state: 'REVIEW',
      questionType: 'WRITE_KANA',
      kana: kana(3, 'う', 'u'),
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

describe('ReviewPage', () => {
  beforeEach(() => submitReview.mockClear())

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
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    // 2. Hear い, pick the kana.
    expect(screen.getByText('Pick the kana you hear')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'い' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    // 3. Write う, reveal the strokes and grade yourself.
    fireEvent.click(screen.getByRole('button', { name: 'Show stroke order' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hard' }))

    expect(await screen.findByText('Done: 3 cards reviewed.')).toBeInTheDocument()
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
})
