import { describe, expect, it } from 'vitest'
import { chinesePieces, matchesSpokenPinyin, numberedToMarked } from './pinyin'

describe('numberedToMarked', () => {
  it('puts the mark on the right vowel', () => {
    expect(numberedToMarked('ni3 hao3')).toBe('nǐ hǎo')
    expect(numberedToMarked('xue2 sheng5')).toBe('xué sheng')
    expect(numberedToMarked('dou1')).toBe('dōu')
    expect(numberedToMarked('liu4')).toBe('liù')
    expect(numberedToMarked('nv3 er2')).toBe('nǚ ér')
  })
})

describe('matchesSpokenPinyin, one word', () => {
  it('accepts marks or numbers, ignoring case and spacing', () => {
    expect(matchesSpokenPinyin('nǐ hǎo', 'nǐ hǎo')).toBe(true)
    expect(matchesSpokenPinyin('ni3hao3', 'nǐ hǎo')).toBe(true)
    expect(matchesSpokenPinyin(' NI3 HAO3 ', 'nǐ hǎo')).toBe(true)
    expect(matchesSpokenPinyin("nv3'er2", "nǚ'ér")).toBe(true)
  })
  it('accepts the tone the syllabus prints for 一 and 不', () => {
    expect(matchesSpokenPinyin('yí xià', 'yī xià')).toBe(true)
    expect(matchesSpokenPinyin('yi4 dian3r', 'yī diǎnr')).toBe(true)
    expect(matchesSpokenPinyin('bu2 yao4', 'bù yào')).toBe(true)
  })
  it('rejects a wrong or missing tone and an empty answer', () => {
    expect(matchesSpokenPinyin('ni hao', 'nǐ hǎo')).toBe(false)
    expect(matchesSpokenPinyin('yi4 xia4', 'yī xià')).toBe(false)
    expect(matchesSpokenPinyin('', 'nǐ hǎo')).toBe(false)
  })
})

describe('matchesSpokenPinyin', () => {
  it('accepts dictionary tones, as marks or numbers', () => {
    expect(matchesSpokenPinyin('ni3 hao3', 'Nǐ hǎo!')).toBe(true)
    expect(matchesSpokenPinyin('nǐ hǎo', 'Nǐ hǎo!')).toBe(true)
  })
  it('accepts the tones as they are said in a row', () => {
    expect(matchesSpokenPinyin('ni2 hao3', 'Nǐ hǎo!')).toBe(true)
    expect(matchesSpokenPinyin('wo3 bu2 shi4 lao3 shi1', 'Wǒ bù shì lǎoshī.')).toBe(true)
    expect(matchesSpokenPinyin('yi2 ge4 ren2', 'yī gè rén')).toBe(true)
    expect(matchesSpokenPinyin('yi4 ben3 shu1', 'yī běn shū')).toBe(true)
  })
  it('rejects any other tone, letter or a missing tone', () => {
    expect(matchesSpokenPinyin('ni4 hao3', 'Nǐ hǎo!')).toBe(false)
    expect(matchesSpokenPinyin('ni3 hao2', 'Nǐ hǎo!')).toBe(false)
    expect(matchesSpokenPinyin('ni hao', 'Nǐ hǎo!')).toBe(false)
    expect(matchesSpokenPinyin('wo3 bu2 lai2', 'Wǒ bù lái.')).toBe(false)
    expect(matchesSpokenPinyin('', 'Nǐ hǎo!')).toBe(false)
  })
})

describe('whole sentences', () => {
  it('ignores the punctuation of a sentence', () => {
    expect(matchesSpokenPinyin('ni3 hao3 ni3 ne', 'Nǐ hǎo, nǐ ne?')).toBe(true)
  })
  it('cuts Chinese into words, punctuation on the word before, final stop dropped', () => {
    expect(chinesePieces('书在桌子上。')).toEqual(['书', '在', '桌子', '上'])
    expect(chinesePieces('我叫小明，你呢？')).toEqual(['我', '叫', '小明，', '你', '呢'])
  })
})
