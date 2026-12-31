export interface User {
  id: number
  email: string
  displayName: string
  /** Whether the learner proved the address is theirs; studying does not need it. */
  emailVerified: boolean
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: User
}

export type FeedbackCategory = 'BUG' | 'CONTENT' | 'IDEA' | 'OTHER'

/** Mirrors Spring's RFC 7807 ProblemDetail, see plan/phases/00-overview.md §1.2. */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: Record<string, string>
}

export interface Language {
  id: number
  code: string
  name: string
  /** BCP 47 locale for speech synthesis and recognition (D74), e.g. ja-JP. */
  speechLocale: string
}
export type LearningGoal = 'JLPT' | 'CONVERSATION' | 'TRAVEL'

/** Mirrors backend account.dto.ProfileResponse. */
export interface Profile {
  timezone: string
  goal: LearningGoal | null
  dailyMinutes: number
  dailyNewItems: number
  onboardedAt: string | null
  /** Code of the language every learning page is scoped to (D70). */
  studyLanguage: string
  /** Daily study reminder email (R7): on or off, and the local hour it is sent. */
  reminderEnabled: boolean
  reminderHour: number
}

export type ProfileUpdate = Partial<Omit<Profile, 'onboardedAt'>>

/** Mirrors backend HealthController.HealthResponse. */
export interface HealthResponse {
  status: string
  time: string
}

/** Curriculum models matching backend CourseResponse. */
export type CourseLevel = string | null
export type ContentStatus = 'DRAFT' | 'REVIEWED'

export interface LessonSummary {
  id: number
  key: string
  position: number
  title: string
  status: ContentStatus
  itemCount: number
}

export interface Unit {
  id: number
  key: string
  position: number
  title: string
  description: string
  status: ContentStatus
  lessons: LessonSummary[]
}

export interface Course {
  id: number
  key: string
  language: string
  level: string | null
  title: string
  description: string
  status: ContentStatus
  units: Unit[]
}

export interface ExamplesResponse {
  examples: string[]
}

/** Generic paginated response mirroring backend PageResponse<T>. */
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** Word summary item from GET /api/v1/dictionary/words?lang=... */
export interface WordSummary {
  id: number
  written: string | null
  reading: string
  meaningsVi: string[]
  partOfSpeech: string[]
  level: string | null
}

/** Example sentence attached to a dictionary word. */
export interface WordExample {
  text: string
  reading: string | null
  translationVi: string
}

/** Full word detail with examples & source from GET /api/v1/dictionary/words/{id}. */
export interface WordDetail {
  id: number
  written: string | null
  reading: string
  meaningsVi: string[]
  meaningsEn: string[]
  partOfSpeech: string[]
  level: string | null
  note: string | null
  examples: WordExample[]
}

/** Level count from GET /api/v1/dictionary/levels?lang=... */
export interface LevelCount {
  level: string | null
  name: string | null
  wordCount: number
}

// ---- Learning: Kana course, lesson progress, review (R2) ----

export type KanaScript = 'HIRAGANA' | 'KATAKANA'
export type KanaGroup = 'BASIC' | 'DAKUTEN' | 'HANDAKUTEN' | 'YOON'

/** One kana character (curriculum KanaResponse). */
export interface Kana {
  id: number
  key: string
  character: string
  romaji: string
  script: KanaScript
  group: KanaGroup
  row: string
  position: number
}

/** PRO: not done, and outside what the learner's plan allows (D125). */
export type LessonState = 'LOCKED' | 'PRO' | 'AVAILABLE' | 'COMPLETED' | 'TESTED_OUT'
export type Mastery = 'NOT_STARTED' | 'LEARNING' | 'FAMILIAR' | 'MASTERED'

export interface LessonProgressItem {
  key: string
  title: string
  itemCount: number
  state: LessonState
  score: number | null
}

