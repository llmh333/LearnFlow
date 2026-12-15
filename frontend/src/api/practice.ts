import { apiFetch } from './client'
import type {
  Dialogue,
  PracticeOptions,
  PracticeOverview,
  PracticeSession,
  PracticeSessionResult,
  Skill,
} from '@/types/domain'

/** The practice page: one card per skill, units, how many dialogues (D53). */
export function fetchPracticeOverview(): Promise<PracticeOverview> {
  return apiFetch<PracticeOverview>('/practice')
}

/** A session of one skill with the chosen length and source (D55). */
export function fetchPracticeSession(
  skill: Skill,
  options: PracticeOptions,
): Promise<PracticeSession> {
  const params = new URLSearchParams({
    size: String(options.size),
    source: options.source.toLowerCase(),
  })
  if (options.source === 'UNIT' && options.unit) params.set('unit', options.unit)
  return apiFetch<PracticeSession>(`/practice/${skill.toLowerCase()}?${params}`)
}

/** Dialogues of done lessons to role-play (D57). */
export function fetchDialogues(): Promise<Dialogue[]> {
  return apiFetch<Dialogue[]>('/practice/dialogues')
}

/** Saves a finished session or role-play: its attempts and its time (D58). */
export function createPracticeSession(result: PracticeSessionResult): Promise<void> {
  return apiFetch<void>('/practice/sessions', {
    method: 'POST',
    body: JSON.stringify(result),
  })
}
