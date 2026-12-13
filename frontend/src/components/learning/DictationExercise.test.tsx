import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DictationExercise } from './DictationExercise'
import type { SentenceItem } from '@/types/domain'

const speak = vi.fn()
vi.mock('@/lib/speech', () => ({
  speak: (...args: unknown[]) => speak(...args),
  isSpeechSupported: () => true,
}))

const SENTENCE: SentenceItem = {
  id: 1,
  key: 's1',
  text: 'これは何ですか。',
  reading: 'これはなんですか。',
  furigana: 'これは何[なん]ですか。',
  translationVi: 'Cái này là cái gì?',
}

describe('DictationExercise', () => {
  it('plays the sentence at the chosen speed', () => {
    render(<DictationExercise sentence={SENTENCE} onDone={vi.fn()} />)
    fireEvent.click(screen.getByText('0.7×'))
    fireEvent.click(screen.getByRole('button', { name: 'Play the sentence' }))
    expect(speak).toHaveBeenCalledWith('これは何ですか。', 'ja', { rate: 0.7 })
  })

  it('accepts romaji typed by ear', () => {
    const onDone = vi.fn()
    render(<DictationExercise sentence={SENTENCE} onDone={onDone} />)
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'korewa nandesuka' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status')).toHaveTextContent('Correct!')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onDone).toHaveBeenCalledWith(true)
  })

  it('shows the sentence and its reading when wrong', () => {
    render(<DictationExercise sentence={SENTENCE} onDone={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'sore' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status')).toHaveTextContent('これは何ですか。 (これはなんですか。)')
  })
})
