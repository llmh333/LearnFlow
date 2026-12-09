import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LessonPlayer } from './LessonPlayer'
import type { Kana, LessonDetail, WordItem } from '@/types/domain'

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

function lesson(partial: Partial<LessonDetail>): LessonDetail {
  return {
    key: 'l',
    title: 'Lesson',
    unitKey: 'u',
    courseKey: 'c',
    state: 'AVAILABLE',
    kana: [],
    words: [],
    characters: [],
    grammar: [],
    sentences: [],
    ...partial,
  }
}

function word(id: number, written: string | null, reading: string, meaning: string): WordItem {
  return {
    id,
    key: `ja.word.${id}`,
    language: 'ja',
    written,
    reading,
    meaningsVi: [meaning],
    partOfSpeech: ['noun'],
    level: 'n5',
    note: id === 1 ? 'A pronunciation note.' : null,
  }
}

describe('LessonPlayer', () => {
  it('introduces each kana, quizzes all of them and reports the score', () => {
    const onComplete = vi.fn()
    render(<LessonPlayer lesson={lesson({ kana: KANA })} onComplete={onComplete} />)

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

  it('teaches words with furigana and notes, then quizzes their meanings', () => {
    const words = [
      word(1, '切手', 'きって', 'tem'),
      word(2, '切符', 'きっぷ', 'vé'),
      word(3, null, 'ちょっと', 'một chút'),
    ]
    const onComplete = vi.fn()
    render(<LessonPlayer lesson={lesson({ words })} onComplete={onComplete} />)

    expect(screen.getByText('New word 1 / 3')).toBeInTheDocument()
    expect(screen.getByText('きって')).toBeInTheDocument()
    expect(screen.getByText('A pronunciation note.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start practice' }))

    for (let i = 0; i < words.length; i++) {
      expect(screen.getByText('Pick the meaning')).toBeInTheDocument()
      const shown = words.find((w) => screen.queryAllByText(w.written ?? w.reading).length > 0)!
      fireEvent.click(screen.getByRole('button', { name: shown.meaningsVi[0] }))
      fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    }

    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(onComplete).toHaveBeenCalledWith(100)
  })
})
