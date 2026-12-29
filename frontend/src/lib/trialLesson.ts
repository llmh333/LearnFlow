import type { Kana, LessonDetail } from '@/types/domain'

/** The first Kana lesson: every new account can open it, so the trial result can be saved to it. */
export const TRIAL_LESSON_KEY = 'ja.kana.u01.l01'

const STORAGE_KEY = 'learnflow_trial'

const VOWELS: [character: string, romaji: string][] = [
  ['あ', 'a'],
  ['い', 'i'],
  ['う', 'u'],
  ['え', 'e'],
  ['お', 'o'],
]

/** The trial's kana, shipped with the page so trying it needs neither an account nor the API. */
export const TRIAL_KANA: Kana[] = VOWELS.map(([character, romaji], index) => ({
  id: index + 1,
  key: `ja.kana.hira.${romaji}`,
  character,
  romaji,
  script: 'HIRAGANA',
  group: 'BASIC',
  row: 'a',
  position: index + 1,
}))

/** The trial as a lesson, for the same quiz builder real lessons use. */
export const TRIAL_LESSON: LessonDetail = {
  key: TRIAL_LESSON_KEY,
  title: 'Hàng あ い う え お',
  unitKey: 'ja.kana.u01',
  courseKey: 'ja.course.kana',
  state: 'AVAILABLE',
  kana: TRIAL_KANA,
  words: [],
  characters: [],
  grammar: [],
  sentences: [],
  passage: null,
  grammarQuestions: [],
}

/** Remembers a finished trial in this tab, until the visitor signs up. */
export function saveTrialScore(score: number): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, String(score))
  } catch {
    // Storage unavailable: the trial is just not carried over.
  }
}

/** The finished trial's score, removed once read; null when there is none. */
export function takeTrialScore(): number | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    const score = raw === null ? NaN : Number(raw)
    return Number.isInteger(score) && score >= 0 && score <= 100 ? score : null
  } catch {
    return null
  }
}
