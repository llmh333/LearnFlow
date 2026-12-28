import { apiFetch } from './client'
import type { PushConfig } from '@/types/domain'

export interface SubscribePushPayload {
  endpoint: string
  p256dh: string
  auth: string
}

export function fetchPushConfig(): Promise<PushConfig> {
  return apiFetch<PushConfig>('/push')
}

export function subscribePush(payload: SubscribePushPayload): Promise<void> {
  return apiFetch<void>('/push/subscribe', { method: 'POST', body: JSON.stringify(payload) })
}

export function unsubscribePush(endpoint: string): Promise<void> {
  return apiFetch<void>('/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint }) })
}
