import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TypingAnswer } from './TypingAnswer'

function renderTyping(onAnswer = vi.fn()) {
  render(
    <TypingAnswer
      prompt={<span>cà phê</span>}
      instruction="Type the word"
      answer="コーヒー"
      onAnswer={onAnswer}
    />,
  )
  return onAnswer
}

describe('TypingAnswer', () => {
  it('shows romaji as kana while typing and accepts it as the katakana reading', () => {
    const onAnswer = renderTyping()

    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'koohii' } })
    expect(screen.getByText('こおひい')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))

    expect(screen.getByRole('status')).toHaveTextContent('Correct!')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onAnswer).toHaveBeenCalledWith(true, expect.any(Number))
  })

  it('shows the reading after a wrong answer', () => {
    const onAnswer = renderTyping()

    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'kohi' } })
    fireEvent.keyDown(screen.getByLabelText('Your answer'), { key: 'Enter', code: 'Enter' })

    expect(screen.getByRole('status')).toHaveTextContent('Answer: コーヒー')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onAnswer).toHaveBeenCalledWith(false, expect.any(Number))
  })

  it('cannot be checked while empty', () => {
    renderTyping()

    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled()
  })
})
