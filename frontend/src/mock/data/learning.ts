import { ApiError } from '@/api/client'
import type {
  CompleteLessonResult,
  CourseProgress,
  Kana,
  KanaProgress,
  KanaScript,
  LessonDetail,
  LessonState,
  Mastery,
  AddWordResult,
  ReviewAnswer,
  ReviewCard,
  ReviewResult,
  TestOutResult,
  UnitTest,
  WordItem,
} from '@/types/domain'

/** Basic gojūon rows (romaji → hiragana, katakana), enough for Mock Mode. */
const ROWS: [string, [string, string, string][]][] = [
  [
    'a',
    [
      ['a', 'あ', 'ア'],
      ['i', 'い', 'イ'],
      ['u', 'う', 'ウ'],
      ['e', 'え', 'エ'],
      ['o', 'お', 'オ'],
    ],
  ],
  [
    'ka',
    [
      ['ka', 'か', 'カ'],
      ['ki', 'き', 'キ'],
      ['ku', 'く', 'ク'],
      ['ke', 'け', 'ケ'],
      ['ko', 'こ', 'コ'],
    ],
  ],
  [
    'sa',
    [
      ['sa', 'さ', 'サ'],
      ['shi', 'し', 'シ'],
      ['su', 'す', 'ス'],
      ['se', 'せ', 'セ'],
      ['so', 'そ', 'ソ'],
    ],
  ],
  [
    'ta',
    [
      ['ta', 'た', 'タ'],
      ['chi', 'ち', 'チ'],
      ['tsu', 'つ', 'ツ'],
      ['te', 'て', 'テ'],
      ['to', 'と', 'ト'],
    ],
  ],
]

function buildKana(script: KanaScript): Kana[] {
  const prefix = script === 'HIRAGANA' ? 'hira' : 'kata'
  let position = 0
  return ROWS.flatMap(([row, cells]) =>
    cells.map(([romaji, hira, kata]) => {
      position += 1
      return {
        id: (script === 'HIRAGANA' ? 0 : 100) + position,
        key: `ja.kana.${prefix}.${romaji}`,
        character: script === 'HIRAGANA' ? hira : kata,
        romaji,
        script,
        group: 'BASIC' as const,
        row,
        position,
      }
    }),
  )
}

const KANA: Record<KanaScript, Kana[]> = {
  HIRAGANA: buildKana('HIRAGANA'),
  KATAKANA: buildKana('KATAKANA'),
}

interface MockLesson {
  key: string
  title: string
  kana: Kana[]
  words: WordItem[]
}
interface MockUnit {
  key: string
  title: string
  description: string
  lessons: MockLesson[]
}

const KANA_COURSE = 'ja.course.kana'
const N5_COURSE = 'ja.course.n5'

function word(id: number, written: string | null, reading: string, meaning: string): WordItem {
  return {
    id,
    key: `ja.word.mock${id}`,
    language: 'ja',
    written,
    reading,
    meaningsVi: [meaning],
    partOfSpeech: ['noun'],
    level: 'n5',
    note: null,
  }
}

const N5_WORDS: WordItem[][] = [
  [
    word(501, '切手', 'きって', 'tem (thư)'),
    word(502, '切符', 'きっぷ', 'vé'),
    word(503, '学校', 'がっこう', 'trường học'),
    word(504, null, 'ちょっと', 'một chút'),
  ],
  [
    word(511, null, 'コーヒー', 'cà phê'),
    word(512, null, 'ノート', 'quyển vở'),
    word(513, null, 'テーブル', 'cái bàn'),
    word(514, null, 'パーティー', 'bữa tiệc'),
  ],
]

