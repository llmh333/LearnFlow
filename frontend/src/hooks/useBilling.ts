import { useQuery } from '@tanstack/react-query'
import * as billingApi from '@/api/billing'

export const billingKeys = { plan: ['billing', 'plan'] as const }

export function usePlan() {
  return useQuery({ queryKey: billingKeys.plan, queryFn: billingApi.fetchPlan })
}
