import { describe, expect, it } from 'vitest'
import { languageTraits, readingLang } from './languages'

it('marks Pinyin as Chinese in latin letters, other readings as their language', () => {
  expect(readingLang('zh')).toBe('zh-Latn')
  expect(readingLang('ja')).toBe('ja')
  expect(readingLang('')).toBeUndefined()
})

describe('languageTraits', () => {
  it('writes Japanese with kana and without spaces', () => {
    expect(languageTraits('ja')).toEqual({ separatesWords: false, usesKana: true })
  })

  it('separates English words by spaces', () => {
    expect(languageTraits('en')).toEqual({ separatesWords: true, usesKana: false })
  })

  it('treats an unknown or missing language as written with spaces', () => {
    expect(languageTraits(undefined).separatesWords).toBe(true)
  })
})
