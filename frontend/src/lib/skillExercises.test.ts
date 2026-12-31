import { describe, expect, it } from 'vitest'
import {
  canDictate,
  sameQuestion,
  buildKanaExercises,
  buildPracticeExercises,
  exerciseTarget,
  buildSkillParts,
  lessonSentences,
  mistakeParts,
  seededRandom,
} from './skillExercises'
import type { Kana, LessonDetail, Passage, Mistake, SentenceItem, WordItem } from '@/types/domain'

function sentence(id: number, text: string, reading: string, translationVi: string): SentenceItem {
  return { id, key: `s${id}`, text, reading, furigana: null, translationVi }
}

const S1 = sentence(1, '私は学生です。', 'わたしはがくせいです。', 'Tôi là sinh viên.')
const S2 = sentence(2, 'これは本です。', 'これはほんです。', 'Đây là quyển sách.')
const S3 = sentence(3, 'あれは何ですか。', 'あれはなんですか。', 'Kia là cái gì?')
const S4 = sentence(4, 'はい、そうです。', 'はい、そうです。', 'Vâng, đúng vậy.')

function lesson(overrides: Partial<LessonDetail> = {}): LessonDetail {
  return {
    key: 'ja.n5.u02.l01',
    title: 'L',
    unitKey: 'u',
    courseKey: 'c',
    state: 'AVAILABLE',
    kana: [],
    words: [],
    characters: [],
    grammar: [],
    sentences: [S1, S2],
    passage: {
      key: 'p',
      kind: 'DIALOGUE',
      title: 'Trong lớp học',
      gist: ['Hỏi về đồ vật', 'Đi chợ', 'Ăn tối'],
      question: 'Ai trả lời?',
      answers: ['Tanaka', 'Mai'],
      lines: [
        { speaker: 'Mai', sentence: S3 },
        { speaker: 'Tanaka', sentence: S4 },
        { speaker: 'Mai', sentence: S1 },
      ],
    },
    grammarQuestions: [],
    ...overrides,
  }
}

describe('seededRandom', () => {
  it('repeats for the same seed', () => {
    const a = seededRandom('x')
    const b = seededRandom('x')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(seededRandom('y')()).not.toBe(seededRandom('x')())
  })
})

describe('lessonSentences', () => {
  it('lists passage lines first and each sentence once', () => {
    expect(lessonSentences(lesson()).map((s) => s.id)).toEqual([3, 4, 1, 2])
  })
})

describe('buildSkillParts', () => {
  it('has no parts for a lesson without sentences', () => {
    expect(buildSkillParts(lesson({ sentences: [], passage: null }))).toEqual([])
  })

  it('builds the four parts in order and is the same every time', () => {
    const parts = buildSkillParts(lesson())
    expect(parts.map((p) => p.skill)).toEqual(['LISTENING', 'READING', 'SPEAKING', 'WRITING'])
    expect(buildSkillParts(lesson())).toEqual(parts)
  })

  it('starts reading with the passage, then asks about it and the meaning of its lines', () => {
    const reading = buildSkillParts(lesson()).find((p) => p.skill === 'READING')!
    expect(reading.exercises[0].kind).toBe('passage')
    expect(reading.exercises.slice(1).map((e) => e.kind)).toEqual([
      'passageChoice',
      'passageChoice',
      'readChoice',
      'readChoice',
    ])
    for (const e of reading.exercises.slice(3)) {
      if (e.kind !== 'readChoice') throw new Error()
      expect(e.options).toContain(e.answer)
      expect([S1, S3, S4].map((s) => s.translationVi)).toContain(e.answer)
    }
  })

  it('starts an assessment by reading with its text (D123)', () => {
    const l = lesson({ sentences: [] })
    const parts = buildSkillParts({
      ...l,
      words: [],
      grammar: [],
      passage: { ...l.passage!, kind: 'READING' },
    })
    expect(parts[0].skill).toBe('READING')
    expect(parts[0].exercises[0]).toMatchObject({ kind: 'passage', review: true })
  })

  it('dictates only short kana readings and builds only sentences with three pieces', () => {
    const parts = buildSkillParts(lesson())
    const listening = parts.find((p) => p.skill === 'LISTENING')!.exercises
    expect(listening.filter((e) => e.kind === 'dictation')).toHaveLength(2)
    const writing = parts.find((p) => p.skill === 'WRITING')!.exercises
    for (const e of writing) {
      if (e.kind !== 'build') throw new Error()
      expect(e.answer.length).toBeGreaterThanOrEqual(3)
      expect([...e.pieces].sort()).toEqual([...e.answer].sort())
      expect(e.pieces).not.toEqual(e.answer)
    }
  })

  it('reads plain sentences when the lesson has no passage', () => {
    const reading = buildSkillParts(lesson({ passage: null })).find((p) => p.skill === 'READING')!
    expect(reading.exercises.every((e) => e.kind === 'readChoice')).toBe(true)
  })
})

