import { wordsOf } from './englishText'
import { OPTION_COUNT, scorePercent, shuffle } from './kanaQuiz'
import { overlaps } from './lessonQuiz'
import {
  buildKanaExercises,
  canDictate,
  lessonSentences,
  sameQuestion,
  sentenceBuild,
  type Exercise,
} from './skillExercises'
import { spokenText } from './speech'
import type {
  GrammarQuestion,
  HanCharacterItem,
  Kana,
  Passage,
  SentenceItem,
  UnitTest,
  WordItem,
} from '@/types/domain'

/** One question of a unit placement test (D113). */
export type TestQuestion =
  /** Dictation, "hear it, pick its meaning", sentence building and the kana exercises. */
  | { kind: 'exercise'; exercise: Exercise }
  /** Pick the meaning, the reading or the word for what is shown or heard. */
  | {
      kind: 'choice'
      show: 'word' | 'character' | 'meaning' | 'audio'
      text: string
      ask: 'meaning' | 'reading' | 'word'
      options: string[]
      answer: string
    }
  /** Type a word from its meaning; the hint tells it from other words of the same meaning. */
  | {
      kind: 'type'
      meaning: string
      hint: string
      answer: string
      as: 'spelling' | 'pinyin' | 'kana'
    }
  | { kind: 'cloze'; question: GrammarQuestion }
  | { kind: 'read'; sentence: SentenceItem; options: string[]; answer: string }
  /** A passage with one line missing: pick the line. */
  | { kind: 'gap'; passage: Passage; line: number; options: string[]; answer: string }

export interface TestSection {
  label: string
  questions: TestQuestion[]
}

const WORD_COUNT = 10
const GRAMMAR_COUNT = 6
const LISTENING_COUNT = 6
const READING_COUNT = 5
const KANA_COUNT = 8
const KANA_WORD_COUNT = 4

/** The first item of every lesson, then the second…: no lesson of the unit is left out. */
function acrossLessons<T>(perLesson: T[][], random: () => number): T[] {
  const lists = shuffle(
    perLesson.map((items) => shuffle(items, random)),
    random,
  )
  const longest = Math.max(0, ...lists.map((l) => l.length))
  return Array.from({ length: longest }, (_, i) =>
    lists.flatMap((l) => (i < l.length ? [l[i]] : [])),
  ).flat()
}

const present = <T>(items: (T | null)[]): T[] => items.filter((x): x is T => x !== null)

/** The answer and up to three others, shuffled; null with no other. */
function options(answer: string, others: string[], random: () => number): string[] | null {
  const rest = [...new Set(others)].filter((o) => o !== answer).slice(0, OPTION_COUNT - 1)
  return rest.length === 0 ? null : shuffle([answer, ...rest], random)
}

/** Other words to choose from, those of the same part of speech first. */
function otherWords(word: WordItem, pool: WordItem[], random: () => number): WordItem[] {
  const rest = shuffle(pool, random).filter(
    (o) =>
      o.id !== word.id &&
      o.reading !== word.reading &&
      (o.written ?? o.reading) !== (word.written ?? word.reading) &&
      !word.meaningsVi.some((m) => overlaps(o.meaningsVi[0], m)),
  )
  const same = (o: WordItem) => o.partOfSpeech[0] === word.partOfSpeech[0]
  return [...rest.filter(same), ...rest.filter((o) => !same(o))]
}

function choice(
  show: 'word' | 'character' | 'meaning' | 'audio',
  text: string,
  ask: 'meaning' | 'reading' | 'word',
  answer: string,
  others: string[],
  random: () => number,
): TestQuestion | null {
  const all = options(answer, others, random)
  return all && { kind: 'choice', show, text, ask, options: all, answer }
}

function typeWord(word: WordItem): TestQuestion | null {
  const as = word.language === 'en' ? 'spelling' : word.language === 'zh' ? 'pinyin' : 'kana'
  const answer = as === 'spelling' ? (word.written ?? word.reading) : word.reading
  // A counter (～円) or a pattern with a gap has no single way to be typed.
  if (/[～~…/()]/.test(answer + (word.written ?? ''))) return null
  const length = as === 'pinyin' ? '' : `, ${answer.length} ký tự`
  return {
    kind: 'type',
    meaning: word.meaningsVi.join(', '),
    hint: `Bắt đầu bằng “${answer[0]}”${length}`,
    answer,
    as,
  }
}

