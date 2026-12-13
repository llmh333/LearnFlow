import { sentencePieces } from './furigana'
import { normalizeJapanese } from './japaneseText'
import { OPTION_COUNT, shuffle } from './kanaQuiz'
import type { LessonDetail, Passage, SentenceItem, Skill } from '@/types/domain'

/**
 * Four-skill exercises built from a lesson's own content (D48), the same every time for the same
 * lesson: nothing is generated while learning (D4).
 */
export type Exercise =
  /** Hear a sentence, type it in kana. */
  | { kind: 'dictation'; skill: 'LISTENING'; sentence: SentenceItem }
  /** Hear a sentence, pick its meaning. */
  | {
      kind: 'listenChoice'
      skill: 'LISTENING'
      sentence: SentenceItem
      options: string[]
      answer: string
    }
  /** Listen, say it, get a soft score (D50). */
  | { kind: 'shadowing'; skill: 'SPEAKING'; sentence: SentenceItem }
  /** Read the passage; not scored, the questions after it are. */
  | { kind: 'passage'; skill: 'READING'; passage: Passage }
  /** Read a sentence, pick its meaning. */
  | {
      kind: 'readChoice'
      skill: 'READING'
      sentence: SentenceItem
      options: string[]
      answer: string
    }
  /** Put the shuffled pieces back in order. */
  | { kind: 'build'; skill: 'WRITING'; sentence: SentenceItem; pieces: string[]; answer: string[] }
  /** See the sentence without furigana and its meaning, type its reading. */
  | { kind: 'typeReading'; skill: 'WRITING'; sentence: SentenceItem }

export interface SkillPart {
  skill: Skill
  exercises: Exercise[]
}

/** How each skill is named in the app. */
export const SKILL_LABELS: Record<Skill, string> = {
  LISTENING: 'Listening',
  READING: 'Reading',
  SPEAKING: 'Speaking',
  WRITING: 'Writing',
}

/** Order of the parts after the quiz: input before output. */
export const PART_ORDER: Skill[] = ['LISTENING', 'READING', 'SPEAKING', 'WRITING']

/** Longest reading, in kana, worth typing from dictation. */
export const MAX_DICTATION_LENGTH = 16

const PER_PART = 2
const SHADOWING_COUNT = 3

/** A small seeded generator (mulberry32) so a lesson's exercises never change between visits. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Every sentence the lesson shows, passage lines first, each once. */
export function lessonSentences(lesson: LessonDetail): SentenceItem[] {
  const all = [
    ...(lesson.passage?.lines.map((l) => l.sentence) ?? []),
    ...lesson.sentences,
    ...lesson.grammar.flatMap((g) => g.examples),
  ]
  const seen = new Set<number>()
  return all.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)))
}

/** The right translation and up to three others from the pool, shuffled; null with no other. */
function meaningOptions(
  sentence: SentenceItem,
  pool: SentenceItem[],
  random: () => number,
): string[] | null {
  const others = [
    ...new Set(pool.map((s) => s.translationVi).filter((t) => t !== sentence.translationVi)),
  ]
  if (others.length === 0) return null
  return shuffle(
    [sentence.translationVi, ...shuffle(others, random).slice(0, OPTION_COUNT - 1)],
    random,
  )
}

function canDictate(s: SentenceItem): boolean {
  const reading = normalizeJapanese(s.reading ?? s.text)
  return (
    reading.length > 0 &&
    reading.length <= MAX_DICTATION_LENGTH &&
    !/[^\p{sc=Hiragana}\p{sc=Katakana}ー]/u.test(reading)
  )
}

function buildable(s: SentenceItem): string[] | null {
  const pieces = sentencePieces(s.text)
  return pieces.length >= 3 ? pieces : null
}

function choice<K extends 'listenChoice' | 'readChoice'>(
  kind: K,
  sentence: SentenceItem,
  pool: SentenceItem[],
  random: () => number,
): Exercise | null {
  const options = meaningOptions(sentence, pool, random)
  if (!options) return null
  const skill = kind === 'listenChoice' ? 'LISTENING' : 'READING'
  return { kind, skill, sentence, options, answer: sentence.translationVi } as Exercise
}

