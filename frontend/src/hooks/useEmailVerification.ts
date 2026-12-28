import { useMutation } from '@tanstack/react-query'
import * as authApi from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'

export function useRequestEmailVerification() {
  return useMutation({ mutationFn: authApi.requestEmailVerification })
}

export function useConfirmEmailVerification() {
  const updateUser = useAuthStore((state) => state.updateUser)
  return useMutation({ mutationFn: authApi.confirmEmailVerification, onSuccess: updateUser })
}