export interface UnitProgress {
  key: string
  title: string
  description: string | null
  /** "Bây giờ bạn có thể…" statements (D34). */
  canDo: string[]
  canTestOut: boolean
  lessons: LessonProgressItem[]
}

/** GET /api/v1/learning/courses/{courseKey} */
export interface CourseProgress {
  key: string
  title: string
  description: string | null
  nextLessonKey: string | null
  units: UnitProgress[]
}

/** A word as taught in a lesson or asked in a review; `written` is null for kana-only words. */
export interface WordItem {
  id: number
  key: string
  language: string
  written: string | null
  reading: string
  meaningsVi: string[]
  partOfSpeech: string[]
  level: string | null
  note: string | null
}

/** A kanji with its Hán Việt reading and on/kun readings in order. */
export interface HanCharacterItem {
  id: number
  key: string
  language: string
  character: string
  meaningsVi: string[]
  hanViet: string[]
  onReadings: string[]
  kunReadings: string[]
  strokeCount: number | null
  level: string | null
}

/** An example sentence. `furigana` is the bracket form 先生[せんせい]は… (D45), when it has kanji. */
export interface SentenceItem {
  id: number
  key: string
  text: string
  reading: string | null
  furigana: string | null
  translationVi: string
}

/** LISTENING: heard before its text is shown (D122). */
export type PassageKind = 'DIALOGUE' | 'READING' | 'LISTENING'

/** A lesson's dialogue or reading text (D44); `speaker` is null in a reading text. */
export interface Passage {
  key: string
  kind: PassageKind
  title: string
  lines: { speaker: string | null; sentence: SentenceItem }[]
  /** The main idea, then wrong ones (D115); empty when there is no such question. */
  gist: string[]
  /** A question about a detail; the first of `answers` is right. */
  question: string | null
  answers: string[]
}

export interface GrammarItem {
  id: number
  key: string
  pattern: string
  meaningVi: string | null
  explanationVi: string
  level: string | null
  examples: SentenceItem[]
}

/** GET /api/v1/learning/lessons/{lessonKey}: items grouped by type, in lesson order. */
export interface LessonDetail {
  key: string
  title: string
  unitKey: string
  courseKey: string
  state: LessonState
  kana: Kana[]
  words: WordItem[]
  characters: HanCharacterItem[]
  grammar: GrammarItem[]
  sentences: SentenceItem[]
  passage: Passage | null
  /** A cloze of the examples of its grammar points (D114). */
  grammarQuestions: GrammarQuestion[]
}

/** What a placement test knows of a lesson: its content, without the learner's state. */
export type TestLesson = Omit<LessonDetail, 'state' | 'grammarQuestions'>

/** POST /api/v1/learning/lessons/{lessonKey}/complete */
export interface CompleteLessonResult {
  lessonKey: string
  state: LessonState
  score: number
  newCards: number
  nextLessonKey: string | null
}

/** GET /api/v1/learning/courses/{courseKey}/units/{unitKey}/test */
export interface UnitTest {
  courseKey: string
  unitKey: string
  title: string
  passScore: number
  lessons: TestLesson[]
  grammarQuestions: GrammarQuestion[]
}

/** The task closing a unit (D115). */
export interface UnitTask {
  unitKey: string
  title: string
  steps: string[]
  /** Sentences to hear before answering; empty for most. */
  listen: SentenceItem[]
  /** One way to say it, shown afterwards. */
  model: SentenceItem[]
}

/** "Pick the missing part" of one example of a grammar point. */
export interface GrammarQuestion {
  grammarKey: string
  sentence: SentenceItem
  cloze: { before: string; after: string }
  answer: string
  options: string[]
}

/** POST /api/v1/learning/courses/{courseKey}/units/{unitKey}/test-out */
export interface TestOutResult {
  passed: boolean
  passScore: number
  testedOutLessonKeys: string[]
  nextLessonKey: string | null
}

/** GET /api/v1/learning/kana?script= */
export interface KanaProgress {
  kana: Kana
  mastery: Mastery
}

