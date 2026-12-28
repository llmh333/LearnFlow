import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FeedbackDialog } from './FeedbackDialog'

const createFeedback = vi.fn()
vi.mock('@/api/feedback', () => ({ createFeedback: (p: unknown) => createFeedback(p) }))

beforeEach(() => {
  createFeedback.mockReset()
  render(
    <MemoryRouter initialEntries={['/lessons/ja.kana.u01.l01']}>
      <QueryClientProvider client={new QueryClient()}>
        <FeedbackDialog open onClose={vi.fn()} />
      </QueryClientProvider>
    </MemoryRouter>,
  )
})

describe('FeedbackDialog', () => {
  it('sends the message with the page it was written on', async () => {
    createFeedback.mockResolvedValue(undefined)
    fireEvent.click(screen.getByRole('radio', { name: 'Bài học sai' }))
    fireEvent.change(screen.getByLabelText('Nội dung'), { target: { value: 'Sai nghĩa' } })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi góp ý' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Cảm ơn bạn')
    expect(createFeedback).toHaveBeenCalledWith({
      category: 'CONTENT',
      message: 'Sai nghĩa',
      page: '/lessons/ja.kana.u01.l01',
    })
  })

  it('keeps the text and says so when sending fails', async () => {
    createFeedback.mockRejectedValue(new Error('offline'))
    fireEvent.change(screen.getByLabelText('Nội dung'), { target: { value: 'Hi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi góp ý' }))

    expect(await screen.findByText('Chưa gửi được. Bạn thử lại nhé.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nội dung')).toHaveValue('Hi')
  })
})
