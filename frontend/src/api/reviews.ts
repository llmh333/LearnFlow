import { apiFetch } from './client'
import type { AddWordResult, DueCards, ReviewAnswer, ReviewResult } from '@/types/domain'

export function fetchDueCards(limit = 20): Promise<DueCards> {
  return apiFetch<DueCards>(`/reviews/due?limit=${limit}`)
}

export function submitReview(cardId: number, answer: ReviewAnswer): Promise<ReviewResult> {
  return apiFetch<ReviewResult>(`/reviews/${cardId}`, {
    method: 'POST',
    body: JSON.stringify(answer),
  })
}

/** Adds a dictionary word to the user's reviews; `created` is false when it already had a card. */
export function addWordToReview(wordId: number): Promise<AddWordResult> {
  return apiFetch<AddWordResult>(`/reviews/words/${wordId}`, { method: 'POST' })
}
