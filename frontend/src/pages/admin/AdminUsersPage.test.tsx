import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminUsersPage } from './AdminUsersPage'
import * as adminApi from '@/api/admin'
import { ApiError } from '@/api/client'
import type { AdminUser } from '@/types/domain'

vi.mock('@/api/admin')

const LEARNER: AdminUser = {
  id: 7,
  email: 'lan@example.com',
  displayName: 'Lan',
  admin: false,
  emailVerified: true,
  createdAt: '2026-12-01T00:00:00Z',
  lockedAt: null,
  languageCode: 'ja',
  lastStudiedOn: null,
  lessonsDone: 0,
  proUntil: null,
  paidVnd: 0,
}
const OWNER: AdminUser = { ...LEARNER, id: 1, email: 'owner@example.com', admin: true }

async function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/users?q=example&filter=PRO&page=2']}>
        <AdminUsersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await screen.findByText('lan@example.com')
}

describe('AdminUsersPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(adminApi.fetchAdminUsers).mockResolvedValue({
      content: [LEARNER, OWNER],
      page: 1,
      size: 20,
      totalElements: 22,
      totalPages: 2,
    })
  })

  it('asks for the search, filter and page in the address', async () => {
    await renderPage()

    expect(adminApi.fetchAdminUsers).toHaveBeenCalledWith({
      query: 'example',
      filter: 'PRO',
      page: 1,
    })
  })

  it('deletes only once the email is typed', async () => {
    vi.mocked(adminApi.deleteUser).mockResolvedValue()
    await renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Khoá hoặc xoá lan@example.com' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Xoá tài khoản' }))

    const dialog = within(await screen.findByRole('dialog'))
    const confirm = dialog.getByRole('button', { name: 'Xoá hẳn' })
    expect(confirm).toBeDisabled()
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'lan@example.com' } })
    fireEvent.click(confirm)

    await waitFor(() => expect(vi.mocked(adminApi.deleteUser).mock.calls[0][0]).toBe(7))
    expect(await screen.findByText('Đã xoá tài khoản.')).toBeInTheDocument()
  })

  it('does not offer to lock or delete an admin', async () => {
    await renderPage()

    expect(screen.queryByRole('button', { name: 'Khoá hoặc xoá owner@example.com' })).toBeNull()
  })

  it('grants Pro at the monthly price and says when the payment was used before', async () => {
    vi.mocked(adminApi.grantPro).mockRejectedValue(new ApiError(409, 'Payment already used'))
    await renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Mở gói Pro cho lan@example.com' }))

    fireEvent.change(await screen.findByLabelText(/Số tháng/), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText('Mã giao dịch'), { target: { value: 'FT1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Mở gói' }))

    await waitFor(() =>
      expect(vi.mocked(adminApi.grantPro).mock.calls[0][0]).toEqual({
        userId: 7,
        months: 3,
        amountVnd: 177_000,
        reference: 'FT1',
      }),
    )
    expect(await screen.findByText('Mã này đã dùng rồi.')).toBeInTheDocument()
  })
})