/** Half of the words are typed; the others ask for the meaning, the reading or the word. */
function wordQuestion(
  word: WordItem,
  at: number,
  pool: WordItem[],
  random: () => number,
): TestQuestion | null {
  const typed = at % 2 === 0 ? typeWord(word) : null
  if (typed) return typed
  const others = otherWords(word, pool, random)
  const text = word.written ?? word.reading
  const meaning = word.meaningsVi[0]
  if (at % 4 !== 3) {
    return choice(
      'word',
      text,
      'meaning',
      meaning,
      others.map((o) => o.meaningsVi[0]),
      random,
    )
  }
  if (word.language !== 'en' && word.written) {
    return choice(
      'word',
      text,
      'reading',
      word.reading,
      others.map((o) => o.reading),
      random,
    )
  }
  return choice(
    'meaning',
    meaning,
    'word',
    text,
    others.map((o) => o.written ?? o.reading),
    random,
  )
}

function characterQuestion(
  c: HanCharacterItem,
  at: number,
  pool: HanCharacterItem[],
  random: () => number,
): TestQuestion | null {
  const others = shuffle(pool, random).filter((o) => o.id !== c.id)
  const readings = [...c.onReadings, ...c.kunReadings]
  if (at % 2 === 1 && readings.length > 0) {
    return choice(
      'character',
      c.character,
      'reading',
      readings[0],
      others
        .flatMap((o) => [...o.onReadings, ...o.kunReadings].slice(0, 1))
        .filter((r) => !readings.includes(r)),
      random,
    )
  }
  return choice(
    'character',
    c.character,
    'meaning',
    c.meaningsVi[0],
    others.map((o) => o.meaningsVi[0]).filter((m) => !c.meaningsVi.some((own) => overlaps(m, own))),
    random,
  )
}

const plain = (text: string) => wordsOf(text).join(' ')

/** The sentences whose meaning is closest to this one's: wrong options that must be read. */
function closest(sentence: SentenceItem, pool: SentenceItem[], random: () => number) {
  const own = new Set(wordsOf(sentence.translationVi))
  const seen = new Set<string>()
  const near = shuffle(pool, random)
    .filter((o) => {
      const meaning = plain(o.translationVi)
      if (sameQuestion(o, sentence) || overlaps(meaning, plain(sentence.translationVi)))
        return false
      return seen.has(meaning) ? false : (seen.add(meaning), true)
    })
    .map((o) => {
      const words = new Set(wordsOf(o.translationVi))
      const shared = [...words].filter((w) => own.has(w)).length
      return { o, score: shared / (words.size + own.size - shared) }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ o }) => o)
  return shuffle(near, random).slice(0, OPTION_COUNT - 1)
}

function kanaSections(kana: Kana[], random: () => number): TestSection[] {
  // を sounds like お, ぢ like じ: neither can be told apart by ear or from the romaji.
  const sound = (k: Kana) => (k.romaji === 'wo' ? 'o' : k.romaji)
  const clear = kana.filter(
    (k) => kana.filter((o) => o.script === k.script && sound(o) === sound(k)).length === 1,
  )
  // A whole course has both あ and ア: only one of them is asked by ear.
  const heard = clear.filter((k, i) => clear.findIndex((o) => sound(o) === sound(k)) === i)
  const part = (list: Kana[], from: number) => {
    const start = from + KANA_COUNT <= list.length ? from : Math.max(0, list.length - KANA_COUNT)
    return list.slice(start, start + KANA_COUNT)
  }
  const questions = (exercises: Exercise[]) =>
    shuffle(exercises, random).map((exercise): TestQuestion => ({ kind: 'exercise', exercise }))
  return [
    { label: 'Đọc', questions: questions(buildKanaExercises('READING', part(kana, 0))) },
    {
      label: 'Nghe',
      questions: questions(buildKanaExercises('LISTENING', part(heard, KANA_COUNT))),
    },
    {
      label: 'Viết',
      questions: questions(buildKanaExercises('WRITING', part(clear, KANA_COUNT * 2))),
    },
  ]
}

