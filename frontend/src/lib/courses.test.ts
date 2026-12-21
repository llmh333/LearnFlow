import { describe, expect, it } from 'vitest'
import { courseLevelLabel } from './courses'

describe('courseLevelLabel', () => {
  it('names the level from the course key', () => {
    expect(courseLevelLabel('ja.course.n5', 'ja')).toBe('N5')
    expect(courseLevelLabel('en.course.a1', 'en')).toBe('A1')
    expect(courseLevelLabel('ja.course.kana', 'ja')).toBe('Kana')
  })

  it("falls back to the language's default level without a course", () => {
    expect(courseLevelLabel(null, 'ja')).toBe('N5')
  })
})
