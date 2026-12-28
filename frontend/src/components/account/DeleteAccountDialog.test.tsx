import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import { DeleteAccountDialog } from './DeleteAccountDialog'

const remove = vi.fn()
vi.mock('@/api/auth', async (original) => ({
  ...(await original<typeof import('@/api/auth')>()),
  deleteAccount: (password: string) => remove(password),
}))

beforeEach(() => {
  remove.mockReset()
  useAuthStore
    .getState()
    .setAuth('token', { id: 1, email: 'a@example.com', displayName: 'A', emailVerified: true })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteAccountDialog open onClose={vi.fn()} />
    </QueryClientProvider>,
  )
})

function submit(password: string) {
  fireEvent.change(screen.getByLabelText('Nhập mật khẩu để xác nhận'), {
    target: { value: password },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }))
}

describe('DeleteAccountDialog', () => {
  it('signs the learner out once the account is gone', async () => {
    remove.mockResolvedValue(undefined)
    submit('password123')

    await waitFor(() => expect(useAuthStore.getState().status).toBe('anonymous'))
    expect(remove).toHaveBeenCalledWith('password123')
  })

  it('stays signed in when the password is wrong', async () => {
    remove.mockRejectedValue(
      new ApiError(400, 'Password is incorrect', { password: 'Password is incorrect' }),
    )
    submit('nope')

    expect(await screen.findByText('Mật khẩu chưa đúng.')).toBeInTheDocument()
    expect(useAuthStore.getState().status).toBe('authenticated')
  })
})