/**
 * The placement test of a unit (D113), new questions each time: words, grammar, listening and
 * reading (kana units: reading, listening, writing), drawn from every lesson of the unit. A
 * sentence is asked once. A part the unit has nothing for is left out; `sound: false` leaves out
 * listening.
 */
export function buildUnitTest(
  test: Pick<UnitTest, 'lessons' | 'grammarQuestions'>,
  { sound = true, random = Math.random }: { sound?: boolean; random?: () => number } = {},
): TestSection[] {
  const { lessons } = test
  const kana = acrossLessons(
    lessons.map((l) => l.kana),
    random,
  )
  const words = lessons.flatMap((l) => l.words)
  const characters = lessons.flatMap((l) => l.characters)
  const sentences = lessons.flatMap(lessonSentences)

  // Words and characters: every lesson at least once.
  const items = acrossLessons<WordItem | HanCharacterItem>(
    lessons.map((l) => [...l.words, ...l.characters]),
    random,
  )
  const wordCount = Math.max(WORD_COUNT, lessons.length)
  const wordQuestions = present(
    items
      .slice(0, wordCount)
      .map((item, i) =>
        'character' in item
          ? characterQuestion(item, i, characters, random)
          : wordQuestion(item, i, words, random),
      ),
  )

  const used = new Set<string>()
  const take = (pool: SentenceItem[], count: number, fits: (s: SentenceItem) => boolean) => {
    const picked: SentenceItem[] = []
    for (const s of pool) {
      if (picked.length >= count) break
      if (used.has(s.text) || !fits(s)) continue
      used.add(s.text)
      picked.push(s)
    }
    return picked
  }

  // Grammar: every point is asked, then sentences are built until the part is long enough.
  const points = lessons.flatMap((l) => l.grammar)
  const clozes = points.flatMap((g): TestQuestion[] => {
    const own = shuffle(
      test.grammarQuestions.filter((q) => q.grammarKey === g.key),
      random,
    )
    // A point is asked even when another one took its sentence.
    const question = own.find((q) => !used.has(q.sentence.text)) ?? own[0]
    if (!question) return []
    used.add(question.sentence.text)
    return [{ kind: 'cloze', question }]
  })
  const builds =
    points.length === 0
      ? []
      : take(
          [
            ...acrossLessons(
              points.map((g) => g.examples),
              random,
            ),
            ...shuffle(sentences, random),
          ],
          Math.max(GRAMMAR_COUNT - clozes.length, 2),
          (s) => sentenceBuild(s) !== null,
        ).map((sentence): TestQuestion => ({
          kind: 'exercise',
          exercise: { kind: 'build', skill: 'WRITING', sentence, ...sentenceBuild(sentence)! },
        }))

  const spread = acrossLessons(lessons.map(lessonSentences), random)

  // Reading: passages with a line missing, kept aside first; then sentences.
  const gaps = present(
    shuffle(
      lessons.flatMap((l) => (l.passage && l.passage.kind !== 'LISTENING' ? [l.passage] : [])),
      random,
    )
      .slice(0, 2)
      .map((passage): TestQuestion | null => {
        const lines = passage.lines.map((l) => l.sentence)
        const [missing] = take(shuffle(lines, random), 1, () => true)
        if (!missing) return null
        const all = options(
          missing.text,
          closest(missing, sentences, random).map((o) => o.text),
          random,
        )
        return (
          all && {
            kind: 'gap',
            passage,
            line: lines.indexOf(missing),
            options: all,
            answer: missing.text,
          }
        )
      }),
  )
  // Listening: a third single words, the rest sentences to write down or to understand.
  const heard = present(
    items
      .slice(wordCount)
      .filter((i): i is WordItem => !('character' in i))
      .slice(0, sentences.length === 0 ? LISTENING_COUNT : 2)
      .map((w) =>
        choice(
          'audio',
          spokenText(w, w.language),
          'meaning',
          w.meaningsVi[0],
          otherWords(w, words, random).map((o) => o.meaningsVi[0]),
          random,
        ),
      ),
  )
  const understood = (count: number) =>
    present(
      take(spread, count, () => true).map((sentence): TestQuestion | null => {
        const answer = sentence.translationVi
        const others = closest(sentence, sentences, random).map((o) => o.translationVi)
        const all = options(answer, others, random)
        return (
          all && {
            kind: 'exercise',
            exercise: { kind: 'listenChoice', skill: 'LISTENING', sentence, options: all, answer },
          }
        )
      }),
    )
  // Words of a kana unit are there to be read, not learned: they are only written down by ear.
  const isKana = kana.length > 0
  const dictations = sound
    ? take(spread, isKana ? KANA_WORD_COUNT : 2, canDictate).map((sentence): TestQuestion => ({
        kind: 'exercise',
        exercise: { kind: 'dictation', skill: 'LISTENING', sentence },
      }))
    : []
  const listening =
    sound && !isKana
      ? [...heard, ...understood(LISTENING_COUNT - heard.length - dictations.length), ...dictations]
      : dictations

  const reading = present(
    take(spread, READING_COUNT - gaps.length, () => true).map((sentence): TestQuestion | null => {
      const answer = sentence.translationVi
      const others = closest(sentence, sentences, random).map((o) => o.translationVi)
      const all = options(answer, others, random)
      return all && { kind: 'read', sentence, options: all, answer }
    }),
  )

  return [
    ...kanaSections(kana, random).filter((s) => sound || s.label !== 'Nghe'),
    { label: characters.length > 0 ? 'Từ vựng và chữ Hán' : 'Từ vựng', questions: wordQuestions },
    { label: 'Ngữ pháp', questions: [...clozes, ...builds] },
    { label: isKana ? 'Nghe từ' : 'Nghe', questions: listening },
    { label: 'Đọc', questions: isKana ? [] : [...reading, ...gaps] },
  ].filter((s) => s.questions.length > 0)
}

