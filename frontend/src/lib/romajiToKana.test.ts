import { describe, expect, it } from 'vitest'
import { finishRomaji, matchesReading, normalizeKana, romajiToKana } from './romajiToKana'

describe('romajiToKana', () => {
  it.each([
    ['taberu', 'たべる'],
    ['shinbun', 'しんぶん'],
    ['sinbun', 'しんぶん'],
    ['kitte', 'きって'],
    ['matcha', 'まっちゃ'],
    ['gakkou', 'がっこう'],
    ['kyou', 'きょう'],
    ['ryokou', 'りょこう'],
    ['jisho', 'じしょ'],
    ['zisyo', 'じしょ'],
    ["kon'ya", 'こんや'],
    ['konnya', 'こんや'],
    ['konnichiha', 'こんにちは'],
    ['konnna', 'こんな'],
    ["sen'en", 'せんえん'],
    ['tsukue', 'つくえ'],
    ['tukue', 'つくえ'],
    ['ko-hi-', 'こーひー'],
    ['fooku', 'ふぉおく'],
  ])('%s → %s', (romaji, kana) => {
    expect(finishRomaji(romaji)).toBe(kana)
  })

  it('keeps a final n until the word is finished', () => {
    expect(romajiToKana('hon')).toBe('ほn')
    expect(finishRomaji('hon')).toBe('ほん')
  })

  it('leaves kana and unknown characters as typed', () => {
    expect(romajiToKana('たべru')).toBe('たべる')
    expect(romajiToKana('123')).toBe('123')
  })
})

describe('normalizeKana', () => {
  it('turns katakana and the long-vowel mark into plain hiragana', () => {
    expect(normalizeKana('コーヒー')).toBe('こおひい')
    expect(normalizeKana('テーブル')).toBe('てえぶる')
    expect(normalizeKana(' き って ')).toBe('きって')
  })
})

describe('matchesReading', () => {
  it('accepts romaji, hiragana or katakana for the same reading', () => {
    expect(matchesReading('koohii', 'コーヒー')).toBe(true)
    expect(matchesReading('コーヒー', 'コーヒー')).toBe(true)
    expect(matchesReading('kippu', 'きっぷ')).toBe(true)
    expect(matchesReading('hon', 'ほん')).toBe(true)
  })

  it('rejects a different or empty answer', () => {
    expect(matchesReading('kipu', 'きっぷ')).toBe(false)
    expect(matchesReading('  ', 'きっぷ')).toBe(false)
  })
})
