import { ApiError } from '@/api/client'
import type {
  CompleteLessonResult,
  CourseProgress,
  CourseTest,
  LearnerProgress,
  TodayPlan,
  TodayStep,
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
  UnitTask,
  UnitTest,
  WordItem,
  Passage,
  SentenceItem,
  Dialogue,
  PracticeOptions,
  PracticeOverview,
  PracticeSession,
  SkillAttempt,
  LookupResult,
  Skill,
  DueMistakes,
  GrammarBookItem,
  GrammarItem,
  GrammarPointDetail,
  Mistake,
  PageResponse,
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
  sentences?: SentenceItem[]
  passage?: Passage
}
interface MockUnit {
  key: string
  title: string
  description: string
  canDo?: string[]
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

function sentence(
  id: number,
  text: string,
  reading: string,
  furigana: string | null,
  translationVi: string,
): SentenceItem {
  return { id, key: `ja.sentence.mock${id}`, text, reading, furigana, translationVi }
}

/** The N5 classroom dialogue (content/ja/n5/passages.yaml), for the four-skill parts (D48). */
const CLASSROOM = [
  sentence(
    601,
    'これは何ですか。',
    'これはなんですか。',
    'これは何[なん]ですか。',
    'Cái này là cái gì?',
  ),
  sentence(
    602,
    'それは辞書です。',
    'それはじしょです。',
    'それは辞書[じしょ]です。',
    'Đó là từ điển.',
  ),
  sentence(
    603,
    'あれは何ですか。',
    'あれはなんですか。',
    'あれは何[なん]ですか。',
    'Kia là cái gì?',
  ),
  sentence(
    604,
    'あれは雑誌です。',
    'あれはざっしです。',
    'あれは雑誌[ざっし]です。',
    'Kia là tạp chí.',
  ),
  sentence(
    605,
    'それは新聞ですか。',
    'それはしんぶんですか。',
    'それは新聞[しんぶん]ですか。',
    'Đó là tờ báo à?',
  ),
  sentence(
    606,
    'いいえ、本です。',
    'いいえ、ほんです。',
    'いいえ、本[ほん]です。',
    'Không, là quyển sách.',
  ),
]

const CLASSROOM_WORDS: WordItem[] = [
  word(521, '辞書', 'じしょ', 'từ điển'),
  word(522, '雑誌', 'ざっし', 'tạp chí'),
  word(523, '新聞', 'しんぶん', 'tờ báo'),
  word(524, '本', 'ほん', 'sách'),
]

const UNITS: MockUnit[] = (['HIRAGANA', 'KATAKANA'] as KanaScript[]).map((script, u) => ({
  key: `ja.kana.u0${u + 1}`,
  title: script === 'HIRAGANA' ? 'Hiragana cơ bản' : 'Katakana cơ bản',
  description: 'Học theo từng hàng.',
  canDo: [`Đọc được các hàng あ–た của ${script === 'HIRAGANA' ? 'Hiragana' : 'Katakana'}.`],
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
  {
    key: 'ja.n5.u02',
    title: 'Đồ vật quanh ta',
    description: 'これ・それ・あれ và hỏi 何ですか.',
    lessons: [
      {
        key: 'ja.n5.u02.l01',
        title: 'Cái này là gì?',
        kana: [],
        words: CLASSROOM_WORDS,
        sentences: [CLASSROOM[0], CLASSROOM[1]],
        passage: {
          key: 'ja.passage.n5.u02.l01',
          kind: 'DIALOGUE',
          title: 'Trong lớp học',
          lines: CLASSROOM.map((s, i) => ({
            speaker: i % 2 === 0 ? 'Mai' : 'Tanaka',
            sentence: s,
          })),
          gist: ['Đồ vật trong lớp', 'Đường đến ga', 'Bữa tối'],
          question: 'Ai hỏi trước?',
          answers: ['Mai', 'Tanaka'],
        },
      },
    ],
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

/** Seconds studied today and lessons finished today, for Today and the progress screen. */
let secondsToday = 0
let reviewsToday = 0
let reviewsCorrect = 0

/** Review accuracy of this mock session (D54). */
function mockMemory(): LearnerProgress['memory'] {
  return {
    correct: reviewsCorrect,
    answers: reviewsToday,
    rate: reviewsToday === 0 ? null : Math.round((reviewsCorrect / reviewsToday) * 100),
  }
}
const lessonsDoneToday: string[] = []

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
      canDo: unit.canDo ?? [],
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

function lessonContent(courseKey: string, unit: MockUnit, lesson: MockLesson) {
  return {
    key: lesson.key,
    title: lesson.title,
    unitKey: unit.key,
    courseKey,
    kana: lesson.kana,
    words: lesson.words,
    characters: [],
    grammar: MOCK_GRAMMAR.filter((g) => g.lessonKey === lesson.key).map((g) => g.item),
    sentences: lesson.sentences ?? [],
    passage: lesson.passage ?? null,
  }
}

export function mockLesson(lessonKey: string): LessonDetail {
  const { unit, lesson } = findLesson(lessonKey)
  const courseKey = courseOf(lessonKey)
  const state = lessonStates(courseKey).get(lessonKey) ?? 'LOCKED'
  if (state === 'LOCKED') throw new ApiError(409, `Lesson is locked: ${lessonKey}`)
  return { ...lessonContent(courseKey, unit, lesson), state, grammarQuestions: [] }
}

export function mockCompleteLesson(
  lessonKey: string,
  score: number,
  durationSeconds = 0,
): CompleteLessonResult {
  secondsToday += Math.min(durationSeconds, 3600)
  const { lesson } = mockLessonOrThrow(lessonKey)
  const done = progress.get(lessonKey)
  const newCards = done ? 0 : addCards(lesson, false)
  if (!lessonsDoneToday.includes(lessonKey)) lessonsDoneToday.push(lessonKey)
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
    lessons: unit.lessons.map((l) => lessonContent(courseKey, unit, l)),
    grammarQuestions: [],
  }
}

export function mockUnitTask(courseKey: string, unitKey: string): UnitTask {
  const unit = COURSES[courseKey]?.units.find((u) => u.key === unitKey)
  if (!unit) throw new ApiError(404, `Unit not found: ${unitKey}`)
  if (!unit.lessons.every((l) => progress.has(l.key))) {
    throw new ApiError(409, `Unit not finished yet: ${unitKey}`)
  }
  return {
    unitKey,
    title: unit.title,
    steps: ['Cầm một đồ vật lên và hỏi đó là cái gì.', 'Đổi vai, trả lời câu hỏi.'],
    listen: [CLASSROOM[2]],
    model: [CLASSROOM[0], CLASSROOM[1]],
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
  const w = [...N5_WORDS.flat(), ...CLASSROOM_WORDS].find((o) => o.id === wordId)
  if (!w) throw new ApiError(404, `Word not found: ${wordId}`)
  return { wordId, created: addCards({ kana: [], words: [w] }, false) === 1 }
}

export function mockReview(cardId: number, answer: ReviewAnswer): ReviewResult {
  const card = cards.get(cardId)
  if (!card) throw new ApiError(404, `Card not found: ${cardId}`)
  reviewsToday += 1
  if (answer.correct) reviewsCorrect += 1
  secondsToday += Math.round((answer.responseMs ?? 3000) / 1000)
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

function titleOf(lessonKey: string): string {
  return findLesson(lessonKey).lesson.title
}

function mockStreak() {
  const studiedToday = secondsToday > 0 || reviewsToday > 0
  return { current: studiedToday ? 1 : 0, studiedToday, freezeUsedThisWeek: false }
}

export function mockToday(): TodayPlan {
  const goalMinutes = 10
  const current = Object.keys(COURSES).find((key) => nextLessonKey(key) !== null) ?? null
  const due = mockDueCards(100).totalDue
  const steps: TodayStep[] = []
  if (due > 0) {
    steps.push({
      kind: 'REVIEW',
      title: 'Review',
      lessonKey: null,
      cardCount: Math.min(due, goalMinutes * 3),
      done: false,
      skill: null,
    })
  } else if (reviewsToday > 0) {
    steps.push({
      kind: 'REVIEW',
      title: 'Review',
      lessonKey: null,
      cardCount: reviewsToday,
      done: true,
      skill: null,
    })
  }
  for (const key of lessonsDoneToday) {
    steps.push({
      kind: 'LESSON',
      title: titleOf(key),
      lessonKey: key,
      cardCount: 0,
      done: true,
      skill: null,
    })
  }
  const next = current ? nextLessonKey(current) : null
  if (next && lessonsDoneToday.length < 1) {
    steps.push({
      kind: 'LESSON',
      title: titleOf(next),
      lessonKey: next,
      cardCount: 0,
      done: false,
      skill: null,
    })
  }
  return {
    date: new Date().toISOString().slice(0, 10),
    goalMinutes,
    minutesToday: Math.round(secondsToday / 60),
    streak: mockStreak(),
    courseKey: current,
    courseTitle: current ? COURSES[current].title : null,
    steps,
    allDone: steps.every((s) => s.done),
    daysAway: secondsToday > 0 ? 0 : null,
  }
}

export function mockProgress(): LearnerProgress {
  const today = new Date()
  const lastWeek = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today)
    day.setDate(today.getDate() - (6 - i))
    const isToday = i === 6
    const minutes = isToday ? Math.round(secondsToday / 60) : 0
    return {
      date: day.toISOString().slice(0, 10),
      minutes,
      studied: isToday && mockStreak().studiedToday,
    }
  })
  const courses = Object.keys(COURSES).map((key) => {
    const states = lessonStates(key)
    const all = [...states.values()]
    return {
      key,
      title: COURSES[key].title,
      lessonsDone: all.filter((s) => s === 'COMPLETED' || s === 'TESTED_OUT').length,
      lessonsTotal: all.length,
    }
  })
  const counts = (target: 'KANA' | 'WORD' | 'HAN_CHARACTER') => {
    const byMastery: Partial<Record<Mastery, number>> = { LEARNING: 0, FAMILIAR: 0, MASTERED: 0 }
    for (const c of cards.values()) {
      const t = c.kana ? 'KANA' : 'WORD'
      if (t !== target) continue
      const m = masteryOf(c)
      byMastery[m] = (byMastery[m] ?? 0) + 1
    }
    return { target, byMastery }
  }
  const canDo = Object.keys(COURSES).flatMap((key) => {
    const states = lessonStates(key)
    return COURSES[key].units
      .filter(
        (u) =>
          u.canDo &&
          u.lessons.every((l) => {
            const s = states.get(l.key)
            return s === 'COMPLETED' || s === 'TESTED_OUT'
          }),
      )
      .map((u) => ({
        courseTitle: COURSES[key].title,
        unitKey: u.key,
        unitTitle: u.title,
        statements: u.canDo!,
      }))
  })
  return {
    streak: mockStreak(),
    goalMinutes: 10,
    lastWeek,
    courses,
    items: [counts('KANA'), counts('WORD'), counts('HAN_CHARACTER')],
    canDo,
    // Only practice sessions are scored in mock mode.
    skills: PRACTICE_SKILLS.map((skill) => ({ skill, ...mockSkillScore(skill) })),
    memory: mockMemory(),
  }
}

export function mockCourseTest(courseKey: string): CourseTest {
  const course = COURSES[courseKey]
  if (!course) throw new ApiError(404, `Course not found: ${courseKey}`)
  const states = lessonStates(courseKey)
  const left = course.units.flatMap((u) =>
    u.lessons
      .filter((l) => {
        const s = states.get(l.key)
        return s !== 'COMPLETED' && s !== 'TESTED_OUT'
      })
      .slice(0, 2)
      .map((l) => lessonContent(courseKey, u, l)),
  )
  if (left.length === 0) throw new ApiError(409, `Course already done: ${courseKey}`)
  return {
    courseKey,
    title: course.title,
    passScore: 80,
    lessons: left,
    grammarQuestions: [],
  }
}

export function mockTestOutCourse(
  courseKey: string,
  score: number,
  durationSeconds = 0,
): TestOutResult {
  const test = mockCourseTest(courseKey)
  secondsToday += Math.min(durationSeconds, 3600)
  if (score < test.passScore) {
    return {
      passed: false,
      passScore: 80,
      testedOutLessonKeys: [],
      nextLessonKey: nextLessonKey(courseKey),
    }
  }
  const skipped: string[] = []
  for (const unit of COURSES[courseKey].units) {
    for (const lesson of unit.lessons) {
      if (progress.has(lesson.key)) continue
      addCards(lesson, true)
      progress.set(lesson.key, { state: 'TESTED_OUT', score })
      skipped.push(lesson.key)
    }
  }
  return {
    passed: true,
    passScore: 80,
    testedOutLessonKeys: skipped,
    nextLessonKey: nextLessonKey(courseKey),
  }
}

/** Practice attempts of this mock session (D58), newest last. */
const practiceAttempts: SkillAttempt[] = []
const PRACTICE_SKILLS: Skill[] = ['SPEAKING', 'LISTENING', 'READING', 'WRITING']
const MOCK_MISTAKE_BELOW = 50

function doneLessons(): { unit: MockUnit; lesson: MockLesson; course: string }[] {
  return Object.keys(COURSES).flatMap((key) => {
    const states = lessonStates(key)
    return COURSES[key].units.flatMap((unit) =>
      unit.lessons
        .filter((l) => {
          const s = states.get(l.key)
          return s === 'COMPLETED' || s === 'TESTED_OUT'
        })
        .map((lesson) => ({ unit, lesson, course: COURSES[key].title })),
    )
  })
}

function lessonSentenceList(l: MockLesson): SentenceItem[] {
  return [...(l.passage?.lines.map((x) => x.sentence) ?? []), ...(l.sentences ?? [])]
}

function uniqueById<T extends { id: number }>(items: T[]): T[] {
  return items.filter((s, i) => items.findIndex((o) => o.id === s.id) === i)
}

/** The latest attempt per sentence or kana of a skill that scored below 50 (D55). */
function mockMistakes(skill: Skill): { sentenceIds: Set<number>; kanaIds: Set<number> } {
  const latest = new Map<string, SkillAttempt>()
  for (const a of practiceAttempts.filter((x) => x.skill === skill && x.score !== null)) {
    latest.set(a.sentenceId ? `s${a.sentenceId}` : `k${a.kanaId}`, a)
  }
  const weak = [...latest.values()].filter((a) => (a.score ?? 0) < MOCK_MISTAKE_BELOW)
  return {
    sentenceIds: new Set(weak.flatMap((a) => (a.sentenceId ? [a.sentenceId] : []))),
    kanaIds: new Set(weak.flatMap((a) => (a.kanaId ? [a.kanaId] : []))),
  }
}

function mockSkillScore(skill: Skill): { score: number | null; count: number } {
  const scored = practiceAttempts.filter((a) => a.skill === skill && a.score !== null)
  if (scored.length === 0) return { score: null, count: 0 }
  const sum = scored.reduce((t, a) => t + (a.score ?? 0), 0)
  return { score: Math.round(sum / scored.length), count: scored.length }
}

/** A practice session (D55, D56): sentences of done lessons, else their kana. */
export function mockPracticeSession(skill: Skill, options: PracticeOptions): PracticeSession {
  const done = doneLessons().filter(
    ({ unit }) => options.source !== 'UNIT' || unit.key === options.unit,
  )
  let sentences = uniqueById(done.flatMap(({ lesson }) => lessonSentenceList(lesson)))
  let kana = skill === 'SPEAKING' ? [] : uniqueById(done.flatMap(({ lesson }) => lesson.kana))
  if (options.source === 'MISTAKES') {
    const m = mockMistakes(skill)
    sentences = sentences.filter((x) => m.sentenceIds.has(x.id))
    kana = kana.filter((k) => m.kanaIds.has(k.id))
  }
  if (sentences.length > 0) {
    return { skill, source: options.source, sentences: sentences.slice(0, options.size), kana: [] }
  }
  return {
    skill,
    source: options.source,
    sentences: [],
    kana: shuffleMock(kana).slice(0, options.size),
  }
}

function shuffleMock<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5)
}

export function mockPracticeOverview(): PracticeOverview {
  const done = doneLessons()
  const hasSentences = done.some(({ lesson }) => lessonSentenceList(lesson).length > 0)
  const hasKana = done.some(({ lesson }) => lesson.kana.length > 0)
  const cards = PRACTICE_SKILLS.map((skill) => {
    const m = mockMistakes(skill)
    return {
      skill,
      ...mockSkillScore(skill),
      open: hasSentences || (skill !== 'SPEAKING' && hasKana),
      mistakes: m.sentenceIds.size + m.kanaIds.size,
      suggested: false,
    }
  })
  const open = cards.filter((c) => c.open)
  // The weakest open skill; one never scored comes first (D54).
  const weakest = open.reduce<(typeof cards)[number] | null>(
    (best, c) => (best === null || (c.score ?? -1) < (best.score ?? -1) ? c : best),
    null,
  )
  if (weakest) weakest.suggested = true
  const units = new Map<string, { key: string; title: string; courseTitle: string }>()
  for (const { unit, course } of done) {
    units.set(unit.key, { key: unit.key, title: unit.title, courseTitle: course })
  }
  return { skills: cards, units: [...units.values()], dialogues: mockDialogues().length }
}

/** Dialogues of done lessons (D57), with the best spoken score per line. */
export function mockDialogues(): Dialogue[] {
  return doneLessons()
    .filter(({ lesson }) => lesson.passage?.kind === 'DIALOGUE')
    .map(({ lesson }) => {
      const passage = lesson.passage!
      const best = passage.lines.flatMap((line) => {
        const scores = practiceAttempts
          .filter((a) => a.skill === 'SPEAKING' && a.sentenceId === line.sentence.id)
          .map((a) => a.score ?? 0)
        return scores.length > 0 ? [Math.max(...scores)] : []
      })
      return {
        lessonKey: lesson.key,
        lessonTitle: lesson.title,
        passage,
        bestScore:
          best.length === 0 ? null : Math.round(best.reduce((t, x) => t + x, 0) / best.length),
      }
    })
}

/** Saves a practice session (D58): its attempts and its time. */
export function mockFinishPractice(attempts: SkillAttempt[], durationSeconds: number): void {
  if (attempts.length === 0)
    throw new ApiError(400, 'Invalid request', { attempts: 'must not be empty' })
  practiceAttempts.push(...attempts.map((a) => ({ ...a, lessonKey: undefined })))
  secondsToday += Math.min(Math.max(durationSeconds, 0), 3600)
}

/** The longest mock word covering the tapped character (D46). */
export function mockLookup(text: string, offset: number): LookupResult {
  const words = Object.values(COURSES).flatMap((c) =>
    c.units.flatMap((u) => u.lessons.flatMap((l) => l.words)),
  )
  let best: LookupResult = { start: offset, end: offset + 1, word: null }
  for (const w of words) {
    for (const form of [w.written, w.reading]) {
      if (!form) continue
      for (let start = Math.max(0, offset - form.length + 1); start <= offset; start++) {
        const end = start + form.length
        if (
          text.startsWith(form, start) &&
          end > offset &&
          (!best.word || end - start > best.end - best.start)
        ) {
          best = {
            start,
            end,
            word: {
              id: w.id,
              written: w.written,
              reading: w.reading,
              meaningsVi: w.meaningsVi,
              partOfSpeech: w.partOfSpeech,
              level: w.level,
            },
          }
        }
      }
    }
  }
  return best
}

/** Grammar of the mock N5 lesson (D64), for the grammar book and Ask AI in Mock Mode. */
const MOCK_GRAMMAR: { lessonKey: string; item: GrammarItem }[] = [
  {
    lessonKey: 'ja.n5.u02.l01',
    item: {
      id: 9001,
      key: 'ja.grammar.mock.kore-sore-are',
      pattern: 'これ・それ・あれ は N です',
      meaningVi: 'Cái này / cái đó / cái kia là N',
      explanationVi:
        'これ chỉ vật gần người nói, それ gần người nghe, あれ xa cả hai. Hỏi vật gì thì dùng 何ですか.',
      level: 'N5',
      examples: [CLASSROOM[0], CLASSROOM[1]],
    },
  },
]

function grammarMastery(lessonKey: string): Mastery {
  const s = lessonStates(courseOf(lessonKey)).get(lessonKey)
  return s === 'COMPLETED' || s === 'TESTED_OUT' ? 'LEARNING' : 'NOT_STARTED'
}

export function mockGrammarBook(): GrammarBookItem[] {
  return MOCK_GRAMMAR.map(({ lessonKey, item }) => {
    const { unit } = findLesson(lessonKey)
    return {
      key: item.key,
      pattern: item.pattern,
      meaningVi: item.meaningVi,
      level: item.level,
      courseTitle: COURSES[courseOf(lessonKey)].title,
      unitKey: unit.key,
      unitTitle: unit.title,
      mastery: grammarMastery(lessonKey),
      openMistakes: 0,
    }
  })
}

export function mockGrammarPoint(key: string): GrammarPointDetail {
  const found = MOCK_GRAMMAR.find((g) => g.item.key === key)
  if (!found) throw new ApiError(404, `Grammar point not found: ${key}`)
  const { unit, lesson } = findLesson(found.lessonKey)
  return {
    grammar: found.item,
    mastery: grammarMastery(found.lessonKey),
    lessons: [
      {
        key: lesson.key,
        title: lesson.title,
        unitTitle: unit.title,
        state: lessonStates(courseOf(lesson.key)).get(lesson.key) ?? 'LOCKED',
      },
    ],
    openMistakes: 0,
  }
}

/**
 * The mock mistake book (D60): the latest practice attempt per skill and sentence/kana under 50,
 * due at once. shortcut: no fix counting or resolved list in Mock Mode.
 */
function mockMistakeList(): Mistake[] {
  const sentences = uniqueById(
    Object.values(COURSES).flatMap((c) =>
      c.units.flatMap((u) => u.lessons.flatMap(lessonSentenceList)),
    ),
  )
  const kana = [...KANA.HIRAGANA, ...KANA.KATAKANA]
  const latest = new Map<string, SkillAttempt>()
  for (const a of practiceAttempts.filter((x) => x.score !== null)) {
    latest.set(`${a.skill}:${a.sentenceId ? `s${a.sentenceId}` : `k${a.kanaId}`}`, a)
  }
  return [...latest.values()]
    .filter((a) => (a.score ?? 0) < MOCK_MISTAKE_BELOW)
    .map((a, i) => ({
      id: i + 1,
      source: 'EXERCISE',
      skill: a.skill,
      sentence: sentences.find((x) => x.id === a.sentenceId) ?? null,
      kana: kana.find((x) => x.id === a.kanaId) ?? null,
      grammar: null,
      original: null,
      corrected: null,
      explanation: null,
      timesWrong: 1,
      fixes: 0,
      lastWrongAt: new Date().toISOString(),
      dueOn: new Date().toISOString().slice(0, 10),
      resolvedAt: null,
    }))
}

export function mockMistakeBook(status: string): PageResponse<Mistake> {
  const content = status === 'resolved' ? [] : mockMistakeList()
  return { content, page: 0, size: 20, totalElements: content.length, totalPages: 1 }
}

export function mockDueMistakes(limit: number): DueMistakes {
  const all = mockMistakeList()
  return { totalDue: all.length, mistakes: all.slice(0, limit) }
}
