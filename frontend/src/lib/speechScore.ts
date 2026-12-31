import { changesBetween } from './align'
import { FILLERS, sameWord, wordOverlapScore, wordsOf } from './englishText'
import { parseFurigana } from './furigana'
import { levenshtein, normalizeJapanese, similarity } from './japaneseText'
import { ENGLISH_NUMBERS, HAN_NUMERALS, KANA_DIGITS, spellHanNumbers } from './numbers'
import type { SentenceItem } from '@/types/domain'

/**
 * What makes a transcript say something else than the sentence although most words match: the
 * opposite, another number, or another grammar (particle, tense, ending).
 */
export type SpeechIssue = 'negation' | 'number' | 'grammar'

/** The best score with such an issue: a reversed sentence is a retry, the others are "close". */
const ISSUE_MAX: Record<SpeechIssue, number> = { negation: 40, number: 60, grammar: 75 }

export interface SpeechScore {
  text: string
  /** 0–100: how well the transcript matches the sentence. */
  score: number
  issue: SpeechIssue | null
  /** Where they differ, for the issue found; an empty side is a missing or an added part. */
  changes: { expected: string; heard: string }[]
}

/** The words that turn a sentence into its opposite, per language. */
const EN_NEGATION = /^(?:not|no|never|nobody|nothing|none|nowhere|neither|nor|without)$/
const HAN_NEGATION: Record<string, RegExp> = {
  zh: /[不没别]/gu,
  // Every form of ない, so しなくてもいい is not してもいい; 少ない and the like are on both sides.
  ja: /な(?:い|かった|くて|くちゃ|きゃ|ければ|く(?=な|も|は))|ません|ずに/gu,
}

const EN_FUNCTION = new Set(
  (
    "a an the am is are was were be been being do does did have has had will would shall should can could may might must 's 'd 'm 're 'll 've " +
    'i you he she it we they me him her us them my your his its our their this that these those ' +
    'in on at to from with for of by about before after until since than as and but or so if because'
  ).split(' '),
)
/** Verbs of the A1–A2 courses whose past forms are not made with -ed, each with its -s and -ing. */
const EN_IRREGULAR =
  'do does did done,go goes went gone,come came,eat ate eaten,see saw seen,buy bought,take took taken,get got,make made,give gave given,meet met,say said,sleep slept,write wrote written,drink drank,run ran,swim swam,lose lost,find found,steal stole stolen,hear heard,feel felt,break broke broken,fall fell,leave left,think thought,tell told,pay paid,send sent,spend spent,win won,build built,catch caught,forget forgot,become became,know knew known,speak spoke,drive drove driven,wear wore,teach taught,bring brought,wake woke,begin began,fly flew flown,ride rode'
    .split(',')
    .map((forms) => forms.split(' '))
    .map(([base, ...past]) => [
      base,
      ...past,
      ...['s', 'es', 'ing', `${base.at(-1)}ing`].map((ending) => base + ending),
      base.replace(/e$/, 'ing'),
      base.replace(/y$/, 'ies'),
    ])

const sameVerb = (a: string, b: string) => {
  const stem = (w: string) =>
    w.replace(/ies$|ied$/, 'y').replace(/(?:(?<=s|x|sh|ch|o)es|s|ed|ing)$/, '')
  // stopped, running: the last letter is doubled; living, danced: a silent e is gone.
  const bare = (w: string) =>
    stem(w)
      .replace(/(.)\1$/, '$1')
      .replace(/e$/, '')
  return (
    (a.length > 2 && b.length > 2 && bare(a) === bare(b)) ||
    EN_IRREGULAR.some((forms) => forms.includes(a) && forms.includes(b))
  )
}

/** Grammar of Japanese and Chinese written in one or two characters: particles, endings, aspect. */
const HAN_GRAMMAR: Record<string, RegExp> = {
  ja: /^(?:[はがをにでへとものかねよただるてすうい]|から|まで|より|した|ます|まし|ました|たい|れる?|られる?|せる?|させる?|よう|だった|です|でした|かっ|かった)?$/u,
  zh: /^[的了吗呢吧过着在都也很太再还要能会]*$/u,
}

type Change = { expected: string; heard: string }

function englishIssue(heard: string, expected: string): Pick<SpeechScore, 'issue' | 'changes'> {
  const said = wordsOf(heard).filter((w) => !FILLERS.has(w))
  const target = wordsOf(expected)
  const groups = changesBetween(target, said, sameWord)
  const pick = (issue: SpeechIssue, fits: (e: string[], h: string[]) => boolean) => {
    const found = groups.filter((g) => fits(g.expected, g.heard))
    return found.length === 0
      ? null
      : {
          issue,
          changes: found.map((g) => ({ expected: g.expected.join(' '), heard: g.heard.join(' ') })),
        }
  }
  const negations = (words: string[]) => words.filter((w) => EN_NEGATION.test(w)).length
  // "No, I'm not." without its "no" still says the same; "yes" for it does not.
  const answersNo = /^no\b/.test(target[0] ?? '') && said[0] !== 'no' && said[0] !== 'yes'
  const reversed = negations(target) - (answersNo ? 1 : 0) !== negations(said)
  const count = (words: string[], word: string) => words.filter((w) => w === word).length
  const numbers = (words: string[]) => words.filter((w) => ENGLISH_NUMBERS.has(w))
  return (
    (reversed && pick('negation', (e, h) => negations(e) !== negations(h))) ||
    pick('number', (e, h) => numbers(e).join() !== numbers(h).join()) ||
    pick(
      'grammar',
      (e, h) =>
        [...e, ...h].every((w) => EN_FUNCTION.has(w)) ||
        // A verb in another form, whatever small words changed around it.
        e.some((a) => h.some((b) => sameVerb(a, b) && count(h, a) === 0)),
    ) || { issue: null, changes: [] }
  )
}

