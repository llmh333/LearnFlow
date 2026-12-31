import { apiFetch } from './client'
import type { Plan } from '@/types/domain'

export function fetchPlan(): Promise<Plan> {
  return apiFetch<Plan>('/billing/plan')
}
