import { describe, expect, it } from 'vitest'
import { scoreBand } from './japaneseText'
import { speechScore } from './speechScore'

const EN = { code: 'en', separatesWords: true }
const ZH = { code: 'zh', separatesWords: false }
const JA = { code: 'ja', separatesWords: false }

const en = (heard: string, text: string) => speechScore(heard, { text, reading: null }, EN)
const zh = (heard: string, text: string) => speechScore(heard, { text, reading: null }, ZH)
const ja = (heard: string, text: string, reading: string) =>
  speechScore(heard, { text, reading }, JA)

const OVERTIME = [
  '今日は残業しなくてもいいです。',
  'きょうはざんぎょうしなくてもいいです。',
] as const

describe('speechScore', () => {
  it.each([
    ['こっぷをよっつください', 'コップを三[みっ]つください。', 'みっ', 'よっ'],
    ['しちじにおきます', '四時[よじ]に 起[お]きます。', 'よじ', 'しちじ'],
    ['じゅうじにおきます', '十二時[じゅうにじ]に 起[お]きます。', 'じゅうにじ', 'じゅうじ'],
  ])('hears another number said in kana: %s', (heard, furigana, expected, said) => {
    const text = furigana.replace(/\[[^\]]*\]| /g, '')
    const reading = furigana.replace(/[^\p{sc=Hira}\p{sc=Kana}\p{P}\s]+\[([^\]]*)\]| /gu, '$1')
    const result = speechScore(heard, { text, reading, furigana }, JA)
    expect(result).toMatchObject({ issue: 'number', changes: [{ expected, heard: said }] })
    expect(result.score).toBeLessThanOrEqual(60)
  })

  it.each(['しちじにおきます', 'ななじにおきます', '七時に起きます', '7時におきます'])(
    'takes %s for 七時に起きます',
    (heard) => {
      const sentence = {
        text: '七時に起きます。',
        reading: 'しちじにおきます。',
        furigana: '七時[しちじ]に起[お]きます。',
      }
      const result = speechScore(heard, sentence, JA)
      expect(result.issue).toBeNull()
      expect(scoreBand(result.score)).not.toBe('retry')
    },
  )

  it.each([
    en('I do not like summer.', 'I like summer.'),
    en('I like summer', "I don't like summer."),
    en("I wouldn't like a bottle of juice.", 'I would like a bottle of juice.'),
    en('I wouldn’t like a bottle of juice.', 'I would like a bottle of juice.'),
    en("She hasn't finished", 'She has finished.'),
    en('Yes, I am not', 'No, I am not.'),
    zh('我爸爸不是医生', '我爸爸是医生。'),
    ja('パンを食べます', 'パンを食べません。', 'パンをたべません。'),
    ja('今日は残業してもいいです', ...OVERTIME),
    ja('残業しなければなりません', '残業してはいけません。', 'ざんぎょうしてはいけません。'),
  ])('a "not" added or lost is a retry: %o', (result) => {
    expect(result.issue).toBe('negation')
    expect(scoreBand(result.score)).toBe('retry')
  })

  it.each([
    [en('The book is thirteen dollars.', 'The book is thirty dollars.'), 'thirty', 'thirteen'],
    [en('The book is $13', 'The book is thirty dollars.'), 'thirty', 'thirteen'],
    [en('I am thirty years old.', 'I am twenty years old.'), 'twenty', 'thirty'],
    [en('I wake up at 7:00', "I wake up at six o'clock."), 'six', 'seven'],
    [en('I am years old.', 'I am twenty years old.'), 'twenty', ''],
    [ja('パンは三百円です', 'パンは二百円です。', 'パンはにひゃくえんです。'), '二', '三'],
    [ja('4時に起きます', '七時に起きます。', 'しちじにおきます。'), '七', '四'],
    [zh('我想买4本书', '我想买三本书。'), '三', '四'],
  ])('another number is not good, and is named: %o', (result, expected, heard) => {
    expect(result).toMatchObject({ issue: 'number', changes: [{ expected, heard }] })
    expect(scoreBand(result.score)).toBe('close')
  })

  it.each([
    [en('She work in a big hospital', 'She works in a big hospital.'), 'works', 'work'],
    [en('I go to the market with my mother', 'I went to the market with my mother.'), 'went', 'go'],
    [en('I am went to stay for three days', 'I am going to stay for three days.'), 'going', 'went'],
    [en('I am go to stay for three days', 'I am going to stay for three days.'), 'going', 'go'],
    [en('I am going to school by the bus', 'I am going to school by bus.'), '', 'the'],
    [ja('妻が花は好きです', '妻は花が好きです。', 'つまははながすきです。'), 'は', 'が'],
    [
      ja('昨日学校に行きます', '昨日学校に行きました。', 'きのうがっこうにいきました。'),
      'した',
      'す',
    ],
    [zh('我去商店买东西', '我去商店买东西了。'), '了', ''],
  ])('another particle, tense or form is not good, and is named: %o', (result, expected, heard) => {
    expect(result.issue).toBe('grammar')
    expect(result.changes[0]).toEqual({ expected, heard })
    expect(scoreBand(result.score)).not.toBe('good')
  })

  it.each([
    en('I am 21 years old', 'I am twenty-one years old.'),
    en('The book is $30', 'The book is thirty dollars.'),
    en('The book is 100 years old', 'The book is a hundred years old.'),
    en('I wake up at 6:00', "I wake up at six o'clock."),
    en('Today is June 10th', 'Today is June tenth.'),
    en('Today is June 10', 'Today is June tenth.'),
    en("I'd like a bottle of juice", 'I would like a bottle of juice.'),
    en("He's been to Japan", 'He has been to Japan.'),
    en("I don't like summer", 'I do not like summer.'),
    zh('14是14 40是40', '十四是十四，四十是四十。'),
    zh('现在2点', '现在两点。'),
    zh('1 2 3', '一二三。'),
    zh('123', '一二三。'),
    zh('678910', '六七八九十。'),
    zh('他是医生', '她是医生。'),
    ja('7時に起きます', '七時に起きます。', 'しちじにおきます。'),
    ja('1,200円です', '千二百円です。', 'せんにひゃくえんです。'),
    ja('3時30分に会います', '三時半に会います。', 'さんじはんにあいます。'),
    ja('ひとりで行きます', '一人で行きます。', 'ひとりでいきます。'),
    ja('今日は残業しなくてもいいです', ...OVERTIME),
  ])('the same sentence written another way has no issue: %o', (result) => {
    expect(result.issue).toBeNull()
    expect(scoreBand(result.score)).toBe('good')
  })

  it('does not read a whole number as numbers counted in a row', () => {
    expect(zh('123', '一百二十三。').score).toBe(100)
    expect(zh('105块', '一百零五块。').score).toBe(100)
  })

  it('does not call "No" left out a reversed answer', () => {
    expect(en("I'm not a student", "No, I'm not a student.").issue).not.toBe('negation')
  })
})
