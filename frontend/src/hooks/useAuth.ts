import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as authApi from '@/api/auth'
import { unsubscribeBrowser } from '@/lib/webPush'
import { useAuthStore } from '@/stores/authStore'

export const authKeys = {
  me: ['auth', 'me'] as const,
}

export function useAuth() {
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const setAuth = useAuthStore((state) => state.setAuth)
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const queryClient = useQueryClient()

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => setAuth(data.token, data.user),
  })

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => setAuth(data.token, data.user),
  })

  const changePasswordMutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: (data) => setAuth(data.token, data.user),
  })

  const deleteAccountMutation = useMutation({
    mutationFn: authApi.deleteAccount,
    onSuccess: () => {
      void unsubscribeBrowser().catch(() => {})
      clearAuth()
      queryClient.clear()
    },
  })

  async function logout() {
    try {
      await authApi.logout()
    } finally {
      // Sign out locally even if the server is unreachable; drop the previous user's cached data.
      clearAuth()
      queryClient.clear()
      // The next person on this browser must not get this learner's reminders. The server learns it
      // from the push service, which refuses the next one.
      void unsubscribeBrowser().catch(() => {})
    }
  }

  return {
    isAuthenticated: status === 'authenticated',
    user,
    register: registerMutation,
    login: loginMutation,
    changePassword: changePasswordMutation,
    deleteAccount: deleteAccountMutation,
    logout,
  }
}