/** How many questions a whole-course placement test has, over its abilities. */
const COURSE_QUESTIONS = 20

/**
 * The placement test of a whole course (D114): the same questions by ability, evenly many of each —
 * words, characters inside words, grammar, listening and reading. Kana keeps its own three parts.
 */
export function buildCourseTest(
  test: Pick<UnitTest, 'lessons' | 'grammarQuestions'>,
  { sound = true, random = Math.random }: { sound?: boolean; random?: () => number } = {},
): TestSection[] {
  const sections = buildUnitTest(test, { sound, random }).flatMap((s): TestSection[] => {
    if (s.label !== 'Từ vựng và chữ Hán') return [s]
    const isCharacter = (q: TestQuestion) =>
      q.kind === 'choice' && (q.show === 'character' || q.ask === 'reading')
    return [
      { label: 'Từ vựng', questions: s.questions.filter((q) => !isCharacter(q)) },
      { label: 'Chữ Hán', questions: s.questions.filter(isCharacter) },
    ]
  })
  if (test.lessons.some((l) => l.kana.length > 0)) {
    return sections.map((s) => ({ ...s, questions: s.questions.slice(0, KANA_COUNT) }))
  }
  const each = Math.ceil(COURSE_QUESTIONS / sections.length)
  return sections.map((s) => ({
    ...s,
    questions:
      // The passages come last in reading; keep them.
      s.label === 'Đọc' ? s.questions.slice(-each) : shuffle(s.questions, random).slice(0, each),
  }))
}

/**
 * A course is skipped on its questions as a whole, and only when no ability was under half: knowing
 * the words alone is not knowing the course.
 */
export function courseTestScore(
  parts: { correct: number; total: number }[],
  passScore: number,
): number {
  const correct = parts.reduce((sum, p) => sum + p.correct, 0)
  const total = parts.reduce((sum, p) => sum + p.total, 0)
  const score = scorePercent(correct, total)
  return parts.some((p) => p.correct * 2 < p.total) ? Math.min(score, passScore - 1) : score
}

/**
 * Parts of five questions or more count the same, so one strong part cannot hide a weak one; a
 * smaller part counts less.
 */
export function unitTestScore(parts: { correct: number; total: number }[]): number {
  const weight = (p: { total: number }) => Math.min(p.total, READING_COUNT)
  const total = parts.reduce((sum, p) => sum + weight(p), 0)
  const sum = parts.reduce((all, p) => all + weight(p) * scorePercent(p.correct, p.total), 0)
  return total === 0 ? 0 : Math.floor(sum / total)
}
