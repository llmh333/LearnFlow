import { describe, expect, it } from 'vitest'
import { resolveLanguageCode } from './courses'

describe('resolveLanguageCode', () => {
  const japaneseOnly = [{ code: 'ja' }]

  it('keeps a stored language the backend has enabled', () => {
    expect(resolveLanguageCode('ja', [{ code: 'en' }, { code: 'ja' }])).toBe('ja')
  })

  it('falls back to the first enabled language when the stored one has no content', () => {
    expect(resolveLanguageCode('en', japaneseOnly)).toBe('ja')
  })

  it('keeps the stored language when there is no list to check against', () => {
    expect(resolveLanguageCode('en', undefined)).toBe('en')
    expect(resolveLanguageCode('en', [])).toBe('en')
  })
})