export type CardState = 'NEW' | 'LEARNING' | 'REVIEW' | 'RELEARNING'
export type QuestionType =
  | 'KANA_TO_ROMAJI'
  | 'AUDIO_TO_KANA'
  | 'WRITE_KANA'
  | 'WORD_TO_MEANING'
  | 'AUDIO_TO_MEANING'
  | 'MEANING_TO_KANA'
  | 'WORD_TO_READING'
  | 'KANJI_TO_MEANING'
  | 'KANJI_TO_READING'
  | 'GRAMMAR_CLOZE'
  | 'GRAMMAR_BUILD'
  | 'MEANING_TO_SPELLING'
  | 'AUDIO_TO_SPELLING'
export type Rating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY'

/**
 * A due card ready to ask. Exactly one of `kana`, `word`, `character`, `grammar` is set. `answer`
 * is what counts as right; `options` is empty for typed (MEANING_TO_KANA), rebuilt
 * (GRAMMAR_BUILD) and self-graded questions. A grammar card (D63) has the example `sentence` it
 * asks about, and for a cloze the text `before` and `after` the hidden part.
 */
export interface ReviewCard {
  cardId: number
  state: CardState
  questionType: QuestionType
  kana: Kana | null
  word: WordItem | null
  character: HanCharacterItem | null
  grammar?: GrammarItem | null
  sentence?: SentenceItem | null
  cloze?: { before: string; after: string } | null
  answer: string
  options: string[]
}

/** POST /api/v1/reviews/words/{wordId} */
export interface AddWordResult {
  wordId: number
  created: boolean
}

/** GET /api/v1/reviews/due */
export interface DueCards {
  totalDue: number
  cards: ReviewCard[]
}

/** POST /api/v1/reviews/{cardId}: multiple choice sends `correct`, WRITE_KANA sends `rating`. */
export interface ReviewAnswer {
  questionType: QuestionType
  correct?: boolean
  rating?: Rating
  responseMs?: number
}

export interface ReviewResult {
  cardId: number
  rating: Rating
  state: CardState
  intervalDays: number
  dueAt: string
}

// ---- Today and progress (R4) ----

/** Days studied in a row (D30); a missed day this week may have been bridged by the freeze. */
export interface Streak {
  current: number
  studiedToday: boolean
  freezeUsedThisWeek: boolean
}

export type TodayStepKind = 'REVIEW' | 'LESSON' | 'PRACTICE'

/** The four skills a lesson exercises (D48), in the order ties are broken (D52). */
export type Skill = 'SPEAKING' | 'LISTENING' | 'READING' | 'WRITING'

export interface TodayStep {
  kind: TodayStepKind
  title: string
  lessonKey: string | null
  cardCount: number
  done: boolean
  /** The skill to practise (PRACTICE step, D52). */
  skill: Skill | null
  /** Mistakes due with the REVIEW step (D62). */
  mistakeCount?: number
}

/** GET /api/v1/learning/today (D31) */
export interface TodayPlan {
  date: string
  goalMinutes: number
  minutesToday: number
  streak: Streak
  courseKey: string | null
  courseTitle: string | null
  steps: TodayStep[]
  allDone: boolean
  /** Days since the learner last studied (0 = today); null if they never did. */
  daysAway: number | null
  /** Nothing is left to learn on the learner's plan, and Pro has more (D125). */
  needsPro?: boolean
}

/** GET /api/v1/billing/plan (D125) */
export interface Plan {
  /** Whether plans apply to this account yet. */
  limited: boolean
  /** End of the paid period; null without one. */
  proUntil: string | null
}

/** GET /api/v1/push: the key browsers subscribe with; null while push is off on the server. */
export interface PushConfig {
  publicKey: string | null
}

export type CardTarget = 'KANA' | 'WORD' | 'HAN_CHARACTER' | 'GRAMMAR_POINT'

