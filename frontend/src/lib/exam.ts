import type { ExamPaper, ExamQuestion } from '@/types/domain'

/** Largest estimated scores and the least a part needs, as in JLPT N5 and N4 (D127). */
export const LANGUAGE_SCORE = { max: 120, min: 38 }
export const LISTENING_SCORE = { max: 60, min: 19 }

/** An exam being taken, kept in this browser so that a reload loses nothing. */
export interface ExamRun {
  /** Section being done or about to start; `sections.length` once all are done. */
  section: number
  /** When the running section closes (epoch ms); null between two sections. */
  endsAt: number | null
  /** Option numbers in question order, 0 for none. */
  answers: number[]
  /** Questions already heard: the recording plays once, as in the real test. */
  heard: number[]
  /** The listening part was left out. */
  noListening: boolean
  /** Seconds spent in closed sections. */
  seconds: number
}

export function questionsOf(paper: ExamPaper): ExamQuestion[] {
  return paper.sections.flatMap((s) => s.groups.flatMap((g) => g.questions))
}

/** Place in the whole exam of the first question of a group. */
export function firstQuestion(paper: ExamPaper, section: number, group: number): number {
  let at = 0
  for (let s = 0; s <= section; s++) {
    const groups = paper.sections[s].groups
    for (const g of s === section ? groups.slice(0, group) : groups) at += g.questions.length
  }
  return at
}

export function newRun(paper: ExamPaper): ExamRun {
  return {
    section: 0,
    endsAt: null,
    answers: questionsOf(paper).map(() => 0),
    heard: [],
    noListening: false,
    seconds: 0,
  }
}

/** Closes the running section, by hand or because its time is up. */
export function closeSection(paper: ExamPaper, run: ExamRun, now: number): ExamRun {
  if (run.endsAt === null) return run
  const left = Math.max(0, Math.round((run.endsAt - now) / 1000))
  return {
    ...run,
    section: run.section + 1,
    endsAt: null,
    seconds: run.seconds + paper.sections[run.section].minutes * 60 - left,
  }
}

function runKey(userId: number | undefined, examKey: string): string {
  return `learnflow-exam:${userId ?? ''}:${examKey}`
}

/** The exam left unfinished in this browser; null when there is none that fits the paper. */
export function loadRun(userId: number | undefined, paper: ExamPaper): ExamRun | null {
  try {
    const run = JSON.parse(localStorage.getItem(runKey(userId, paper.key)) ?? 'null') as ExamRun
    return run?.answers?.length === questionsOf(paper).length ? run : null
  } catch {
    return null
  }
}

export function saveRun(userId: number | undefined, examKey: string, run: ExamRun | null): void {
  try {
    if (run) localStorage.setItem(runKey(userId, examKey), JSON.stringify(run))
    else localStorage.removeItem(runKey(userId, examKey))
  } catch {
    // Storage is full or blocked: the exam goes on, only a reload would lose it.
  }
}

/** 754 → "12:34". */
export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
