import { describe, expect, it } from 'vitest'
import { pageAfterSwitch } from './languageSwitch'

describe('pageAfterSwitch', () => {
  it.each([
    '/today',
    '/courses',
    '/review',
    '/practice',
    '/practice/listening',
    '/practice/roleplay',
    '/vocabulary',
    '/grammar',
    '/mistakes',
    '/ai-tutor',
    '/me',
  ])('stays on %s', (path) => {
    expect(pageAfterSwitch(path, 'en.course.a1')).toBe(path)
  })

  it.each([
    '/kana',
    '/placement',
    '/courses/ja.course.n5',
    '/courses/ja.course.n5/units/ja.n5.u01/test',
    '/courses/ja.course.n5/units/ja.n5.u01/task',
    '/lessons/ja.n5.u01.l01',
  ])('opens the current course of the new language from %s', (path) => {
    expect(pageAfterSwitch(path, 'en.course.a1')).toBe('/courses/en.course.a1')
  })

  it('opens the Kana page when that is the current course', () => {
    expect(pageAfterSwitch('/courses/en.course.a1', 'ja.course.kana')).toBe('/kana')
  })

  it('opens the course list when the current course is unknown', () => {
    expect(pageAfterSwitch('/lessons/ja.n5.u01.l01', null)).toBe('/courses')
  })

  it.each([
    ['/practice/roleplay/ja.passage.1', '/practice/roleplay'],
    ['/exams/ja.exam.n5.1', '/practice'],
    ['/grammar/ja.grammar.desu', '/grammar'],
  ])('goes from %s to the list it came from', (path, expected) => {
    expect(pageAfterSwitch(path)).toBe(expected)
  })
})
