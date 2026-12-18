import { apiFetch } from './client'
import type { DueMistakes, Mistake, PageResponse } from '@/types/domain'

export type MistakeStatus = 'open' | 'resolved'

/** The mistake book (D60): open ones most recently wrong first, fixed ones most recently fixed. */
export function fetchMistakes(status: MistakeStatus, page = 0): Promise<PageResponse<Mistake>> {
  return apiFetch(`/mistakes?status=${status}&page=${page}&size=20`)
}

/** Mistakes due today, oldest first (D62). */
export function fetchDueMistakes(limit = 10): Promise<DueMistakes> {
  return apiFetch(`/mistakes/due?limit=${limit}`)
}