/** GET /api/v1/learning/progress */
export interface LearnerProgress {
  streak: Streak
  goalMinutes: number
  lastWeek: { date: string; minutes: number; studied: boolean }[]
  courses: { key: string; title: string; lessonsDone: number; lessonsTotal: number }[]
  items: { target: CardTarget; byMastery: Partial<Record<Mastery, number>> }[]
  canDo: { courseTitle: string; unitKey: string; unitTitle: string; statements: string[] }[]
  /** Average exercise score per skill over 30 days (D54); `score` is null when nothing was scored. */
  skills: { skill: Skill; score: number | null; count: number }[]
  /** Review accuracy over 30 days (D54); `rate` 0–100 is null without reviews. */
  memory: { correct: number; answers: number; rate: number | null }
}

/**
 * One exercise for POST /api/v1/learning/skill-attempts (D49) or a practice session (D58). `score`
 * 0–100, null when skipped; about a sentence or a kana (D56), never both; no `lessonKey` in practice.
 */
export interface SkillAttempt {
  skill: Skill
  lessonKey?: string
  sentenceId?: number
  kanaId?: number
  score: number | null
}

/** Where a practice session takes what it practises from (D55). */
export type PracticeSource = 'MIXED' | 'UNIT' | 'MISTAKES'

/** Session lengths the learner can choose (D55). */
export type PracticeSize = 5 | 10 | 20

export interface PracticeOptions {
  size: PracticeSize
  source: PracticeSource
  /** The unit key, for the UNIT source. */
  unit?: string
}

/**
 * GET /api/v1/practice/{skill} (D52, D55): sentences, or kana when the source has none (D56). At
 * most one list is non-empty.
 */
export interface PracticeSession {
  skill: Skill
  source: PracticeSource
  sentences: SentenceItem[]
  kana: Kana[]
}

/** One skill on the practice page (D53). */
export interface PracticeSkillCard {
  skill: Skill
  /** Average over 30 days; null when not practised. */
  score: number | null
  count: number
  /** False while there is nothing to practise in that skill (speaking before the first N5 lesson). */
  open: boolean
  /** Sentences or kana last scored below 50 in 30 days. */
  mistakes: number
  /** The weakest open skill. */
  suggested: boolean
}

/** GET /api/v1/practice (D53) */
export interface PracticeOverview {
  skills: PracticeSkillCard[]
  units: { key: string; title: string; courseTitle: string }[]
  dialogues: number
}

/** GET /api/v1/practice/dialogues (D57): a dialogue to role-play. */
export interface Dialogue {
  lessonKey: string
  lessonTitle: string
  passage: Passage
  /** Average of the best spoken score per line tried; null before the first try. */
  bestScore: number | null
}

/** POST /api/v1/practice/sessions (D58) */
export interface PracticeSessionResult {
  durationSeconds: number
  attempts: SkillAttempt[]
}

/** GET /api/v1/dictionary/lookup: `text.slice(start, end)` is the word, or the tapped character. */
export interface LookupResult {
  start: number
  end: number
  word: WordSummary | null
}

/** GET /api/v1/learning/courses/{courseKey}/test (D32) */
export interface CourseTest {
  courseKey: string
  title: string
  passScore: number
  /** Some unfinished lessons of every unit, others each time (D114). */
  lessons: TestLesson[]
  grammarQuestions: GrammarQuestion[]
}

export type MistakeSource = 'EXERCISE' | 'AI_CONVERSATION'

/**
 * GET /api/v1/mistakes (D60): an exercise mistake has a `skill` and a `sentence` or `kana`; an AI
 * one has `original`, `corrected` and maybe `explanation` and `grammar`. `dueOn` is null when it is
 * never reviewed (AI) or already fixed; `fixes` counts toward the 2 that resolve it (D61).
 */
export interface Mistake {
  id: number
  source: MistakeSource
  skill: Skill | null
  sentence: SentenceItem | null
  kana: Kana | null
  grammar: { key: string; pattern: string; meaningVi: string | null } | null
  original: string | null
  corrected: string | null
  explanation: string | null
  timesWrong: number
  fixes: number
  lastWrongAt: string
  dueOn: string | null
  resolvedAt: string | null
}

