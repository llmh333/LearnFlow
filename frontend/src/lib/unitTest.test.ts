import { describe, expect, it } from 'vitest'
import {
  buildCourseTest,
  buildUnitTest,
  courseTestScore,
  unitTestScore,
  type TestQuestion,
} from './unitTest'
import type { GrammarQuestion, Kana, SentenceItem, UnitTest, WordItem } from '@/types/domain'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const NAMES = ['apple', 'bread', 'chair', 'door', 'eagle', 'fish', 'grape', 'house', 'ink', 'jam']

function word(lesson: number, i: number): WordItem {
  return {
    id: lesson * 100 + i,
    key: `en.word.${lesson}.${i}`,
    language: 'en',
    written: `${NAMES[i]}${lesson}`,
    reading: `/${NAMES[i]}${lesson}/`,
    meaningsVi: [`nghĩa ${NAMES[i]} số ${lesson}`],
    partOfSpeech: ['noun'],
    level: 'a1',
    note: null,
  }
}

function sentence(lesson: number, i: number): SentenceItem {
  return {
    id: lesson * 100 + 50 + i,
    key: `en.sentence.${lesson}.${i}`,
    furigana: null,
    text: `We see the ${NAMES[i]} in room ${lesson} today.`,
    reading: null,
    translationVi: `Hôm nay chúng tôi thấy ${NAMES[i]} trong phòng ${lesson}.`,
  }
}

function lesson(n: number): UnitTest['lessons'][number] {
  return {
    key: `l${n}`,
    title: `Lesson ${n}`,
    unitKey: 'u1',
    courseKey: 'c1',
    kana: [],
    words: NAMES.slice(0, 8).map((_, i) => word(n, i)),
    characters: [],
    grammar: [
      {
        id: n,
        key: `g${n}`,
        pattern: 'in + place',
        meaningVi: 'ở',
        explanationVi: '',
        level: 'a1',
        examples: [sentence(n, 0), sentence(n, 1)],
      },
    ],
    sentences: [2, 3, 4, 5].map((i) => sentence(n, i)),
    passage: {
      key: `p${n}`,
      kind: 'DIALOGUE',
      title: 'Talk',
      gist: [],
      question: null,
      answers: [],
      lines: [6, 7, 8].map((i) => ({ speaker: 'Mai', sentence: sentence(n, i) })),
    },
  }
}

const lessons = [1, 2, 3, 4].map(lesson)
const grammarQuestions: GrammarQuestion[] = lessons.flatMap((l) =>
  l.grammar[0].examples.map((s) => ({
    grammarKey: l.grammar[0].key,
    sentence: s,
    cloze: { before: s.text.split(' in ')[0], after: s.text.split(' in ')[1] },
    answer: 'in',
    options: ['in', 'on', 'at'],
  })),
)

function sentenceOf(q: TestQuestion): string | null {
  if (q.kind === 'cloze') return q.question.sentence.text
  if (q.kind === 'read') return q.sentence.text
  if (q.kind === 'gap') return q.answer
  return q.kind === 'exercise' && 'sentence' in q.exercise ? q.exercise.sentence.text : null
}