describe('buildPracticeExercises', () => {
  it('makes one exercise per sentence of the skill', () => {
    const sentences = [S1, S2, S3, S4]
    expect(buildPracticeExercises('SPEAKING', sentences).map((e) => e.kind)).toEqual(
      Array(4).fill('shadowing'),
    )
    expect(buildPracticeExercises('READING', sentences)).toHaveLength(4)
    // はい、そうです cuts into fewer than three pieces, so it is typed instead
    expect(buildPracticeExercises('WRITING', sentences).map((e) => e.kind)).toEqual([
      'build',
      'build',
      'build',
      'typeReading',
    ])
    expect(
      buildPracticeExercises('LISTENING', sentences).every((e) => e.skill === 'LISTENING'),
    ).toBe(true)
  })
})

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `k${id}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'a',
    position: id,
  }
}

const KANA = [kana(1, 'あ', 'a'), kana(2, 'い', 'i'), kana(3, 'う', 'u')]

describe('buildKanaExercises', () => {
  it('picks the kana heard among the others for listening (D56)', () => {
    const exercises = buildKanaExercises('LISTENING', KANA)
    expect(exercises).toHaveLength(3)
    for (const e of exercises) {
      if (e.kind !== 'kanaListen') throw new Error(e.kind)
      expect(e.options).toContain(e.kana.character)
      expect(e.answer).toBe(e.kana.character)
      expect(new Set(e.options).size).toBe(e.options.length)
    }
  })

  it('picks the romaji for reading and types the kana for writing', () => {
    const reading = buildKanaExercises('READING', KANA)
    expect(reading.every((e) => e.kind === 'kanaRead' && e.options.includes(e.kana.romaji))).toBe(
      true,
    )
    expect(buildKanaExercises('WRITING', KANA).map((e) => e.kind)).toEqual([
      'kanaWrite',
      'kanaWrite',
      'kanaWrite',
    ])
  })

  it('has no speaking, and no choice with a single kana', () => {
    expect(buildKanaExercises('SPEAKING', KANA)).toEqual([])
    expect(buildKanaExercises('READING', [KANA[0]])).toEqual([])
  })

  it('is the same for the same kana', () => {
    expect(buildKanaExercises('LISTENING', KANA)).toEqual(buildKanaExercises('LISTENING', KANA))
  })
})

describe('exerciseTarget', () => {
  it('names the kana or the sentence an exercise is about', () => {
    expect(exerciseTarget(buildKanaExercises('WRITING', KANA)[0])).toEqual({
      kanaId: 1,
      text: 'あ',
    })
    expect(exerciseTarget({ kind: 'shadowing', skill: 'SPEAKING', sentence: S1 })).toEqual({
      sentenceId: 1,
      text: '私は学生です。',
    })
  })
})

describe('mistakeParts', () => {
  const mistake = (id: number, extra: Partial<Mistake>): Mistake => ({
    id,
    source: 'EXERCISE',
    skill: null,
    sentence: null,
    kana: null,
    grammar: null,
    original: null,
    corrected: null,
    explanation: null,
    timesWrong: 1,
    fixes: 0,
    lastWrongAt: '2026-12-17T00:00:00Z',
    dueOn: '2026-12-18',
    resolvedAt: null,
    ...extra,
  })

  it('rebuilds due exercise mistakes per skill in part order, skipping AI ones', () => {
    const parts = mistakeParts([
      mistake(1, { skill: 'WRITING', sentence: S1 }),
      mistake(2, { skill: 'SPEAKING', sentence: S2 }),
      mistake(3, { skill: 'LISTENING', kana: KANA[0] }),
      mistake(4, { skill: 'LISTENING', kana: KANA[1] }),
      mistake(5, { source: 'AI_CONVERSATION', original: 'x', corrected: 'y' }),
    ])

    expect(parts.map((p) => p.skill)).toEqual(['LISTENING', 'SPEAKING', 'WRITING'])
    expect(parts[0].exercises.map((e) => e.kind)).toEqual(['kanaListen', 'kanaListen'])
    expect(parts[1].exercises).toEqual([{ kind: 'shadowing', skill: 'SPEAKING', sentence: S2 }])
    expect(exerciseTarget(parts[2].exercises[0])).toMatchObject({ sentenceId: 1 })
  })

  it('is empty without exercise mistakes', () => {
    expect(mistakeParts([])).toEqual([])
  })
})

describe('Chinese sentences', () => {
  it('are built back from their words, not shown as one piece', () => {
    const zh = sentence(9, '书在桌子上。', 'Shū zài zhuōzi shàng.', 'Sách ở trên bàn.')
    expect(buildPracticeExercises('WRITING', [zh])[0]).toMatchObject({
      kind: 'build',
      answer: ['书', '在', '桌子', '上'],
    })
  })
})

describe('sentences that cannot be told apart (D114)', () => {
  const zh = (id: number, text: string, reading: string, translationVi: string): SentenceItem => ({
    id,
    key: `zh.sentence.${id}`,
    text,
    reading,
    furigana: null,
    translationVi,
  })

  it('dictates a short Chinese sentence and not a long one', () => {
    expect(canDictate(zh(1, '我爸爸是医生。', 'Wǒ bàba shì yīshēng.', 'Bố tôi là bác sĩ.'))).toBe(
      true,
    )
    expect(
      canDictate(zh(2, '我爸爸是医生，我妈妈是老师。', 'Wǒ bàba shì yīshēng…', 'Bố tôi là…')),
    ).toBe(false)
  })

  it('treats 他 / 她 and a polite "ạ" as the same question', () => {
    const he = zh(1, '他是我的朋友。', 'Tā shì wǒ de péngyou.', 'Anh ấy là bạn tôi.')
    const she = zh(2, '她是我的朋友。', 'Tā shì wǒ de péngyou.', 'Cô ấy là bạn tôi.')
    expect(sameQuestion(he, she)).toBe(true)
    const where = zh(3, 'a', 'a', 'Bưu điện ở đâu?')
    expect(sameQuestion(where, zh(4, 'b', 'b', 'Bưu điện ở đâu ạ?'))).toBe(true)
    expect(sameQuestion(where, zh(5, 'c', 'c', 'Ga ở đâu ạ?'))).toBe(false)
  })
})

describe('listening to single words (D114)', () => {
  const word = (
    id: number,
    language: string,
    written: string | null,
    reading: string,
  ): WordItem => ({
    id,
    key: `${language}.word.${id}`,
    language,
    written,
    reading,
    meaningsVi: [`nghĩa ${id}`],
    partOfSpeech: ['noun'],
    level: null,
    note: null,
  })
  const listen = (words: WordItem[]) =>
    buildSkillParts(lesson({ sentences: [], passage: null, words })).flatMap((p) =>
      p.exercises.flatMap((e) => (e.kind === 'wordListen' ? [e] : [])),
    )

  it('asks the tone of a one-syllable Chinese word', () => {
    const [question, ...rest] = listen([
      word(1, 'zh', '马', 'mǎ'),
      word(2, 'zh', '你好', 'nǐ hǎo'),
      word(3, 'zh', '吗', 'ma'),
    ])
    expect(rest).toEqual([])
    expect(question.answer).toBe('mǎ')
    expect([...question.options].sort()).toEqual(['mā', 'má', 'mǎ', 'mà'].sort())
  })

  it('sets a kana word against the ones that look alike', () => {
    const words = ['きって', 'きて', 'ねこ', 'いぬ', 'さくら', 'うみ'].map((r, i) =>
      word(i, 'ja', null, r),
    )
    const question = listen(words).find((e) => e.answer === 'きって')!
    expect(question.options).toContain('きて')
    expect(question.options).toHaveLength(4)
  })

  it('asks a word written in kanji only against its look-alike, and first', () => {
    const words = [
      word(1, 'ja', null, 'おばあさん'),
      word(2, 'ja', '伯母さん', 'おばさん'),
      word(3, 'ja', '学校', 'がっこう'),
      ...['ねこ', 'いぬ', 'うみ', 'さくら'].map((r, i) => word(10 + i, 'ja', null, r)),
    ]
    const asked = listen(words).map((e) => e.answer)
    expect(asked.slice(0, 2).sort()).toEqual(['おばあさん', 'おばさん'].sort())
    expect(asked).not.toContain('がっこう')
  })

  it('sets a word of a sounds lesson against the sound it is mixed up with, and never has it spoken', () => {
    const item = (id: number, text: string, reading: string) => ({
      ...sentence(id, text, reading, `nghĩa ${id}`),
      key: `zh.sentence.${id}`,
    })
    const sentences = [item(1, '早', 'zǎo'), item(2, '找', 'zhǎo'), item(3, '山', 'shān')]
    const parts = buildSkillParts(lesson({ sentences, passage: null, words: [] }))
    const heard = parts[0].exercises.flatMap((e) => (e.kind === 'wordListen' ? [e] : []))
    expect(heard).toHaveLength(3)
    expect(heard.find((e) => e.answer === 'zǎo')!.options).toContain('zhǎo')
    expect(parts.map((p) => p.skill)).not.toContain('SPEAKING')
  })

  it('sets a number in -teen against its twin in -ty', () => {
    const words = ['thirteen', 'thirty', 'forty', 'fifteen', 'ten'].map((w, i) =>
      word(i, 'en', w, 'ˈtɛn'),
    )
    const questions = listen(words)
    expect(questions.find((e) => e.answer === 'thirteen')!.options).toContain('thirty')
    // Its twin need not be in the lesson: thirty is taught four lessons before thirteen.
    expect(questions.find((e) => e.answer === 'forty')!.options).toContain('fourteen')
    expect(questions.some((e) => e.options.includes('ten'))).toBe(false)
  })

  it('does not make up a number out of a word that only ends like one', () => {
    const words = ['city', 'party', 'thirty'].map((w, i) => word(i, 'en', w, 'ˈtɛn'))
    expect(listen(words).map((e) => [...e.options].sort())).toEqual([['thirteen', 'thirty']])
  })
})

describe('passage questions (D115)', () => {
  const questions = (passage: Partial<Passage>) => {
    const l = lesson()
    return buildSkillParts({ ...l, passage: { ...l.passage!, ...passage } })
      .find((p) => p.skill === 'READING')!
      .exercises.flatMap((e) => (e.kind === 'passageChoice' ? [e] : []))
  }

  it('asks the main idea, then the detail, with the first option of each as the answer', () => {
    const [gist, detail] = questions({})
    expect(gist.answer).toBe('Hỏi về đồ vật')
    expect([...gist.options].sort()).toEqual(['Hỏi về đồ vật', 'Đi chợ', 'Ăn tối'].sort())
    expect(detail).toMatchObject({ instruction: 'Ai trả lời?', answer: 'Tanaka' })
  })

  it('asks nothing when the passage has no questions', () => {
    expect(questions({ gist: [], question: null, answers: [] })).toEqual([])
  })

  it('asks about a listening passage by ear, before showing its text (D122)', () => {
    const l = lesson()
    const parts = buildSkillParts({ ...l, passage: { ...l.passage!, kind: 'LISTENING' } })
    expect(parts[0].skill).toBe('LISTENING')
    expect(parts[0].exercises.slice(0, 3).map((e) => [e.kind, e.skill])).toEqual([
      ['passageChoice', 'LISTENING'],
      ['passageChoice', 'LISTENING'],
      ['passage', 'LISTENING'],
    ])
    const reading = parts.find((p) => p.skill === 'READING')!
    expect(reading.exercises.some((e) => 'passage' in e)).toBe(false)
  })

  it('marks a passage as review only when the lesson teaches nothing new', () => {
    const first = (l: LessonDetail) =>
      buildSkillParts(l).find((p) => p.skill === 'READING')!.exercises[0]
    expect(first(lesson())).toMatchObject({ kind: 'passage', review: true })
    const kana = [{ id: 1 }] as LessonDetail['kana']
    expect(first(lesson({ kana }))).toMatchObject({ kind: 'passage', review: false })
  })
})
