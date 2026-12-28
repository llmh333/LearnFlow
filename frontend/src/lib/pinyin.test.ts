import { describe, expect, it } from 'vitest'
import { chinesePieces, matchesPinyin, numberedToMarked } from './pinyin'

describe('numberedToMarked', () => {
  it('puts the mark on the right vowel', () => {
    expect(numberedToMarked('ni3 hao3')).toBe('nǐ hǎo')
    expect(numberedToMarked('xue2 sheng5')).toBe('xué sheng')
    expect(numberedToMarked('dou1')).toBe('dōu')
    expect(numberedToMarked('liu4')).toBe('liù')
    expect(numberedToMarked('nv3 er2')).toBe('nǚ ér')
  })
})

describe('matchesPinyin', () => {
  it('accepts marks or numbers, ignoring case and spacing', () => {
    expect(matchesPinyin('nǐ hǎo', 'nǐ hǎo')).toBe(true)
    expect(matchesPinyin('ni3hao3', 'nǐ hǎo')).toBe(true)
    expect(matchesPinyin(' NI3 HAO3 ', 'nǐ hǎo')).toBe(true)
    expect(matchesPinyin("nv3'er2", "nǚ'ér")).toBe(true)
  })
  it('rejects a wrong or missing tone and an empty answer', () => {
    expect(matchesPinyin('ni hao', 'nǐ hǎo')).toBe(false)
    expect(matchesPinyin('ni2 hao3', 'nǐ hǎo')).toBe(false)
    expect(matchesPinyin('', 'nǐ hǎo')).toBe(false)
  })
})

describe('whole sentences', () => {
  it('ignores the punctuation of a sentence', () => {
    expect(matchesPinyin('ni3 hao3 ni3 ne', 'Nǐ hǎo, nǐ ne?')).toBe(true)
  })
  it('cuts Chinese into words, punctuation on the word before, final stop dropped', () => {
    expect(chinesePieces('书在桌子上。')).toEqual(['书', '在', '桌子', '上'])
    expect(chinesePieces('我叫小明，你呢？')).toEqual(['我', '叫', '小明，', '你', '呢'])
  })
})