describe('buildUnitTest', () => {
  it.each([1, 2, 3, 4, 5])('asks words, grammar, listening and reading (seed %i)', (seed) => {
    const sections = buildUnitTest({ lessons, grammarQuestions }, { random: seeded(seed) })

    expect(sections.map((s) => [s.label, s.questions.length])).toEqual([
      ['Từ vựng', 10],
      ['Ngữ pháp', 6],
      ['Nghe', 6],
      ['Đọc', 5],
    ])
    const [words, grammar] = sections
    // Half of the words are typed, not picked.
    expect(words.questions.filter((q) => q.kind === 'type')).toHaveLength(5)
    // Every grammar point of the unit is asked.
    const asked = grammar.questions.flatMap((q) =>
      q.kind === 'cloze' ? q.question.grammarKey : [],
    )
    expect(asked.sort()).toEqual(['g1', 'g2', 'g3', 'g4'])
    // Every lesson has a word in the test.
    const text = JSON.stringify(words)
    for (const n of [1, 2, 3, 4]) expect(text).toMatch(new RegExp(`[a-z]${n}"`))
    // No sentence twice, and every choice has its answer once among the options.
    const all = sections.flatMap((s) => s.questions)
    const sentences = all.map(sentenceOf).filter((s) => s !== null)
    expect(new Set(sentences).size).toBe(sentences.length)
    for (const q of all) {
      if (!('options' in q)) continue
      expect(new Set(q.options).size).toBe(q.options.length)
      expect(q.options).toContain(q.answer)
    }
  })

  it('leaves listening out without sound', () => {
    const sections = buildUnitTest({ lessons, grammarQuestions }, { sound: false })
    expect(sections.map((s) => s.label)).toEqual(['Từ vựng', 'Ngữ pháp', 'Đọc'])
  })

  it('asks a kana unit by eye, by ear and in writing', () => {
    const rows = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko', 'wo']
    const kana = [...'あいうえおかきくけこを'].map((character, i): Kana => ({
      id: i,
      key: character,
      character,
      romaji: rows[i],
      script: 'HIRAGANA',
      group: 'BASIC',
      row: 'a',
      position: i,
    }))
    const sections = buildUnitTest({
      lessons: [{ ...lesson(1), kana, words: [], grammar: [], sentences: [], passage: null }],
      grammarQuestions: [],
    })
    expect(sections.map((s) => s.label)).toEqual(['Đọc', 'Nghe', 'Viết'])
    // お and を sound the same, so neither is asked by ear.
    expect(JSON.stringify(sections[1])).not.toMatch(/"answer":"[おを]"/)
  })

  it('asks a course of both scripts by ear and in writing too, one kana per sound by ear', () => {
    const kana = ([...'あいうえアイウエ'] as string[]).map(
      (character, i) =>
        ({
          id: i,
          key: character,
          character,
          romaji: 'aiue'[i % 4],
          script: i < 4 ? 'HIRAGANA' : 'KATAKANA',
        }) as Kana,
    )
    const sections = buildUnitTest({
      lessons: [{ ...lesson(1), kana, words: [], grammar: [], sentences: [], passage: null }],
      grammarQuestions: [],
    })
    expect(sections.map((s) => [s.label, s.questions.length])).toEqual([
      ['Đọc', 8],
      ['Nghe', 4],
      ['Viết', 8],
    ])
  })

  it('has the words of a kana unit written down by ear', () => {
    const kana = { id: 1, key: 'k', character: 'きゃ', romaji: 'kya' } as Kana
    const words = ['おちゃ', 'きょう', 'しゃしん'].map((text, i) => ({
      ...sentence(1, i),
      key: `ja.sentence.${i}`,
      text,
      reading: text,
    }))
    const sections = buildUnitTest({
      lessons: [
        { ...lesson(1), kana: [kana], words: [], grammar: [], sentences: words, passage: null },
      ],
      grammarQuestions: [],
    })
    const byEar = sections.find((s) => s.label === 'Nghe từ')!.questions
    expect(byEar).toHaveLength(3)
    expect(byEar.every((q) => q.kind === 'exercise' && q.exercise.kind === 'dictation')).toBe(true)
  })
})

describe('unitTestScore', () => {
  it('counts full parts the same and a small part less', () => {
    expect(
      unitTestScore([
        { correct: 10, total: 10 },
        { correct: 2, total: 5 },
      ]),
    ).toBe(70)
    expect(
      unitTestScore([
        { correct: 10, total: 10 },
        { correct: 0, total: 1 },
      ]),
    ).toBe(83)
    expect(unitTestScore([])).toBe(0)
  })
})

describe('buildCourseTest', () => {
  it('asks twenty questions, evenly many per ability', () => {
    const sections = buildCourseTest({ lessons, grammarQuestions }, { random: seeded(4) })
    expect(sections.map((s) => [s.label, s.questions.length])).toEqual([
      ['Từ vựng', 5],
      ['Ngữ pháp', 5],
      ['Nghe', 5],
      ['Đọc', 5],
    ])
  })
})

describe('courseTestScore', () => {
  it('passes on the whole, but never with an ability under half', () => {
    const part = (correct: number) => ({ correct, total: 4 })
    expect(courseTestScore([4, 4, 4, 2, 2].map(part), 80)).toBe(80)
    expect(courseTestScore([4, 4, 4, 4, 1].map(part), 80)).toBe(79)
    expect(courseTestScore([4, 4, 2, 2, 2].map(part), 80)).toBe(70)
  })
})