/** GET /api/v1/mistakes/due (D62) */
export interface DueMistakes {
  totalDue: number
  mistakes: Mistake[]
}

/** GET /api/v1/learning/grammar (D64): one point of the grammar book, in course order. */
export interface GrammarBookItem {
  key: string
  pattern: string
  meaningVi: string | null
  level: string | null
  courseTitle: string
  unitKey: string
  unitTitle: string
  mastery: Mastery
  openMistakes: number
}

/** GET /api/v1/learning/grammar/{key} (D64) */
export interface GrammarPointDetail {
  grammar: GrammarItem
  mastery: Mastery
  lessons: { key: string; title: string; unitTitle: string; state: LessonState }[]
  openMistakes: number
}

/** Row of GET /api/v1/admin/users (D126) */
export interface AdminUser {
  id: number
  email: string
  displayName: string
  admin: boolean
  emailVerified: boolean
  createdAt: string
  /** Null when the account may be used. */
  lockedAt: string | null
  languageCode: string | null
  lastStudiedOn: string | null
  lessonsDone: number
  proUntil: string | null
  paidVnd: number
}

export type AdminUserFilter = 'ALL' | 'PRO' | 'LOCKED'

/** GET /api/v1/admin/stats (D126); days and months are oldest first. */
export interface AdminStats {
  totals: {
    users: number
    newLast7Days: number
    newLast30Days: number
    verified: number
    locked: number
    pro: number
    activeToday: number
    activeLast7Days: number
    activeLast30Days: number
    revenueVnd: number
  }
  days: { date: string; signUps: number; activeLearners: number; aiCalls: number }[]
  months: { month: string; revenueVnd: number; payments: number }[]
  languages: { code: string; learners: number }[]
  retention: { day: number; learners: number; cameBack: number }[]
  /** `email` is null once the account is deleted. */
  payments: {
    id: number
    email: string | null
    amountVnd: number
    reference: string
    paidAt: string
    endsAt: string
  }[]
}

/** GET /api/v1/exams (D127): a mock exam of the language being studied. */
export interface ExamSummary {
  key: string
  title: string
  minutes: number
  questions: number
  /** Part of the Pro plan for this learner. */
  locked: boolean
  last: ExamAttempt | null
}

/** A finished mock exam; the scores are estimates. */
export interface ExamAttempt {
  id: number
  /** Option numbers from 1 in question order, 0 for a question left blank. */
  answers: number[]
  /** 0–120 */
  languageScore: number
  /** 0–60; null, like `passed`, when the listening part was left out. */
  listeningScore: number | null
  passed: boolean | null
  durationSeconds: number
  finishedAt: string
}

/** Japanese text has furigana in brackets, `漢字[かんじ]`; the tested word is in braces. */
export interface ExamQuestion {
  text: string | null
  /** What is heard; empty outside the listening part. */
  script: { who: 'narrator' | 'man' | 'woman'; text: string }[]
  options: string[]
  /** The right option, from 1. */
  answer: number
  why: string
}

/** Questions of one type, sometimes about one text. */
export interface ExamGroup {
  name: string
  ask: string
  tip: string
  text: string | null
  /** The options are only heard. */
  spoken: boolean
  questions: ExamQuestion[]
}

export interface ExamSection {
  name: string
  minutes: number
  listening: boolean
  groups: ExamGroup[]
}

export interface ExamPaper {
  key: string
  course: string
  title: string
  pass: number
  sections: ExamSection[]
}

/** GET /api/v1/exams/{key}: attempts are newest first. */
export interface Exam {
  paper: ExamPaper
  attempts: ExamAttempt[]
}

/** POST /api/v1/exams/{key}/attempts */
export interface ExamAnswers {
  answers: number[]
  listening: boolean
  durationSeconds: number
}
