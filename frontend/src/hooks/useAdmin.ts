import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as adminApi from '@/api/admin'
import { ApiError } from '@/api/client'

export const adminKeys = {
  all: ['admin'] as const,
  stats: ['admin', 'stats'] as const,
  users: (query: adminApi.AdminUsersQuery) => ['admin', 'users', query] as const,
}

/** An answer such as 403 will not change by asking again; a dropped connection may. */
const retry = (count: number, error: Error) => count < 2 && !(error instanceof ApiError)

export function useAdminStats() {
  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: adminApi.fetchAdminStats,
    staleTime: 60_000,
    retry,
  })
}

export function useAdminUsers(query: adminApi.AdminUsersQuery) {
  return useQuery({
    queryKey: adminKeys.users(query),
    queryFn: () => adminApi.fetchAdminUsers(query),
    placeholderData: keepPreviousData,
    retry,
  })
}

export function useAdminActions() {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: adminKeys.all })
  return {
    lock: useMutation({ mutationFn: adminApi.lockUser, onSuccess }),
    unlock: useMutation({ mutationFn: adminApi.unlockUser, onSuccess }),
    remove: useMutation({ mutationFn: adminApi.deleteUser, onSuccess }),
    grantPro: useMutation({ mutationFn: adminApi.grantPro, onSuccess }),
  }
}
