import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as accountApi from '@/api/account'

export const accountKeys = {
  all: ['account'] as const,
  profile: () => [...accountKeys.all, 'profile'] as const,
}

export function useProfile(enabled = true) {
  return useQuery({ queryKey: accountKeys.profile(), queryFn: accountApi.fetchProfile, enabled })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: accountApi.updateProfile,
    onSuccess: (profile) => queryClient.setQueryData(accountKeys.profile(), profile),
  })
}

/** Queries that do not depend on the study language and survive a switch. */
// Literal keys: importing languageKeys here would make the two hook modules import each other.
const LANGUAGE_FREE_KEYS = new Set<unknown>([accountKeys.all[0], 'languages', 'auth'])

/**
 * Switches the study language on the server (D70) and drops every cached learning query, so no
 * page shows the previous language's courses, cards or mistakes.
 */
export function useChangeStudyLanguage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => accountApi.updateProfile({ studyLanguage: code }),
    onSuccess: async (profile) => {
      queryClient.setQueryData(accountKeys.profile(), profile)
      await queryClient.resetQueries({
        predicate: (query) => !LANGUAGE_FREE_KEYS.has(query.queryKey[0]),
      })
    },
  })
}
