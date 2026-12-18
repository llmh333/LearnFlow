import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPracticeSession,
  fetchDialogues,
  fetchPracticeOverview,
  fetchPracticeSession,
} from '@/api/practice'
import { learningKeys } from './useLearning'
import { mistakeKeys } from './useMistakes'
import type { PracticeOptions, PracticeSessionResult, Skill } from '@/types/domain'

export const practiceKeys = {
  all: ['practice'] as const,
  overview: () => [...practiceKeys.all, 'overview'] as const,
  session: (skill: Skill, options: PracticeOptions) =>
    [...practiceKeys.all, 'session', skill, options] as const,
  dialogues: () => [...practiceKeys.all, 'dialogues'] as const,
}

export function usePracticeOverview() {
  return useQuery({ queryKey: practiceKeys.overview(), queryFn: fetchPracticeOverview })
}

/**
 * A practice session, loaded once `options` are chosen; not refetched behind the learner's back
 * while they answer it.
 */
export function usePracticeSession(skill: Skill, options: PracticeOptions | null) {
  return useQuery({
    queryKey: practiceKeys.session(skill, options ?? { size: 10, source: 'MIXED' }),
    queryFn: () => fetchPracticeSession(skill, options!),
    enabled: options !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
}

export function useDialogues() {
  return useQuery({ queryKey: practiceKeys.dialogues(), queryFn: fetchDialogues })
}

/** Saves a session (D58); the practice page, Today and progress change with it. */
export function useFinishPractice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (result: PracticeSessionResult) => createPracticeSession(result),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: practiceKeys.overview() }),
        queryClient.invalidateQueries({ queryKey: practiceKeys.dialogues() }),
        queryClient.invalidateQueries({ queryKey: learningKeys.today() }),
        queryClient.invalidateQueries({ queryKey: learningKeys.progress() }),
        queryClient.invalidateQueries({ queryKey: mistakeKeys.all }),
      ]),
  })
}