const UNITS: MockUnit[] = (['HIRAGANA', 'KATAKANA'] as KanaScript[]).map((script, u) => ({
  key: `ja.kana.u0${u + 1}`,
  title: script === 'HIRAGANA' ? 'Hiragana cơ bản' : 'Katakana cơ bản',
  description: 'Học theo từng hàng.',
  lessons: ROWS.map(([row], l) => {
    const kana = KANA[script].filter((k) => k.row === row)
    return {
      key: `ja.kana.u0${u + 1}.l0${l + 1}`,
      title: `Hàng ${kana.map((k) => k.character).join(' ')}`,
      kana,
      words: [],
    }
  }),
}))

const N5_UNITS: MockUnit[] = [
  {
    key: 'ja.n5.u00',
    title: 'Âm ngắt, trường âm và Katakana mở rộng',
    description: 'Đọc っ nhỏ, trường âm và Katakana mở rộng trong từ N5.',
    lessons: N5_WORDS.map((words, l) => ({
      key: `ja.n5.u00.l0${l + 1}`,
      title: l === 0 ? 'Âm ngắt っ/ッ' : 'Trường âm ー',
      kana: [],
      words,
    })),
  },
]

const COURSES: Record<string, { title: string; description: string; units: MockUnit[] }> = {
  [KANA_COURSE]: {
    title: 'Bảng chữ Kana',
    description: 'Hiragana và Katakana — nền tảng để đọc tiếng Nhật.',
    units: UNITS,
  },
  [N5_COURSE]: {
    title: 'Sơ cấp N5',
    description: 'Từ vựng, ngữ pháp và hội thoại cơ bản cấp N5.',
    units: N5_UNITS,
  },
}

const progress = new Map<string, { state: 'COMPLETED' | 'TESTED_OUT'; score: number }>()

interface MockCard {
  cardId: number
  kana: Kana | null
  word: WordItem | null
  state: ReviewCard['state']
  intervalDays: number
  dueAt: number
}
const cards = new Map<number, MockCard>()

function courseOf(lessonKey: string): string {
  return lessonKey.startsWith('ja.kana.') ? KANA_COURSE : N5_COURSE
}

function lessonStates(courseKey: string): Map<string, LessonState> {
  const states = new Map<string, LessonState>()
  let previousDone = true
  for (const lesson of (COURSES[courseKey]?.units ?? []).flatMap((u) => u.lessons)) {
    const stored = progress.get(lesson.key)
    const state: LessonState = stored ? stored.state : previousDone ? 'AVAILABLE' : 'LOCKED'
    states.set(lesson.key, state)
    previousDone = state === 'COMPLETED' || state === 'TESTED_OUT'
  }
  return states
}

function nextLessonKey(courseKey: string): string | null {
  for (const [key, state] of lessonStates(courseKey)) if (state === 'AVAILABLE') return key
  return null
}

function findLesson(lessonKey: string): { unit: MockUnit; lesson: MockLesson } {
  for (const unit of COURSES[courseOf(lessonKey)].units) {
    const lesson = unit.lessons.find((l) => l.key === lessonKey)
    if (lesson) return { unit, lesson }
  }
  throw new ApiError(404, `Lesson not found: ${lessonKey}`)
}

function canTestOut(unit: MockUnit, states: Map<string, LessonState>): boolean {
  const first = states.get(unit.lessons[0].key)
  const anyLeft = unit.lessons.some((l) => {
    const s = states.get(l.key)
    return s !== 'COMPLETED' && s !== 'TESTED_OUT'
  })
  return first !== 'LOCKED' && anyLeft
}

function addCards(lesson: { kana: Kana[]; words: WordItem[] }, known: boolean): number {
  let created = 0
  const items = [
    ...lesson.kana.map((k) => ({ id: k.id, kana: k, word: null })),
    ...lesson.words.map((w) => ({ id: w.id, kana: null, word: w })),
  ]
  for (const { id, kana, word } of items) {
    if (cards.has(id)) continue
    cards.set(id, {
      cardId: id,
      kana,
      word,
      state: known ? 'REVIEW' : 'NEW',
      intervalDays: known ? 4 : 0,
      dueAt: known ? Date.now() + 4 * 86_400_000 : Date.now(),
    })
    created += 1
  }
  return created
}

