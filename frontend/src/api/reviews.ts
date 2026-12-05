import { apiFetch } from './client'
import type { DueCards, ReviewAnswer, ReviewResult } from '@/types/domain'

export function fetchDueCards(limit = 20): Promise<DueCards> {
  return apiFetch<DueCards>(`/reviews/due?limit=${limit}`)
}

export function submitReview(cardId: number, answer: ReviewAnswer): Promise<ReviewResult> {
  return apiFetch<ReviewResult>(`/reviews/${cardId}`, {
    method: 'POST',
    body: JSON.stringify(answer),
  })
}
