import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AiQuotaNotice } from './AiQuotaNotice'
import type { AiUsage } from '@/api/ai'
import { ApiError } from '@/api/client'
import { resetTime } from '@/lib/resetTime'
import type { Plan } from '@/types/domain'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

let usage: AiUsage = { used: 20, limit: 20 }
let plan: Plan = { limited: false, proUntil: null }
vi.mock('@/api/ai', () => ({ fetchAiUsage: () => Promise.resolve(usage) }))
vi.mock('@/api/billing', () => ({ fetchPlan: () => Promise.resolve(plan) }))

const Providers = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter>{children}</MemoryRouter>
  </QueryClientProvider>
)

describe('AiQuotaNotice', () => {
  it('renders nothing when there is no error', () => {
    const { container } = render(
      <Providers>
        <AiQuotaNotice error={null} />
      </Providers>,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders regular error alert for generic non-429 error', () => {
    render(
      <Providers>
        <AiQuotaNotice error={new ApiError(500, 'Internal Server Error')} />
      </Providers>,
    )

    expect(screen.getByText(/AI chưa trả lời được/)).toBeInTheDocument()
    expect(screen.queryByTestId('ai-quota-exceeded-notice')).not.toBeInTheDocument()
  })

  it('renders rich 429 quota notice with timezone and study alternatives', async () => {
    const onOpenProfile = vi.fn()
    const quotaError = new ApiError(
      429,
      'Daily AI limit of 20 requests reached. It resets at midnight in your time zone.',
    )

    render(
      <Providers>
        <AiQuotaNotice
          error={quotaError}
          userTimezone="Asia/Ho_Chi_Minh"
          onOpenProfile={onOpenProfile}
        />
      </Providers>,
    )

    const notice = screen.getByTestId('ai-quota-exceeded-notice')
    expect(notice).toBeInTheDocument()
    expect(screen.getByText(/Đã dùng hết lượt AI hôm nay/i)).toBeInTheDocument()
    expect(screen.queryByText(/429/)).not.toBeInTheDocument()
    expect(await screen.findByText('20 lượt gọi AI')).toBeInTheDocument()
    expect(screen.getByText(/00:00 \(nửa đêm\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Asia\/Ho_Chi_Minh/i)).toBeInTheDocument()

    // Vocabulary CTA button
    const vocabBtn = screen.getByRole('button', { name: /Ôn tập Từ vựng JLPT/i })
    fireEvent.click(vocabBtn)
    expect(mockNavigate).toHaveBeenCalledWith('/vocabulary')

    // Profile timezone button
    const profileBtn = screen.getByRole('button', { name: /Xem múi giờ tài khoản/i })
    fireEvent.click(profileBtn)
    expect(onOpenProfile).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Nhắn để mở gói Pro' })).not.toBeInTheDocument()
  })

  it('tells a free learner when the week ends and how to get Pro', async () => {
    const resetsAt = '2027-01-07T02:30:00Z'
    usage = { used: 30, limit: 30, weekly: true, resetsAt }
    plan = { limited: true, proUntil: null }

    render(
      <Providers>
        <AiQuotaNotice error={new ApiError(429, 'Weekly AI limit of 30 requests reached.')} />
      </Providers>,
    )

    expect(await screen.findByText(/Đã dùng hết lượt AI tuần này/)).toBeInTheDocument()
    expect(screen.getByText(resetTime(resetsAt))).toBeInTheDocument()
    expect(screen.queryByText(/00:00/)).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Nhắn để mở gói Pro' })).toBeInTheDocument()
  })
})
