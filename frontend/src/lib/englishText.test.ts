import { describe, expect, it } from 'vitest'
import { matchesSpelling, sameWords, wordOverlapScore, wordsOf } from './englishText'

describe('wordsOf', () => {
  it('drops punctuation and case and spells out contractions', () => {
    expect(wordsOf("Hello, I don't know!")).toEqual(['hello', 'i', 'do', 'not', 'know'])
    expect(wordsOf('It’s a well-known café.')).toEqual(['it', "'s", 'a', 'well', 'known', 'café'])
  })
})

describe('sameWords', () => {
  it('takes a shortened word for any of its full forms, and digits for the number', () => {
    expect(sameWords("I'd like tea", 'I would like tea.')).toBe(true)
    expect(sameWords('It is 6 o’clock', "It's six o'clock.")).toBe(true)
    expect(sameWords("I wouldn't like tea", 'I would like tea.')).toBe(false)
    expect(sameWords('The book is $30.', 'The book is thirty dollars.')).toBe(true)
    expect(sameWords('Let us go', "Let's go.")).toBe(true)
    expect(sameWords('It us a new bag.', "It's a new bag.")).toBe(false)
  })
})

describe('wordOverlapScore', () => {
  it('is 100 for the same words whatever the punctuation or contraction', () => {
    expect(wordOverlapScore('i do not know', "I don't know.")).toBe(100)
  })

  it('takes off the share of a missing or wrong word', () => {
    expect(wordOverlapScore('my name Anna', 'My name is Anna.')).toBe(75)
    expect(wordOverlapScore('my game is Anna', 'My name is Anna.')).toBe(75)
  })

  it('counts words only in order, ignores fillers and takes off added words', () => {
    expect(wordOverlapScore('um my name is uh Anna', 'My name is Anna.')).toBe(100)
    expect(wordOverlapScore('Anna is name my', 'My name is Anna.')).toBe(25)
    expect(wordOverlapScore('my old name is Anna', 'My name is Anna.')).toBe(80)
  })

  it('is 0 when nothing was heard', () => {
    expect(wordOverlapScore('', 'Hello.')).toBe(0)
  })
})

describe('matchesSpelling', () => {
  it('ignores case, outer spaces and the kind of apostrophe', () => {
    expect(matchesSpelling('  Apple ', 'apple')).toBe(true)
    expect(matchesSpelling('o’clock', "o'clock")).toBe(true)
  })

  it('rejects another spelling or an empty answer', () => {
    expect(matchesSpelling('aple', 'apple')).toBe(false)
    expect(matchesSpelling('apples', 'apple')).toBe(false)
    expect(matchesSpelling('  ', 'apple')).toBe(false)
  })
})
