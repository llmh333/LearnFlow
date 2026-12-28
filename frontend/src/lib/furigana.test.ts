import { describe, expect, it } from 'vitest'
import { parseFurigana, sentencePieces, sentenceSegments } from './furigana'

describe('parseFurigana', () => {
  it('annotates each kanji run and leaves kana plain', () => {
    expect(parseFurigana('先生[せんせい]はあそこよ。')).toEqual([
      { text: '先生', reading: 'せんせい' },
      { text: 'はあそこよ。', reading: null },
    ])
  })

  it('keeps okurigana outside the annotated run', () => {
    expect(parseFurigana('食[た]べる')).toEqual([
      { text: '食', reading: 'た' },
      { text: 'べる', reading: null },
    ])
  })

  it('annotates Latin letters and the 々 mark', () => {
    expect(parseFurigana('CD[シーディー]と人々[ひとびと]')).toEqual([
      { text: 'CD', reading: 'シーディー' },
      { text: 'と', reading: null },
      { text: '人々', reading: 'ひとびと' },
    ])
  })

  it('is null for brackets that do not parse', () => {
    expect(parseFurigana('先生[せんせい')).toBeNull()
    expect(parseFurigana('先生]')).toBeNull()
    expect(parseFurigana('は[は]')).toBeNull()
    expect(parseFurigana('先生[]')).toBeNull()
  })
})

describe('sentenceSegments', () => {
  it('falls back to the plain text when furigana is missing or does not spell it', () => {
    expect(sentenceSegments('これです。', null)).toEqual([{ text: 'これです。', reading: null }])
    expect(sentenceSegments('先生です。', '学生[がくせい]です。')).toEqual([
      { text: '先生です。', reading: null },
    ])
  })
})

describe('sentencePieces', () => {
  it('keeps each word with its particle and drops the final stop', () => {
    expect(sentencePieces('私は学生です。')).toEqual(['私は', '学生', 'です'])
    expect(sentencePieces('これは何ですか。')).toEqual(['これは', '何', 'ですか'])
    expect(sentencePieces('あの時計は先生のですか。')).toEqual([
      'あの',
      '時計は',
      '先生の',
      'ですか',
    ])
  })

  it('keeps the kana ending of a word on the word', () => {
    expect(sentencePieces('友達と学校へ行きました。')).toEqual(['友達と', '学校へ', '行きました'])
    expect(sentencePieces('学校の後ろに駅があります。')).toEqual([
      '学校の',
      '後ろに',
      '駅が',
      'あります',
    ])
    expect(sentencePieces('毎朝お茶を飲みます。')).toEqual(['毎朝', 'お茶を', '飲みます'])
    expect(sentencePieces('ここに書いてください。')).toEqual(['ここに', '書いて', 'ください'])
    expect(sentencePieces('静かな町でした。')).toEqual(['静かな', '町', 'でした'])
  })

  it('treats katakana as a word and keeps commas on the piece before', () => {
    expect(sentencePieces('すみません、トイレはどこですか。')).toEqual([
      'すみません、',
      'トイレは',
      'どこですか',
    ])
  })

  it('returns a kana-only sentence as one piece', () => {
    expect(sentencePieces('おはようございます。')).toEqual(['おはようございます'])
  })
})
