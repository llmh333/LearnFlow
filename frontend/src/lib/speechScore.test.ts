import { describe, expect, it } from 'vitest'
import { scoreBand } from './japaneseText'
import { speechScore } from './speechScore'

const EN = { code: 'en', separatesWords: true }
const ZH = { code: 'zh', separatesWords: false }
const JA = { code: 'ja', separatesWords: false }

describe('speechScore', () => {
  it.each([
    ['I do not like summer.', { text: 'I like summer.', reading: null }, EN],
    ['I like summer', { text: "I don't like summer.", reading: null }, EN],
    ['我爸爸不是医生', { text: '我爸爸是医生。', reading: 'Wǒ bàba shì yīshēng.' }, ZH],
    ['パンを食べます', { text: 'パンを食べません。', reading: 'パンをたべません。' }, JA],
  ])('"%s" with a "not" added or lost is a retry', (heard, sentence, language) => {
    const result = speechScore(heard, sentence, language)
    expect(result.reversed).toBe(true)
    expect(scoreBand(result.score)).toBe('retry')
  })

  it.each([
    ['I am 21 years old', { text: 'I am twenty-one years old.', reading: null }, EN],
    ['The book is 30 dollars', { text: 'The book is thirty dollars.', reading: null }, EN],
    ['14是14 40是40', { text: '十四是十四，四十是四十。', reading: null }, ZH],
    ['现在2点', { text: '现在两点。', reading: null }, ZH],
    ['7時に起きます', { text: '七時に起きます。', reading: 'しちじにおきます。' }, JA],
  ])('reads the digits of "%s" as words', (heard, sentence, language) => {
    expect(speechScore(heard, sentence, language)).toMatchObject({ text: heard, score: 100 })
  })

  it('is 100 for the sentence itself, contractions included', () => {
    expect(
      speechScore("I don't like summer", { text: 'I do not like summer.', reading: null }, EN),
    ).toEqual({ text: "I don't like summer", score: 100, reversed: false })
    expect(
      speechScore('我爸爸是医生', { text: '我爸爸是医生。', reading: 'Wǒ bàba shì yīshēng.' }, ZH)
        .score,
    ).toBe(100)
    expect(
      speechScore(
        'パンを食べません',
        { text: 'パンを食べません。', reading: 'パンをたべません。' },
        JA,
      ).score,
    ).toBe(100)
  })
})
