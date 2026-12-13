import { apiFetch } from './client'
import type { PracticeSession, Skill } from '@/types/domain'

/** Five sentences from done lessons to practise one skill (D52). */
export function fetchPracticeSession(skill: Skill): Promise<PracticeSession> {
  return apiFetch<PracticeSession>(`/practice/${skill.toLowerCase()}`)
}
