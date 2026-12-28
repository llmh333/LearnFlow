import { apiFetch } from './client'
import type { FeedbackCategory } from '@/types/domain'

export interface CreateFeedbackPayload {
  category: FeedbackCategory
  message: string
  /** Path of the page the learner was on. */
  page: string
}

export function createFeedback(payload: CreateFeedbackPayload): Promise<void> {
  return apiFetch<void>('/feedback', { method: 'POST', body: JSON.stringify(payload) })
}