export function mockCourseProgress(courseKey: string): CourseProgress {
  const course = COURSES[courseKey]
  if (!course) throw new ApiError(404, `Course not found: ${courseKey}`)
  const states = lessonStates(courseKey)
  return {
    key: courseKey,
    title: course.title,
    description: course.description,
    nextLessonKey: nextLessonKey(courseKey),
    units: course.units.map((unit) => ({
      key: unit.key,
      title: unit.title,
      description: unit.description,
      canTestOut: canTestOut(unit, states),
      lessons: unit.lessons.map((l) => ({
        key: l.key,
        title: l.title,
        itemCount: l.kana.length + l.words.length,
        state: states.get(l.key) ?? 'LOCKED',
        score: progress.get(l.key)?.score ?? null,
      })),
    })),
  }
}

export function mockLesson(lessonKey: string): LessonDetail {
  const { unit, lesson } = findLesson(lessonKey)
  const courseKey = courseOf(lessonKey)
  const state = lessonStates(courseKey).get(lessonKey) ?? 'LOCKED'
  if (state === 'LOCKED') throw new ApiError(409, `Lesson is locked: ${lessonKey}`)
  return {
    key: lesson.key,
    title: lesson.title,
    unitKey: unit.key,
    courseKey,
    state,
    kana: lesson.kana,
    words: lesson.words,
    characters: [],
    grammar: [],
    sentences: [],
  }
}

export function mockCompleteLesson(lessonKey: string, score: number): CompleteLessonResult {
  const { lesson } = mockLessonOrThrow(lessonKey)
  const done = progress.get(lessonKey)
  const newCards = done ? 0 : addCards(lesson, false)
  progress.set(lessonKey, {
    state: done?.state ?? 'COMPLETED',
    score: Math.max(score, done?.score ?? 0),
  })
  return {
    lessonKey,
    state: progress.get(lessonKey)!.state,
    score: progress.get(lessonKey)!.score,
    newCards,
    nextLessonKey: nextLessonKey(courseOf(lessonKey)),
  }
}

function mockLessonOrThrow(lessonKey: string) {
  mockLesson(lessonKey)
  return findLesson(lessonKey)
}

function testableUnit(courseKey: string, unitKey: string): MockUnit {
  const course = COURSES[courseKey]
  if (!course) throw new ApiError(404, `Course not found: ${courseKey}`)
  const unit = course.units.find((u) => u.key === unitKey)
  if (!unit) throw new ApiError(404, `Unit not found: ${unitKey}`)
  if (!canTestOut(unit, lessonStates(courseKey))) {
    throw new ApiError(409, `Unit is locked or already done: ${unitKey}`)
  }
  return unit
}

export function mockUnitTest(courseKey: string, unitKey: string): UnitTest {
  const unit = testableUnit(courseKey, unitKey)
  return {
    courseKey,
    unitKey,
    title: unit.title,
    passScore: 80,
    kana: unit.lessons.flatMap((l) => l.kana),
    words: unit.lessons.flatMap((l) => l.words),
  }
}

export function mockTestOut(courseKey: string, unitKey: string, score: number): TestOutResult {
  const unit = testableUnit(courseKey, unitKey)
  if (score < 80) {
    return {
      passed: false,
      passScore: 80,
      testedOutLessonKeys: [],
      nextLessonKey: nextLessonKey(courseKey),
    }
  }
  const skipped: string[] = []
  for (const lesson of unit.lessons) {
    if (progress.has(lesson.key)) continue
    addCards(lesson, true)
    progress.set(lesson.key, { state: 'TESTED_OUT', score })
    skipped.push(lesson.key)
  }
  return {
    passed: true,
    passScore: 80,
    testedOutLessonKeys: skipped,
    nextLessonKey: nextLessonKey(courseKey),
  }
}

