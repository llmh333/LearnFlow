import { isSpacedText, spacedPieces, wordsOf } from './englishText'
import { sentencePieces } from './furigana'
import { normalizeJapanese } from './japaneseText'
import { OPTION_COUNT, shuffle } from './kanaQuiz'
import { introItems } from './lessonItems'
import { ENGLISH_NUMBERS } from './numbers'
import { chinesePieces, toneVariants } from './pinyin'
import type {
  Kana,
  LessonDetail,
  Mistake,
  Passage,
  SentenceItem,
  Skill,
  WordItem,
} from '@/types/domain'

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
  /** Read the passage; not scored, the questions after it are. `review`: it holds nothing new. */
  | { kind: 'passage'; skill: 'READING' | 'LISTENING'; passage: Passage; review: boolean }
  /** A question about the passage just read (D115), or being heard: its text is hidden (D122). */
  | {
      kind: 'passageChoice'
      skill: 'READING' | 'LISTENING'
      passage: Passage
      instruction: string
      options: string[]
      answer: string
    }
  /** Hear a word, pick its tones (Chinese) or its spelling among look-alikes (D114). */
  | { kind: 'wordListen'; skill: 'LISTENING'; word: WordItem; options: string[]; answer: string }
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
  /** Hear a kana, pick it among others (D56). */
  | { kind: 'kanaListen'; skill: 'LISTENING'; kana: Kana; options: string[]; answer: string }
  /** See a kana, pick its romaji (D56). */
  | { kind: 'kanaRead'; skill: 'READING'; kana: Kana; options: string[]; answer: string }
  /** See the romaji, type the kana (D56). */
  | { kind: 'kanaWrite'; skill: 'WRITING'; kana: Kana }

export interface SkillPart {
  skill: Skill
  exercises: Exercise[]
}

/** How each skill is named in the app. */
export const SKILL_LABELS: Record<Skill, string> = {
  LISTENING: 'Nghe',
  READING: 'Đọc',
  SPEAKING: 'Nói',
  WRITING: 'Viết',
}

/** A picture for each skill on the practice page. */
export const SKILL_EMOJI: Record<Skill, string> = {
  SPEAKING: '🗣️',
  LISTENING: '🎧',
  READING: '📖',
  WRITING: '✍️',
}

/** Order of the parts after the quiz: input before output. */
export const PART_ORDER: Skill[] = ['LISTENING', 'READING', 'SPEAKING', 'WRITING']

/** Longest reading, in kana, worth typing from dictation. */
export const MAX_DICTATION_LENGTH = 16
/** Longest Chinese sentence, in syllables (one per character), worth typing from dictation. */
export const MAX_DICTATION_SYLLABLES = 8
/** Longest spaced sentence, in words, worth typing from dictation (D74). */
export const MAX_DICTATION_WORDS = 8

const PER_PART = 2
const SHADOWING_COUNT = 3
const WORDS_ONLY_LISTENING = 6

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
export function lessonSentences(
  lesson: Pick<LessonDetail, 'passage' | 'sentences' | 'grammar'>,
): SentenceItem[] {
  const all = [
    ...(lesson.passage?.lines.map((l) => l.sentence) ?? []),
    ...lesson.sentences,
    ...lesson.grammar.flatMap((g) => g.examples),
  ]
  const seen = new Set<number>()
  return all.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)))
}

const bare = (text: string) =>
  text
    .toLowerCase()
    .replace(/(^|\s)(ạ|nhé|vậy|thế)(?=[\s\p{P}]|$)/gu, ' ')
    .replace(/[\s\p{P}]+/gu, ' ')
    .trim()

/**
 * Whether two sentences cannot be told apart in a "which meaning?" question: the same translation
 * but for politeness (ạ), the same text, or the same sound (他 / 她).
 */
export function sameQuestion(a: SentenceItem, b: SentenceItem): boolean {
  return (
    bare(a.translationVi) === bare(b.translationVi) ||
    bare(a.text) === bare(b.text) ||
    (a.reading !== null && b.reading !== null && bare(a.reading) === bare(b.reading))
  )
}

