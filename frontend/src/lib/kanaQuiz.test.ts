import { describe, expect, it } from 'vitest'
import { buildRomajiQuiz, scorePercent, shuffle } from './kanaQuiz'
import type { Kana } from '@/types/domain'

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `ja.kana.hira.${romaji}${id}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'a',
    position: id,
  }
}

const POOL = [
  kana(1, 'あ', 'a'),
  kana(2, 'い', 'i'),
  kana(3, 'う', 'u'),
  kana(4, 'え', 'e'),
  kana(5, 'お', 'o'),
  kana(6, 'じ', 'ji'),
  kana(7, 'ぢ', 'ji'),
]

/** Deterministic pseudo-random source. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

describe('kanaQuiz', () => {
  it('asks each kana at most once with four distinct options including the answer', () => {
    const quiz = buildRomajiQuiz(POOL.slice(0, 5), POOL, 5, seeded(1))

    expect(quiz).toHaveLength(5)
    expect(new Set(quiz.map((q) => q.kana.id)).size).toBe(5)
    for (const q of quiz) {
      expect(q.options).toHaveLength(4)
      expect(q.options).toContain(q.kana.romaji)
      expect(new Set(q.options).size).toBe(4)
    }
  })

  it('fills a three-kana lesson with other romaji, its own first', () => {
    const three = [kana(1, 'わ', 'wa'), kana(2, 'を', 'wo'), kana(3, 'ん', 'n')]
    for (const q of buildRomajiQuiz(three, three, 3, seeded(3))) {
      expect(new Set(q.options).size).toBe(4)
      expect(q.options).toEqual(expect.arrayContaining(['wa', 'wo', 'n']))
    }
  })

  it('never offers a second option that reads the same as the answer', () => {
    const quiz = buildRomajiQuiz([POOL[5]], POOL, 1, seeded(3))

    expect(quiz[0].options.filter((o) => o === 'ji')).toHaveLength(1)
  })

  it('limits the number of questions to the requested count', () => {
    expect(buildRomajiQuiz(POOL, POOL, 3, seeded(2))).toHaveLength(3)
  })

  it('shuffles without losing items', () => {
    expect(shuffle([1, 2, 3, 4], seeded(5)).sort()).toEqual([1, 2, 3, 4])
  })

  it('scores as a rounded percentage', () => {
    expect(scorePercent(2, 3)).toBe(67)
    expect(scorePercent(0, 0)).toBe(0)
  })
})
