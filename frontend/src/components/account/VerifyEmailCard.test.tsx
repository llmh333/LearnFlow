import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VerifyEmailCard } from './VerifyEmailCard'
import { ApiError } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'

const request = vi.fn()
const confirm = vi.fn()

vi.mock('@/api/auth', () => ({
  requestEmailVerification: () => request(),
  confirmEmailVerification: (code: string) => confirm(code),
}))

const USER = { id: 1, email: 'lan@example.com', displayName: 'Lan', emailVerified: false }

function renderCard() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <VerifyEmailCard />
    </QueryClientProvider>,
  )
}

async function enterCode() {
  fireEvent.click(screen.getByRole('button', { name: 'Gửi mã' }))
  expect(await screen.findByText(/lan@example\.com/)).toBeInTheDocument()
  screen.getAllByRole('textbox').forEach((box, i) => {
    fireEvent.input(box, { target: { value: String(i + 1) } })
  })
  fireEvent.click(screen.getByRole('button', { name: 'Xác minh' }))
}

describe('VerifyEmailCard', () => {
  beforeEach(() => {
    request.mockReset().mockResolvedValue(undefined)
    confirm.mockReset()
    useAuthStore.getState().setAuth('token', USER)
  })

  it('disappears once the emailed code is accepted', async () => {
    confirm.mockResolvedValue({ ...USER, emailVerified: true })
    const { container } = renderCard()
    await enterCode()

    await waitFor(() => expect(container).toBeEmptyDOMElement())
    expect(confirm).toHaveBeenCalledWith('123456')
  })

  it('says so when the code is wrong', async () => {
    confirm.mockRejectedValue(
      new ApiError(400, 'Validation failed', { code: 'Invalid or expired code' }),
    )
    renderCard()
    await enterCode()

    expect(await screen.findByText('Mã chưa đúng hoặc đã hết hạn.')).toBeInTheDocument()
  })

  it('shows nothing to a verified learner', () => {
    useAuthStore.getState().setAuth('token', { ...USER, emailVerified: true })
    const { container } = renderCard()

    expect(container).toBeEmptyDOMElement()
  })
})