/** The right translation and up to three others from the pool, shuffled; null with no other. */
function meaningOptions(
  sentence: SentenceItem,
  pool: SentenceItem[],
  random: () => number,
): string[] | null {
  const others = [
    // One per meaning, so two ways to say the same thing are not both offered.
    ...new Map(
      pool.filter((s) => !sameQuestion(s, sentence)).map((s) => [bare(s.translationVi), s]),
    ).values(),
  ]
  if (others.length === 0) return null
  return shuffle(
    [
      sentence.translationVi,
      ...shuffle(others, random)
        .slice(0, OPTION_COUNT - 1)
        .map((s) => s.translationVi),
    ],
    random,
  )
}

/** A single word to read or hear in a pronunciation lesson (D114): it has no end mark. */
export const isWord = (s: SentenceItem) => !/[。.!?！？][”」"]?$/u.test(s.text)

const asWord = (s: SentenceItem): WordItem => {
  const language = s.key.split('.')[0]
  return {
    id: s.id,
    key: s.key,
    language,
    written: language === 'ja' ? null : s.text,
    reading: s.reading ?? s.text,
    meaningsVi: [s.translationVi],
    partOfSpeech: [],
    level: null,
    note: null,
  }
}

/** Whether a sentence is short enough to type from hearing it. */
export function canDictate(s: SentenceItem): boolean {
  if (isSpacedText(s.text)) return wordsOf(s.text).length <= MAX_DICTATION_WORDS
  if (isChinese(s)) return (s.text.match(/\p{sc=Han}/gu) ?? []).length <= MAX_DICTATION_SYLLABLES
  const reading = normalizeJapanese(s.reading ?? s.text)
  return (
    reading.length > 0 &&
    reading.length <= MAX_DICTATION_LENGTH &&
    !/[^\p{sc=Hiragana}\p{sc=Katakana}ー]/u.test(reading)
  )
}

/** Only a Chinese sentence has a latin reading (its Pinyin). */
function isChinese(s: SentenceItem): boolean {
  return /\p{sc=Latin}/u.test(s.reading ?? '')
}

function buildable(s: SentenceItem): string[] | null {
  const pieces = isSpacedText(s.text)
    ? spacedPieces(s.text)
    : isChinese(s)
      ? chinesePieces(s.text)
      : sentencePieces(s.text)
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

/** The main idea of a passage, then a detail (D115); the first option of each is right. */
function passageQuestions(passage: Passage, random: () => number): Exercise[] {
  return [
    { instruction: 'Đoạn này nói về điều gì?', options: passage.gist },
    { instruction: passage.question ?? '', options: passage.answers },
  ]
    .filter((q) => q.options.length > 1)
    .map(({ instruction, options }) => ({
      kind: 'passageChoice',
      skill: passage.kind === 'LISTENING' ? 'LISTENING' : 'READING',
      passage,
      instruction,
      options: shuffle(options, random),
      answer: options[0],
    }))
}

/** Kana as heard by an untrained ear: no small っ, no long vowel, no difference of ゃ and や. */
const blurred = (kana: string) =>
  kana
    .replace(/[っッー]/gu, '')
    .replace(/[ゃゅょャュョ]/gu, (c) => String.fromCodePoint(c.codePointAt(0)! + 1))
    .replace(/([あかさたなはまやらわがざだばぱ])あ/gu, '$1')
    .replace(/([いきしちにひみりぎじびぴえけせてねへめれげぜでべぺ])い/gu, '$1')
    .replace(/([うくすつぬふむゆるぐずぶぷおこそとのほもよろごぞどぼぽょ])う/gu, '$1')
    .replace(/([えけせてねへめれげぜでべぺ])え/gu, '$1')
    .replace(/(.)\1/gu, '$1')

/** A Pinyin syllable without what a Vietnamese ear mixes up: zh/z, ch/c, sh/s, j/q/x, ü/u, tones. */
const blurredPinyin = (syllable: string) =>
  syllable
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/^([zcs])h/, '$1')
    .replace(/^[jqx]/, 'j')

/** A number in -teen or -ty; city and party only end like one. */
const isTeenOrTy = (word: string) => /(?:teen|ty)$/.test(word) && ENGLISH_NUMBERS.has(word)

/** thirteen ↔ thirty; none for twenty. */
function numberTwin(word: string): string[] {
  if (word === 'twenty') return []
  if (word === 'forty') return ['fourteen']
  if (word === 'fourteen') return ['forty']
  return [word.endsWith('teen') ? word.replace(/teen$/, 'ty') : word.replace(/ty$/, 'teen')]
}

/**
 * A one-syllable Chinese word → its look-alikes in the lesson, then its tones; a kana word, or an English number in -teen or -ty → the
 * most similar words of the lesson.
 */
export function wordListen(
  word: WordItem,
  words: WordItem[],
  random: () => number,
): (Exercise & { kind: 'wordListen' }) | null {
  let answer = word.reading
  let others: string[]
  if (word.language === 'zh') {
    const tones = toneVariants(answer)
    if (tones.length === 0) return null
    const close = words
      .map((w) => w.reading)
      .filter((r) => toneVariants(r).length > 0 && blurredPinyin(r) === blurredPinyin(answer))
    others = [...new Set([...shuffle(close, random), ...tones])].filter((r) => r !== answer)
  } else if (word.language === 'en') {
    // thirteen / thirty: only the stress and the ending tell them apart.
    answer = word.written ?? ''
    if (!isTeenOrTy(answer)) return null
    const numbers = words.map((w) => w.written ?? '').filter(isTeenOrTy)
    others = [...new Set([...numberTwin(answer), ...shuffle(numbers, random)])].filter(
      (w) => w !== answer,
    )
  } else {
    if (word.language !== 'ja') return null
    const close = words
      .map((w) => w.reading)
      .filter((k) => k !== answer && blurred(k) === blurred(answer))
    // A word written in kanji is only asked against its look-alike: おばさん, おばあさん (D122).
    if (word.written && close.length === 0) return null
    const kana = words.filter((w) => !w.written && w.reading !== answer).map((w) => w.reading)
    others = [...new Set([...close, ...shuffle(kana, random)])]
  }
  if (others.length === 0) return null
  return {
    kind: 'wordListen',
    skill: 'LISTENING',
    word,
    options: shuffle([answer, ...others.slice(0, OPTION_COUNT - 1)], random),
    answer,
  }
}

/**
 * The skill parts of a lesson (D48), in {@link PART_ORDER}; a skill with nothing to practise is
 * left out, and a lesson of kana alone has none.
 */
export function buildSkillParts(lesson: LessonDetail): SkillPart[] {
  const pool = lessonSentences(lesson)
  const spoken = pool.filter((s) => !isWord(s))
  const rnd = (skill: Skill) => seededRandom(`${lesson.key}:${skill}`)
  const heard = lesson.passage?.kind === 'LISTENING' ? lesson.passage : null

  const listening = (() => {
    const random = rnd('LISTENING')
    const order = shuffle(pool, random)
    const dictation = order.filter(canDictate).slice(0, PER_PART)
    const rest = order.filter((s) => !dictation.includes(s) && !isWord(s))
    const allWords = [...lesson.words, ...pool.filter(isWord).map(asWord)]
    // Pairs that differ by one beat (きて, きって) come first: they are what the ear must learn.
    const alike = (e: Exercise & { kind: 'wordListen' }) =>
      e.options.some((o) => o !== e.answer && blurred(o) === blurred(e.answer))
    const words = present(
      shuffle(allWords, random).map((w) => wordListen(w, allWords, random)),
    ).sort((a, b) => Number(alike(b)) - Number(alike(a)))
    return [
      // Heard before anything of it is shown, then read (D122).
      ...(heard
        ? [
            ...passageQuestions(heard, random),
            { kind: 'passage', skill: 'LISTENING', passage: heard, review: true } as const,
          ]
        : []),
      // A lesson of single words practises little else by ear.
      ...words.slice(0, spoken.length <= 1 ? WORDS_ONLY_LISTENING : PER_PART),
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
    return passage && !heard
      ? present<Exercise>([
          {
            kind: 'passage',
            skill: 'READING',
            passage,
            review: !lesson.kana.length && !lesson.words.length && !lesson.characters.length,
          },
          ...passageQuestions(passage, random),
          ...questions,
        ])
      : questions
  })()

  // One word alone is recognised unreliably (homophones, other scripts).
  const speaking = shuffle(spoken, rnd('SPEAKING'))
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
  // An assessment by reading (D123) starts with the text: hearing its lines first would explain it.
  const readFirst = lesson.passage?.kind === 'READING' && introItems(lesson).length === 0
  const order = readFirst
    ? (['READING', ...PART_ORDER.filter((skill) => skill !== 'READING')] as const)
    : PART_ORDER
  return order
    .filter((skill) => parts[skill].length > 0)
    .map((skill) => ({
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

/**
 * What an exercise is about, for its attempt and the results list; null for the passage. A word or a
 * question about a passage has no id: attempts are kept for sentences and kana only.
 */
export function exerciseTarget(
  e: Exercise,
): { sentenceId?: number; kanaId?: number; text: string } | null {
  if (e.kind === 'passage') return null
  if (e.kind === 'passageChoice') return { text: e.instruction }
  if ('word' in e) return { text: e.word.written ?? e.word.reading }
  if ('kana' in e) return { kanaId: e.kana.id, text: e.kana.character }
  return { sentenceId: e.sentence.id, text: e.sentence.text }
}

/** Up to {@link OPTION_COUNT} distinct values, the answer among them, shuffled; null with no other. */
function kanaOptions(answer: string, others: string[], random: () => number): string[] | null {
  const rest = [...new Set(others.filter((o) => o !== answer))]
  if (rest.length === 0) return null
  return shuffle([answer, ...shuffle(rest, random).slice(0, OPTION_COUNT - 1)], random)
}

/**
 * Kana practice (D56), one exercise per kana: listening picks the kana heard, reading picks its
 * romaji, writing types it. Speaking has none: recognising single kana is not reliable.
 */
export function buildKanaExercises(skill: Skill, kana: Kana[]): Exercise[] {
  const random = seededRandom(`kana:${skill}:${kana.map((k) => k.id).join(',')}`)
  return present(
    kana.map((k): Exercise | null => {
      switch (skill) {
        case 'LISTENING': {
          const options = kanaOptions(
            k.character,
            kana.map((o) => o.character),
            random,
          )
          return options && { kind: 'kanaListen', skill, kana: k, options, answer: k.character }
        }
        case 'READING': {
          const options = kanaOptions(
            k.romaji,
            kana.map((o) => o.romaji),
            random,
          )
          return options && { kind: 'kanaRead', skill, kana: k, options, answer: k.romaji }
        }
        case 'WRITING':
          return { kind: 'kanaWrite', skill, kana: k }
        case 'SPEAKING':
          return null
      }
    }),
  )
}

/** A score counts as weak below this (D59): the session offers to practise those again. */
export const WEAK_BELOW = 80

/** The shuffled pieces of a sentence to rebuild (a grammar BUILD card, D63); null if too short. */
export function sentenceBuild(
  sentence: SentenceItem,
): { pieces: string[]; answer: string[] } | null {
  const e = build(sentence, seededRandom(`build:${sentence.id}`))
  return e && e.kind === 'build' ? { pieces: e.pieces, answer: e.answer } : null
}

/**
 * The "Fix your mistakes" round (D62): the due exercise mistakes rebuilt per skill, in
 * {@link PART_ORDER}, sentences first then kana. A mistake whose exercise cannot be built (a
 * reading choice needs other sentences for its options) is left for another day.
 */
export function mistakeParts(mistakes: Mistake[]): SkillPart[] {
  return PART_ORDER.map((skill) => {
    const mine = mistakes.filter((m) => m.source === 'EXERCISE' && m.skill === skill)
    const sentences = mine.flatMap((m) => (m.sentence ? [m.sentence] : []))
    const kana = mine.flatMap((m) => (m.kana ? [m.kana] : []))
    return {
      skill,
      exercises: [
        ...(sentences.length > 0 ? buildPracticeExercises(skill, sentences) : []),
        ...(kana.length > 0 ? buildKanaExercises(skill, kana) : []),
      ],
    }
  }).filter((part) => part.exercises.length > 0)
}
