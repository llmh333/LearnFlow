import { apiFetch } from './client'
import type { AdminStats, AdminUser, AdminUserFilter, PageResponse } from '@/types/domain'

export interface AdminUsersQuery {
  query: string
  filter: AdminUserFilter
  page: number
}

export function fetchAdminStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>('/admin/stats')
}

export function fetchAdminUsers({
  query,
  filter,
  page,
}: AdminUsersQuery): Promise<PageResponse<AdminUser>> {
  const params = new URLSearchParams({ query, filter, page: String(page) })
  return apiFetch<PageResponse<AdminUser>>(`/admin/users?${params}`)
}

export function lockUser(userId: number): Promise<void> {
  return apiFetch<void>(`/admin/users/${userId}/lock`, { method: 'POST' })
}

export function unlockUser(userId: number): Promise<void> {
  return apiFetch<void>(`/admin/users/${userId}/unlock`, { method: 'POST' })
}

/** Erases the account and its learning data; there is no way back. */
export function deleteUser(userId: number): Promise<void> {
  return apiFetch<void>(`/admin/users/${userId}`, { method: 'DELETE' })
}

export interface GrantProPayload {
  userId: number
  months: number
  amountVnd: number
  /** The bank transfer; the server takes each one once. */
  reference: string
}

export function grantPro({ userId, ...body }: GrantProPayload): Promise<void> {
  return apiFetch<void>(`/admin/users/${userId}/pro`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
