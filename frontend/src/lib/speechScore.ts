import { wordOverlapScore, wordsOf } from './englishText'
import { pronunciationScore } from './japaneseText'
import type { SentenceItem } from '@/types/domain'

/** The words that turn a sentence into its opposite, per language. */
const NEGATION: Record<string, RegExp> = {
  en: /\b(?:not|no|never)\b/g,
  zh: /[不没]/g,
  ja: /ない|なかった|ません/g,
}

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const HAN = '零一二三四五六七八九'

/**
 * Recognisers write "21" for "twenty-one" and "7時" for 七時; the sentences spell numbers out.
 * shortcut: 0–99 only, extend when a lesson has larger numbers to say.
 */
function spellNumbers(text: string, code: string): string {
  return text.replace(/(?<![\d:.,])\d{1,2}(?![\d:.,]\d|\d)/g, (digits) => {
    const n = Number(digits)
    const [tens, ones] = [Math.floor(n / 10), n % 10]
    if (code === 'en') return n < 20 ? ONES[n] : TENS[tens] + (ones ? `-${ONES[ones]}` : '')
    // Before a measure word 2 is said 两: 两点, 两个人.
    if (n === 2 && code === 'zh') return '两'
    if (n < 10) return HAN[n]
    return (tens > 1 ? HAN[tens] : '') + '十' + (ones ? HAN[ones] : '')
  })
}

/** A score that is never better than "try again": the meaning came out reversed. */
const REVERSED_MAX = 40

export interface SpeechScore {
  text: string
  /** 0–100: how well the transcript matches the sentence. */
  score: number
  /** A negation was added or lost, so the sentence says the opposite. */
  reversed: boolean
}

/**
 * Compares a transcript with the sentence (D50, D74): words heard in order for a language with
 * spaces, else how close the text is. One added or lost "not" is one small edit but the opposite
 * meaning, so it is never a good score (D114). This is about the words, not the accent or tones.
 */
export function speechScore(
  transcript: string,
  sentence: Pick<SentenceItem, 'text' | 'reading'>,
  language: { code: string; separatesWords: boolean },
): SpeechScore {
  const text = spellNumbers(transcript, language.code)
  const score = language.separatesWords
    ? wordOverlapScore(text, sentence.text)
    : pronunciationScore(text, sentence.text, sentence.reading)
  const negations = (s: string) => {
    const words = language.separatesWords ? wordsOf(s).join(' ') : s
    return words.match(NEGATION[language.code] ?? /$^/g)?.length ?? 0
  }
  const reversed = negations(text) !== negations(sentence.text)
  return { text: transcript, score: reversed ? Math.min(score, REVERSED_MAX) : score, reversed }
}
