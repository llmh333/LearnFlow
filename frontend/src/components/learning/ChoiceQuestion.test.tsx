import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChoiceQuestion } from './ChoiceQuestion'

function renderQuestion(onAnswer = vi.fn()) {
  render(
    <ChoiceQuestion
      prompt={<span>か</span>}
      instruction="Pick the romaji"
      options={['ka', 'ki', 'sa', 'ta']}
      answer="ka"
      onAnswer={onAnswer}
    />,
  )
  return onAnswer
}

describe('ChoiceQuestion', () => {
  it('confirms a right answer and reports it on continue', () => {
    const onAnswer = renderQuestion()

    fireEvent.click(screen.getByRole('button', { name: 'ka' }))

    expect(screen.getByRole('status')).toHaveTextContent('Correct!')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onAnswer).toHaveBeenCalledWith(true, expect.any(Number))
  })

  it('shows the right answer after a wrong pick and locks the options', () => {
    const onAnswer = renderQuestion()

    fireEvent.click(screen.getByRole('button', { name: 'sa' }))

    expect(screen.getByRole('status')).toHaveTextContent('Answer: ka')
    expect(screen.getByRole('button', { name: 'ka' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onAnswer).toHaveBeenCalledWith(false, expect.any(Number))
  })
})
