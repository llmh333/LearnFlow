import { wordOverlapScore, wordsOf } from './englishText'
import { pronunciationScore } from './japaneseText'
import type { SentenceItem } from '@/types/domain'

/** The words that turn a sentence into its opposite, per language. */
const NEGATION: Record<string, RegExp> = {
  en: /\b(?:not|no|never)\b/g,
  zh: /[不没]/g,
  ja: /ない|なかった|ません/g,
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
  text: string,
  sentence: Pick<SentenceItem, 'text' | 'reading'>,
  language: { code: string; separatesWords: boolean },
): SpeechScore {
  const score = language.separatesWords
    ? wordOverlapScore(text, sentence.text)
    : pronunciationScore(text, sentence.text, sentence.reading)
  const negations = (s: string) => {
    const words = language.separatesWords ? wordsOf(s).join(' ') : s
    return words.match(NEGATION[language.code] ?? /$^/g)?.length ?? 0
  }
  const reversed = negations(text) !== negations(sentence.text)
  return { text, score: reversed ? Math.min(score, REVERSED_MAX) : score, reversed }
}
