import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as reviewsApi from '@/api/reviews'
import type { ReviewAnswer } from '@/types/domain'

export const reviewKeys = {
  all: ['reviews'] as const,
  due: (limit: number) => [...reviewKeys.all, 'due', limit] as const,
}

export function useDueCards(limit = 20) {
  return useQuery({
    queryKey: reviewKeys.due(limit),
    queryFn: () => reviewsApi.fetchDueCards(limit),
    // A session works through a fixed batch; refetching mid-session would reshuffle the cards.
    refetchOnWindowFocus: false,
  })
}

/** No invalidation here: the review page refetches once the batch is done. */
export function useSubmitReview() {
  return useMutation({
    mutationFn: ({ cardId, answer }: { cardId: number; answer: ReviewAnswer }) =>
      reviewsApi.submitReview(cardId, answer),
  })
}

export function useAddWordToReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reviewsApi.addWordToReview,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewKeys.all }),
  })
}
