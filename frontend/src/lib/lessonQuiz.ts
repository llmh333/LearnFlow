import { OPTION_COUNT, buildRomajiQuiz, shuffle } from './kanaQuiz'
import type { GrammarQuestion, Kana, LessonDetail, WordItem } from '@/types/domain'

export type QuizKind = 'kana' | 'word' | 'kanji' | 'sentence' | 'grammar'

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
  /** The sentence around the missing part, for a grammar question. */
  cloze?: GrammarQuestion['cloze']
}

/** Questions one lesson practice asks at most (a lesson is about ten minutes). */
export const MAX_QUESTIONS = 10
/** How many of them are about the lesson's grammar at least, when it teaches any (D114). */
const GRAMMAR_QUESTIONS = 3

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
 * that would offer fewer than two options is left out. Every grammar point has a question ("pick the
 * missing part"), three in all when the lesson teaches fewer. Mixed and capped at
 * {@link MAX_QUESTIONS}.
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
  const asked = new Set<string>()
  const clozes = shuffle(lesson.grammarQuestions, random)
  const grammar = [
    ...clozes.filter((q) => !asked.has(q.grammarKey) && asked.add(q.grammarKey)),
    ...clozes,
  ]
    .filter((q, i, list) => list.indexOf(q) === i)
    .slice(0, Math.max(GRAMMAR_QUESTIONS, asked.size))
    .map((q): QuizItem => ({
      key: `${q.grammarKey}:${q.sentence.key}`,
      kind: 'grammar',
      text: q.sentence.translationVi,
      reading: null,
      answer: q.answer,
      options: q.options,
      cloze: q.cloze,
    }))
  return shuffle([...grammar, ...shuffle(all, random).slice(0, max - grammar.length)], random)
}
