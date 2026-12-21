import { describe, expect, it } from 'vitest'
import { languageTraits } from './languages'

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
