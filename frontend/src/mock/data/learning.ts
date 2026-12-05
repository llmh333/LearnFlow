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
  ReviewAnswer,
  ReviewCard,
  ReviewResult,
  TestOutResult,
  UnitTest,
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
}
interface MockUnit {
  key: string
  title: string
  description: string
  lessons: MockLesson[]
}

const COURSE_KEY = 'ja.course.kana'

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
    }
  }),
}))

const progress = new Map<string, { state: 'COMPLETED' | 'TESTED_OUT'; score: number }>()

interface MockCard {
  cardId: number
  kana: Kana
  state: ReviewCard['state']
  intervalDays: number
  dueAt: number
}
const cards = new Map<number, MockCard>()

function lessonStates(): Map<string, LessonState> {
  const states = new Map<string, LessonState>()
  let previousDone = true
  for (const lesson of UNITS.flatMap((u) => u.lessons)) {
    const stored = progress.get(lesson.key)
    const state: LessonState = stored ? stored.state : previousDone ? 'AVAILABLE' : 'LOCKED'
    states.set(lesson.key, state)
    previousDone = state === 'COMPLETED' || state === 'TESTED_OUT'
  }
  return states
}

function nextLessonKey(): string | null {
  for (const [key, state] of lessonStates()) if (state === 'AVAILABLE') return key
  return null
}

function findLesson(lessonKey: string): { unit: MockUnit; lesson: MockLesson } {
  for (const unit of UNITS) {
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

function addCards(kana: Kana[], known: boolean): number {
  let created = 0
  for (const k of kana) {
    if (cards.has(k.id)) continue
    cards.set(k.id, {
      cardId: k.id,
      kana: k,
      state: known ? 'REVIEW' : 'NEW',
      intervalDays: known ? 4 : 0,
      dueAt: known ? Date.now() + 4 * 86_400_000 : Date.now(),
    })
    created += 1
  }
  return created
}

export function mockCourseProgress(courseKey: string): CourseProgress {
  if (courseKey !== COURSE_KEY) throw new ApiError(404, `Course not found: ${courseKey}`)
  const states = lessonStates()
  return {
    key: COURSE_KEY,
    title: 'Bảng chữ Kana',
    description: 'Hiragana và Katakana — nền tảng để đọc tiếng Nhật.',
    nextLessonKey: nextLessonKey(),
    units: UNITS.map((unit) => ({
      key: unit.key,
      title: unit.title,
      description: unit.description,
      canTestOut: canTestOut(unit, states),
      lessons: unit.lessons.map((l) => ({
        key: l.key,
        title: l.title,
        itemCount: l.kana.length,
        state: states.get(l.key) ?? 'LOCKED',
        score: progress.get(l.key)?.score ?? null,
      })),
    })),
  }
}

export function mockLesson(lessonKey: string): LessonDetail {
  const { unit, lesson } = findLesson(lessonKey)
  const state = lessonStates().get(lessonKey) ?? 'LOCKED'
  if (state === 'LOCKED') throw new ApiError(409, `Lesson is locked: ${lessonKey}`)
  return {
    key: lesson.key,
    title: lesson.title,
    unitKey: unit.key,
    courseKey: COURSE_KEY,
    state,
    kana: lesson.kana,
  }
}

export function mockCompleteLesson(lessonKey: string, score: number): CompleteLessonResult {
  const { lesson } = mockLessonOrThrow(lessonKey)
  const done = progress.get(lessonKey)
  const newCards = done ? 0 : addCards(lesson.kana, false)
  progress.set(lessonKey, {
    state: done?.state ?? 'COMPLETED',
    score: Math.max(score, done?.score ?? 0),
  })
  return {
    lessonKey,
    state: progress.get(lessonKey)!.state,
    score: progress.get(lessonKey)!.score,
    newCards,
    nextLessonKey: nextLessonKey(),
  }
}

function mockLessonOrThrow(lessonKey: string) {
  mockLesson(lessonKey)
  return findLesson(lessonKey)
}

function testableUnit(courseKey: string, unitKey: string): MockUnit {
  if (courseKey !== COURSE_KEY) throw new ApiError(404, `Course not found: ${courseKey}`)
  const unit = UNITS.find((u) => u.key === unitKey)
  if (!unit) throw new ApiError(404, `Unit not found: ${unitKey}`)
  if (!canTestOut(unit, lessonStates())) {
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
  }
}

export function mockTestOut(courseKey: string, unitKey: string, score: number): TestOutResult {
  const unit = testableUnit(courseKey, unitKey)
  if (score < 80) {
    return { passed: false, passScore: 80, testedOutLessonKeys: [], nextLessonKey: nextLessonKey() }
  }
  const skipped: string[] = []
  for (const lesson of unit.lessons) {
    if (progress.has(lesson.key)) continue
    addCards(lesson.kana, true)
    progress.set(lesson.key, { state: 'TESTED_OUT', score })
    skipped.push(lesson.key)
  }
  return {
    passed: true,
    passScore: 80,
    testedOutLessonKeys: skipped,
    nextLessonKey: nextLessonKey(),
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

export function mockDueCards(limit: number) {
  const now = Date.now()
  const due = [...cards.values()].filter((c) => c.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt)
  return {
    totalDue: due.length,
    cards: due.slice(0, limit).map((c): ReviewCard => {
      const pool = KANA[c.kana.script]
      const questionType =
        c.state !== 'REVIEW'
          ? 'KANA_TO_ROMAJI'
          : c.intervalDays < 6
            ? 'AUDIO_TO_KANA'
            : 'WRITE_KANA'
      const options =
        questionType === 'KANA_TO_ROMAJI'
          ? optionsFor(
              c.kana.romaji,
              pool.map((k) => k.romaji),
            )
          : questionType === 'AUDIO_TO_KANA'
            ? optionsFor(
                c.kana.character,
                pool.map((k) => k.character),
              )
            : []
      return { cardId: c.cardId, state: c.state, questionType, kana: c.kana, options }
    }),
  }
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
