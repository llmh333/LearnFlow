import { describe, expect, it } from 'vitest'
import { buildLessonQuiz } from './lessonQuiz'
import type { HanCharacterItem, LessonDetail, SentenceItem, WordItem } from '@/types/domain'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function word(id: number, written: string | null, reading: string, meaning: string): WordItem {
  return {
    id,
    key: `ja.word.${id}`,
    language: 'ja',
    written,
    reading,
    meaningsVi: [meaning],
    partOfSpeech: [],
    level: 'n5',
    note: null,
  }
}

function kanji(id: number, character: string, meaning: string): HanCharacterItem {
  return {
    id,
    key: `ja.kanji.${character}`,
    language: 'ja',
    character,
    meaningsVi: [meaning],
    hanViet: [],
    onReadings: [],
    kunReadings: [],
    strokeCount: null,
    level: 'n5',
  }
}

function sentence(id: number, text: string, translation: string): SentenceItem {
  return {
    id,
    key: `ja.sentence.${id}`,
    text,
    reading: null,
    furigana: null,
    translationVi: translation,
  }
}

const LESSON: LessonDetail = {
  key: 'ja.n5.u01.l01',
  title: 'Lesson',
  unitKey: 'ja.n5.u01',
  courseKey: 'ja.course.n5',
  state: 'AVAILABLE',
  passage: null,
  grammarQuestions: [],
  kana: [],
  words: [
    word(1, '本', 'ほん', 'sách'),
    word(2, null, 'これ', 'cái này'),
    word(3, '辞書', 'じしょ', 'từ điển'),
    word(4, '雑誌', 'ざっし', 'tạp chí'),
  ],
  characters: [kanji(10, '本', 'sách, gốc')],
  grammar: [],
  sentences: [
    sentence(20, 'これは本です。', 'Đây là sách.'),
    sentence(21, 'それは辞書です。', 'Đó là từ điển.'),
  ],
}

describe('buildLessonQuiz', () => {
  it('asks every kind of item with its answer among distinct options', () => {
    const quiz = buildLessonQuiz(LESSON, seeded(1))

    expect(quiz.map((q) => q.kind).sort()).toEqual([
      'kanji',
      'sentence',
      'sentence',
      'word',
      'word',
      'word',
      'word',
    ])
    for (const q of quiz) {
      expect(q.options).toContain(q.answer)
      expect(new Set(q.options).size).toBe(q.options.length)
      expect(q.options.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('never offers a kanji whose meanings overlap with the asked one', () => {
    const sky = { ...kanji(20, '天', 'trời'), meaningsVi: ['trời', 'bầu trời'] }
    const lesson = {
      ...LESSON,
      words: [],
      sentences: [],
      grammar: [],
      characters: [
        sky,
        kanji(21, '空', 'bầu trời'),
        kanji(22, '山', 'núi'),
        kanji(23, '川', 'sông'),
      ],
    }
    const asked = buildLessonQuiz(lesson, seeded(3)).find((q) => q.text === '天')!

    expect([...asked.options].sort()).toEqual(['núi', 'sông', 'trời'])
  })

  it('shows furigana for words written with kanji only', () => {
    const quiz = buildLessonQuiz(LESSON, seeded(2))

    expect(quiz.find((q) => q.text === '本' && q.kind === 'word')?.reading).toBe('ほん')
    expect(quiz.find((q) => q.text === 'これ')?.reading).toBeNull()
  })

  it('never offers a distractor that overlaps the answer', () => {
    const kanjiQuestion = buildLessonQuiz(LESSON, seeded(6)).find((q) => q.kind === 'kanji')!

    expect(kanjiQuestion.answer).toBe('sách, gốc')
    expect(kanjiQuestion.options).not.toContain('sách')
  })

  it('caps the number of questions', () => {
    expect(buildLessonQuiz(LESSON, seeded(3), 3)).toHaveLength(3)
  })

  it('drops questions that would have a single option', () => {
    const lonely: LessonDetail = {
      ...LESSON,
      words: [LESSON.words[0]],
      characters: [],
      sentences: [],
    }

    expect(buildLessonQuiz(lonely, seeded(4))).toEqual([])
  })

  it('always has room for up to three grammar questions, one per point first', () => {
    const cloze = (grammarKey: string, id: number) => ({
      grammarKey,
      sentence: sentence(id, `s${id}`, `câu ${id}`),
      cloze: { before: '', after: '本です。' },
      answer: 'これは',
      options: ['これは', 'それは'],
    })
    const words = Array.from({ length: 14 }, (_, i) =>
      word(100 + i, `w${i}`, `r${i}`, `nghĩa-${i}-`),
    )
    const quiz = buildLessonQuiz(
      {
        ...LESSON,
        words,
        grammarQuestions: [cloze('a', 30), cloze('a', 31), cloze('a', 32), cloze('b', 33)],
      },
      seeded(6),
    )
    expect(quiz).toHaveLength(10)
    const grammar = quiz.filter((q) => q.kind === 'grammar').map((q) => q.key.split(':')[0])
    expect(grammar.sort()).toEqual(['a', 'a', 'b'])

    // A lesson with more points asks every one of them (D122).
    const four = ['a', 'b', 'c', 'd'].map((key, i) => cloze(key, 40 + i))
    const all = buildLessonQuiz({ ...LESSON, words, grammarQuestions: four }, seeded(6))
    expect(all.filter((q) => q.kind === 'grammar')).toHaveLength(4)
  })
})
