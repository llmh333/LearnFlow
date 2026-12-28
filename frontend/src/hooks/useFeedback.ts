import { useMutation } from '@tanstack/react-query'
import { createFeedback } from '@/api/feedback'

export function useCreateFeedback() {
  return useMutation({ mutationFn: createFeedback })
}
