import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { KanaGrid } from './KanaGrid'
import type { Kana, KanaProgress } from '@/types/domain'

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `ja.kana.hira.${romaji}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'a',
    position: id,
  }
}

const CELLS: KanaProgress[] = [
  { kana: kana(1, 'あ', 'a'), mastery: 'MASTERED' },
  { kana: kana(2, 'い', 'i'), mastery: 'LEARNING' },
  { kana: kana(3, 'う', 'u'), mastery: 'NOT_STARTED' },
]

describe('KanaGrid', () => {
  it('shows every kana with how well it is known', () => {
    render(<KanaGrid cells={CELLS} />)

    expect(screen.getByRole('button', { name: 'あ a, Mastered' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'い i, Learning' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'う u, Not started' })).toBeInTheDocument()
  })

  it('reports the tapped kana', () => {
    const onSelect = vi.fn()
    render(<KanaGrid cells={CELLS} onSelect={onSelect} />)

    fireEvent.click(screen.getByRole('button', { name: /い i/ }))

    expect(onSelect).toHaveBeenCalledWith(CELLS[1].kana)
  })
})
