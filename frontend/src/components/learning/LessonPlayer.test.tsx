import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LessonPlayer } from './LessonPlayer'
import type { Kana } from '@/types/domain'

vi.mock('@/components/review/WordStrokeOrder', () => ({
  WordStrokeOrder: ({ word }: { word: string }) => <div>strokes of {word}</div>,
}))

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `ja.kana.hira.${romaji}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'ya',
    position: id,
  }
}

const KANA = [kana(1, 'や', 'ya'), kana(2, 'ゆ', 'yu'), kana(3, 'よ', 'yo')]

describe('LessonPlayer', () => {
  it('introduces each kana, quizzes all of them and reports the score', () => {
    const onComplete = vi.fn()
    render(<LessonPlayer kana={KANA} onComplete={onComplete} />)

    expect(screen.getByText('strokes of や')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start practice' }))

    // Answer every question correctly: the shown kana tells which romaji is right.
    for (let i = 0; i < KANA.length; i++) {
      const shown = KANA.find((k) => screen.queryAllByText(k.character).length > 0)!
      fireEvent.click(screen.getByRole('button', { name: shown.romaji }))
      fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    }

    expect(screen.getByText('Score: 100%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(onComplete).toHaveBeenCalledWith(100)
  })
})
