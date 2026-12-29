import { OPTION_COUNT, buildRomajiQuiz, shuffle } from './kanaQuiz'
import type { Kana, LessonDetail, WordItem } from '@/types/domain'

export type QuizKind = 'kana' | 'word' | 'kanji' | 'sentence'

/** One multiple-choice question of a lesson practice or a placement test. */
export interface QuizItem {
  key: string
  kind: QuizKind
  /** What is shown: a kana, a word, a kanji or a sentence. */
  text: string
  /** Furigana for words; the kana reading for sentences. */
  reading: string | null
  answer: string
  options: string[]
}

/** Questions one lesson practice asks at most (a lesson is about ten minutes). */
export const MAX_QUESTIONS = 10

/** Whether two meanings overlap, e.g. "sách" and "sách, gốc": never offer both. */
export function overlaps(a: string, b: string): boolean {
  const x = a.toLowerCase()
  const y = b.toLowerCase()
  return x.includes(y) || y.includes(x)
}

function choices(answer: string, pool: string[], random: () => number): string[] {
  const distractors = shuffle(
    [...new Set(pool)].filter((p) => !overlaps(p, answer)),
    random,
  ).slice(0, OPTION_COUNT - 1)
  return shuffle([answer, ...distractors], random)
}

function kanaItems(kana: Kana[], random: () => number): QuizItem[] {
  return buildRomajiQuiz(kana, kana, kana.length, random).map((q) => ({
    key: q.kana.key,
    kind: 'kana',
    text: q.kana.character,
    reading: null,
    answer: q.kana.romaji,
    options: q.options,
  }))
}

function wordItems(words: WordItem[], random: () => number): QuizItem[] {
  return words.map((w) => ({
    key: w.key,
    kind: 'word',
    text: w.written ?? w.reading,
    reading: w.written ? w.reading : null,
    answer: w.meaningsVi[0],
    options: choices(
      w.meaningsVi[0],
      words.filter((o) => o.id !== w.id).flatMap((o) => o.meaningsVi.slice(0, 1)),
      random,
    ),
  }))
}

/**
 * The practice of a lesson: recognise every item it teaches (kana → romaji, word → meaning,
 * kanji → meaning, sentence → translation). Distractors come from the same lesson; a question
 * that would offer fewer than two options is left out. Mixed and capped at {@link MAX_QUESTIONS}.
 */
export function buildLessonQuiz(
  lesson: LessonDetail,
  random: () => number = Math.random,
  max = MAX_QUESTIONS,
): QuizItem[] {
  const wordMeanings = lesson.words.flatMap((w) => w.meaningsVi.slice(0, 1))
  const kanji: QuizItem[] = lesson.characters.map((c) => ({
    key: c.key,
    kind: 'kanji',
    text: c.character,
    reading: null,
    answer: c.meaningsVi[0],
    options: choices(
      c.meaningsVi[0],
      [
        ...lesson.characters
          // A character that shares any meaning (天 and 空, 'bầu trời') would be a second right answer.
          .filter((o) => !o.meaningsVi.some((m) => c.meaningsVi.includes(m)))
          .flatMap((o) => o.meaningsVi.slice(0, 1)),
        ...wordMeanings,
      ].filter((m) => !c.meaningsVi.includes(m)),
      random,
    ),
  }))
  const sentencePool = [...lesson.sentences, ...lesson.grammar.flatMap((g) => g.examples)]
  const sentences: QuizItem[] = lesson.sentences.map((s) => ({
    key: s.key,
    kind: 'sentence',
    text: s.text,
    reading: s.reading,
    answer: s.translationVi,
    options: choices(
      s.translationVi,
      sentencePool.filter((o) => o.id !== s.id).map((o) => o.translationVi),
      random,
    ),
  }))
  const all = [
    ...kanaItems(lesson.kana, random),
    ...wordItems(lesson.words, random),
    ...kanji,
    ...sentences,
  ].filter((q) => q.options.length >= 2)
  return shuffle(all, random).slice(0, max)
}

/** A placement test: the unit's kana and words, sampled. */
export function buildUnitTestQuiz(
  kana: Kana[],
  words: WordItem[],
  random: () => number = Math.random,
  max = MAX_QUESTIONS,
): QuizItem[] {
  return shuffle([...kanaItems(kana, random), ...wordItems(words, random)], random)
    .filter((q) => q.options.length >= 2)
    .slice(0, max)
}
