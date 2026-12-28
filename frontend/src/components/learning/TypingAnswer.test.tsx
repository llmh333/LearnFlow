import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TypingAnswer } from './TypingAnswer'

function renderTyping(onAnswer = vi.fn()) {
  render(
    <TypingAnswer
      prompt={<span>cà phê</span>}
      instruction="Gõ từ này"
      answer="コーヒー"
      onAnswer={onAnswer}
    />,
  )
  return onAnswer
}

describe('TypingAnswer', () => {
  it('shows romaji as kana while typing and accepts it as the katakana reading', () => {
    const onAnswer = renderTyping()

    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: 'koohii' } })
    expect(screen.getByText('こおひい')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))

    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi!')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(onAnswer).toHaveBeenCalledWith(true, expect.any(Number))
  })

  it('shows the reading after a wrong answer', () => {
    const onAnswer = renderTyping()

    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: 'kohi' } })
    fireEvent.keyDown(screen.getByLabelText('Câu trả lời của bạn'), { key: 'Enter', code: 'Enter' })

    expect(screen.getByRole('status')).toHaveTextContent('Đáp án: コーヒー')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(onAnswer).toHaveBeenCalledWith(false, expect.any(Number))
  })

  it('cannot be checked while empty', () => {
    renderTyping()

    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled()
  })
})
