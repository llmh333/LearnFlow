import { useQuery } from '@tanstack/react-query'
import { fetchPracticeSession } from '@/api/practice'
import type { Skill } from '@/types/domain'

export const practiceKeys = {
  all: ['practice'] as const,
  session: (skill: Skill) => [...practiceKeys.all, 'session', skill] as const,
}

/** A practice session; not refetched behind the learner's back while they answer it. */
export function usePracticeSession(skill: Skill) {
  return useQuery({
    queryKey: practiceKeys.session(skill),
    queryFn: () => fetchPracticeSession(skill),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
}
