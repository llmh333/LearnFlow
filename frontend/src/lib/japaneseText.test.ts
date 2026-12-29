import { describe, expect, it } from 'vitest'
import {
  levenshtein,
  normalizeJapanese,
  pronunciationScore,
  scoreBand,
  similarity,
  soundsTheSame,
} from './japaneseText'

describe('normalizeJapanese', () => {
  it('drops punctuation and spaces and reads katakana as hiragana', () => {
    expect(normalizeJapanese('トイレは どこですか。')).toBe('といれはどこですか')
    expect(normalizeJapanese('すみません、「本」！')).toBe('すみません本')
  })
})

describe('levenshtein', () => {
  it('counts insertions, deletions and substitutions', () => {
    expect(levenshtein('', 'あい')).toBe(2)
    expect(levenshtein('ねこ', 'ねこ')).toBe(0)
    expect(levenshtein('ねこ', 'いぬ')).toBe(2)
    expect(levenshtein('がくせい', 'がくせ')).toBe(1)
  })
})

describe('pronunciationScore', () => {
  it('takes the better of the text and the reading', () => {
    expect(pronunciationScore('私は学生です', '私は学生です。', 'わたしはがくせいです。')).toBe(100)
    expect(
      pronunciationScore('わたしはがくせいです', '私は学生です。', 'わたしはがくせいです。'),
    ).toBe(100)
  })

  it('scores a near miss by edit distance', () => {
    // one character missing out of ten
    expect(similarity('わたしはがくせです', 'わたしはがくせいです')).toBe(90)
    expect(pronunciationScore('', '本です。', 'ほんです。')).toBe(0)
  })
})

describe('scoreBand', () => {
  it('splits at 80 and 50', () => {
    expect(scoreBand(80)).toBe('good')
    expect(scoreBand(79)).toBe('close')
    expect(scoreBand(50)).toBe('close')
    expect(scoreBand(49)).toBe('retry')
  })
})

describe('soundsTheSame', () => {
  it('accepts romaji typed by ear for a sentence with particles', () => {
    expect(soundsTheSame('korewa nan desuka', 'これはなんですか。')).toBe(true)
    expect(soundsTheSame('これはなんですか', 'これはなんですか。')).toBe(true)
    expect(soundsTheSame('korega nandesuka', 'これはなんですか。')).toBe(false)
    expect(soundsTheSame('  ', 'これ')).toBe(false)
  })
  it('takes わ え お only for the particles, not inside a word (D114)', () => {
    const furigana = 'つまは花[はな]が好[す]きです。'
    const reading = 'つまははながすきです。'
    expect(soundsTheSame('tsuma wa hana ga suki desu', reading, furigana)).toBe(true)
    expect(soundsTheSame('つまははながすきです', reading, furigana)).toBe(true)
    expect(soundsTheSame('つまはわながすきです', reading, furigana)).toBe(false)
    expect(
      soundsTheSame('gakkoue ikimasu', 'がっこうへいきます。', '学校[がっこう]へ行[い]きます。'),
    ).toBe(true)
    expect(soundsTheSame('えやです', 'へやです。', '部屋[へや]です。')).toBe(false)
    expect(soundsTheSame('わい、そうです', 'はい、そうです。')).toBe(false)
    expect(soundsTheSame('くつおはきます', 'くつをはきます。')).toBe(true)
    expect(soundsTheSame('くつをわきます', 'くつをはきます。')).toBe(false)
    expect(soundsTheSame('konnichiwa', 'こんにちは。')).toBe(true)
  })
})