function masteryOf(card: MockCard | undefined): Mastery {
  if (!card) return 'NOT_STARTED'
  if (card.state !== 'REVIEW') return 'LEARNING'
  return card.intervalDays >= 21 ? 'MASTERED' : 'FAMILIAR'
}

export function mockKanaChart(script: string | null): KanaProgress[] {
  const key = (script ?? '').toUpperCase()
  if (key !== 'HIRAGANA' && key !== 'KATAKANA') {
    throw new ApiError(400, 'Invalid script', { script: 'must be hiragana or katakana' })
  }
  return KANA[key].map((kana) => ({ kana, mastery: masteryOf(cards.get(kana.id)) }))
}

function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5)
}

function optionsFor(answer: string, pool: string[]): string[] {
  const others = shuffle([...new Set(pool)].filter((v) => v !== answer)).slice(0, 3)
  return shuffle([answer, ...others])
}

function askCard(c: MockCard): ReviewCard {
  if (c.word) {
    const w = c.word
    const meanings = N5_WORDS.flat().map((o) => o.meaningsVi[0])
    if (c.state !== 'REVIEW' || c.intervalDays < 6) {
      return {
        cardId: c.cardId,
        state: c.state,
        questionType: c.state !== 'REVIEW' ? 'WORD_TO_MEANING' : 'AUDIO_TO_MEANING',
        kana: null,
        word: w,
        character: null,
        answer: w.meaningsVi[0],
        options: optionsFor(w.meaningsVi[0], meanings),
      }
    }
    return {
      cardId: c.cardId,
      state: c.state,
      questionType: 'MEANING_TO_KANA',
      kana: null,
      word: w,
      character: null,
      answer: w.reading,
      options: [],
    }
  }
  const k = c.kana!
  const pool = KANA[k.script]
  const questionType =
    c.state !== 'REVIEW' ? 'KANA_TO_ROMAJI' : c.intervalDays < 6 ? 'AUDIO_TO_KANA' : 'WRITE_KANA'
  const answer = questionType === 'KANA_TO_ROMAJI' ? k.romaji : k.character
  const options =
    questionType === 'KANA_TO_ROMAJI'
      ? optionsFor(
          k.romaji,
          pool.map((p) => p.romaji),
        )
      : questionType === 'AUDIO_TO_KANA'
        ? optionsFor(
            k.character,
            pool.map((p) => p.character),
          )
        : []
  return {
    cardId: c.cardId,
    state: c.state,
    questionType,
    kana: k,
    word: null,
    character: null,
    answer,
    options,
  }
}

export function mockDueCards(limit: number) {
  const now = Date.now()
  const due = [...cards.values()].filter((c) => c.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt)
  return { totalDue: due.length, cards: due.slice(0, limit).map(askCard) }
}

export function mockAddWord(wordId: number): AddWordResult {
  const w = N5_WORDS.flat().find((o) => o.id === wordId)
  if (!w) throw new ApiError(404, `Word not found: ${wordId}`)
  return { wordId, created: addCards({ kana: [], words: [w] }, false) === 1 }
}

export function mockReview(cardId: number, answer: ReviewAnswer): ReviewResult {
  const card = cards.get(cardId)
  if (!card) throw new ApiError(404, `Card not found: ${cardId}`)
  const rating =
    answer.rating ??
    (answer.correct ? ((answer.responseMs ?? 0) > 8000 ? 'HARD' : 'GOOD') : 'AGAIN')
  if (rating === 'AGAIN') {
    card.state = card.state === 'REVIEW' ? 'RELEARNING' : 'LEARNING'
    card.intervalDays = 10 / (24 * 60)
  } else {
    card.intervalDays = card.state === 'REVIEW' ? Math.max(6, card.intervalDays * 2.5) : 1
    card.state = 'REVIEW'
  }
  card.dueAt = Date.now() + card.intervalDays * 86_400_000
  return {
    cardId,
    rating,
    state: card.state,
    intervalDays: card.intervalDays,
    dueAt: new Date(card.dueAt).toISOString(),
  }
}