function hanIssue(
  heard: string,
  expected: string,
  code: string,
): Pick<SpeechScore, 'issue' | 'changes'> {
  const changes = changesBetween(Array.from(expected), Array.from(heard)).map((g): Change => ({
    expected: g.expected.join(''),
    heard: g.heard.join(''),
  }))
  const pick = (issue: SpeechIssue, fits: (c: Change) => boolean) => {
    const found = changes.filter(fits)
    return found.length === 0 ? null : { issue, changes: found }
  }
  const negations = (s: string) => s.match(HAN_NEGATION[code] ?? /$^/g)?.length ?? 0
  const numeral = (s: string) => HAN_NUMERALS.test(s)
  // 一人 heard as ひとり is another spelling, not another number: only a number lost, added or replaced.
  const number = ({ expected: e, heard: h }: Change) =>
    (numeral(e) || numeral(h)) && [e, h].every((s) => s === '' || numeral(s))
  const grammar = HAN_GRAMMAR[code]
  return (
    (negations(expected) !== negations(heard) && { issue: 'negation' as const, changes }) ||
    pick('number', number) ||
    pick('grammar', (c) => !!grammar && grammar.test(c.expected) && grammar.test(c.heard)) || {
      issue: null,
      changes: [],
    }
  )
}

/**
 * Another number said in kana (よっつ for 三つ, read みっつ): the transcript is closer to the sentence
 * with one digit changed or left out than to the sentence itself. Needs the furigana, which tells
 * where the number is in the reading; しち and なな are the same number.
 */
function numberInKana(heard: string, furigana: string): Change | null {
  const segments = parseFurigana(furigana) ?? []
  const said = normalizeJapanese(heard)
  let same = Infinity
  let other = { distance: Infinity, change: { expected: '', heard: '' } }
  for (const [at, { text, reading }] of segments.entries()) {
    if (!reading) continue
    const digits = Object.keys(KANA_DIGITS).filter((d) => text.includes(d))
    for (const inKana of [true, false]) {
      const distance = (number: string) =>
        levenshtein(
          said,
          normalizeJapanese(
            segments
              .map((s, i) => (i === at ? number : inKana ? (s.reading ?? s.text) : s.text))
              .join(''),
          ),
        )
      if (digits.length > 0) same = Math.min(same, distance(reading))
      for (const digit of digits) {
        for (const read of KANA_DIGITS[digit].filter((r) => reading.includes(r))) {
          for (const [value, readings] of [...Object.entries(KANA_DIGITS), ['', ['']] as const]) {
            for (const swap of readings) {
              const number = reading.replace(read, swap)
              const far = distance(number)
              if (value === digit) same = Math.min(same, far)
              else if (far < other.distance) {
                other = { distance: far, change: { expected: reading, heard: number } }
              }
            }
          }
        }
      }
    }
  }
  return other.distance < same ? other.change : null
}

/** Chinese says 他, 她 and 它 alike, so the transcript cannot tell them apart. */
const foldPronouns = (text: string) => text.replace(/[她它]/gu, '他')
/** 三時半 is written 3時30分 as well. */
const foldHalf = (text: string) => text.replace(/時半/gu, '時三十分')

/**
 * Compares a transcript with the sentence (D50, D74): words heard in order for a language with
 * spaces, else how close the text is. One added "not" or another number is a small edit but another
 * meaning, so it is never a good score and the learner sees what changed (D114, D121). This is about
 * the words, not the accent or tones.
 */
export function speechScore(
  transcript: string,
  sentence: Pick<SentenceItem, 'text' | 'reading'> & Partial<Pick<SentenceItem, 'furigana'>>,
  language: { code: string; separatesWords: boolean },
): SpeechScore {
  const capped = (score: number, found: Pick<SpeechScore, 'issue' | 'changes'>): SpeechScore => ({
    text: transcript,
    score: found.issue ? Math.min(score, ISSUE_MAX[found.issue]) : score,
    ...found,
  })
  if (language.separatesWords) {
    return capped(
      wordOverlapScore(transcript, sentence.text),
      englishIssue(transcript, sentence.text),
    )
  }
  const { code } = language
  const fold = code === 'zh' ? foldPronouns : code === 'ja' ? foldHalf : (s: string) => s
  const heard = (
    code === 'zh' || code === 'ja' ? spellHanNumbers(transcript, code) : [transcript]
  ).map(fold)
  // Recognition often returns kanji, so the transcript is compared with the text and the reading.
  const targets = [fold(sentence.text), ...(sentence.reading ? [sentence.reading] : [])]
  const tries = heard.flatMap((h) =>
    targets.map((target) => ({ h, target, score: similarity(h, target) })),
  )
  const best = tries.reduce((a, b) => (b.score > a.score ? b : a))
  const found = hanIssue(normalizeJapanese(best.h), normalizeJapanese(best.target), code)
  const number =
    code === 'ja' &&
    sentence.furigana &&
    !HAN_NUMERALS.test(best.h) &&
    (found.issue === null || found.issue === 'grammar')
      ? numberInKana(best.h, sentence.furigana)
      : null
  return capped(best.score, number ? { issue: 'number', changes: [number] } : found)
}