function build(sentence: SentenceItem, random: () => number): Exercise | null {
  const answer = buildable(sentence)
  if (!answer) return null
  let pieces = shuffle(answer, random)
  // A shuffle that happens to keep the order would be no exercise.
  if (pieces.every((p, i) => p === answer[i])) pieces = [...answer.slice(1), answer[0]]
  return { kind: 'build', skill: 'WRITING', sentence, pieces, answer }
}

function present<T>(items: (T | null)[]): T[] {
  return items.filter((x): x is T => x !== null)
}

/**
 * The skill parts of a lesson (D48), in {@link PART_ORDER}; a skill with nothing to practise is
 * left out, and a lesson without sentences (Kana) has none.
 */
export function buildSkillParts(lesson: LessonDetail): SkillPart[] {
  const pool = lessonSentences(lesson)
  if (pool.length === 0) return []
  const rnd = (skill: Skill) => seededRandom(`${lesson.key}:${skill}`)

  const listening = (() => {
    const random = rnd('LISTENING')
    const order = shuffle(pool, random)
    const dictation = order.filter(canDictate).slice(0, PER_PART)
    const rest = order.filter((s) => !dictation.includes(s))
    return [
      ...dictation.map((sentence): Exercise => ({
        kind: 'dictation',
        skill: 'LISTENING',
        sentence,
      })),
      ...present(rest.slice(0, PER_PART).map((s) => choice('listenChoice', s, pool, random))),
    ]
  })()

  const reading = (() => {
    const random = rnd('READING')
    const passage = lesson.passage
    const lines = passage ? passage.lines.map((l) => l.sentence) : pool
    const uniqueLines = lines.filter(
      (s, i) => lines.findIndex((o) => o.translationVi === s.translationVi) === i,
    )
    const questions = present(
      shuffle(uniqueLines, random)
        .slice(0, PER_PART)
        .map((s) => choice('readChoice', s, pool, random)),
    )
    return passage
      ? [{ kind: 'passage', skill: 'READING', passage } as Exercise, ...questions]
      : questions
  })()

  const speaking = shuffle(pool, rnd('SPEAKING'))
    .slice(0, SHADOWING_COUNT)
    .map((sentence): Exercise => ({ kind: 'shadowing', skill: 'SPEAKING', sentence }))

  const writing = (() => {
    const random = rnd('WRITING')
    return present(shuffle(pool, random).map((s) => build(s, random))).slice(0, PER_PART)
  })()

  const parts: Record<Skill, Exercise[]> = {
    LISTENING: listening,
    READING: reading,
    SPEAKING: speaking,
    WRITING: writing,
  }
  return PART_ORDER.filter((skill) => parts[skill].length > 0).map((skill) => ({
    skill,
    exercises: parts[skill],
  }))
}

/**
 * A practice session's exercises (D52): one per sentence, all of the skill. Listening alternates
 * dictation and meaning; writing builds the sentence when it can be cut, else types its reading.
 */
export function buildPracticeExercises(skill: Skill, sentences: SentenceItem[]): Exercise[] {
  const random = seededRandom(`practice:${skill}:${sentences.map((s) => s.id).join(',')}`)
  return present(
    sentences.map((sentence, i): Exercise | null => {
      switch (skill) {
        case 'SPEAKING':
          return { kind: 'shadowing', skill, sentence }
        case 'LISTENING':
          return i % 2 === 0 && canDictate(sentence)
            ? { kind: 'dictation', skill, sentence }
            : (choice('listenChoice', sentence, sentences, random) ?? {
                kind: 'dictation',
                skill,
                sentence,
              })
        case 'READING':
          return choice('readChoice', sentence, sentences, random)
        case 'WRITING':
          return build(sentence, random) ?? { kind: 'typeReading', skill, sentence }
      }
    }),
  )
}

/** Whether an exercise gets a score (the passage itself is just read). */
export function isScored(e: Exercise): boolean {
  return e.kind !== 'passage'
}
