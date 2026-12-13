import { finishRomaji, normalizeKana } from './romajiToKana'

/**
 * Text comparison for listening and speaking (D50): katakana as hiragana, ー as its vowel,
 * punctuation and spaces dropped.
 */
export function normalizeJapanese(text: string): string {
  return normalizeKana(text.replace(/[\s\p{P}　-〄〈-〿！-／]/gu, ''))
}

/**
 * Like {@link normalizeJapanese}, and the particles は へ を written as they sound (わ え お) on both
 * sides, so a learner who types what they hear is not marked wrong.
 */
export function canonicalSound(text: string): string {
  return normalizeJapanese(text).replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お')
}

/** Edit distance between two strings, by code point. */
export function levenshtein(a: string, b: string): number {
  const x = Array.from(a)
  const y = Array.from(b)
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j)
  for (let i = 1; i <= x.length; i++) {
    const row = [i]
    for (let j = 1; j <= y.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
    }
    prev = row
  }
  return prev[y.length]
}

/** 0–100: how close `heard` is to `expected`, both normalized. */
export function similarity(heard: string, expected: string): number {
  const a = normalizeJapanese(heard)
  const b = normalizeJapanese(expected)
  if (b.length === 0) return 0
  return Math.max(0, Math.round(100 * (1 - levenshtein(a, b) / Array.from(b).length)))
}

/**
 * Pronunciation score (D50): recognition often returns kanji, so the transcript is compared with
 * both the text and the reading and the better match counts.
 */
export function pronunciationScore(
  heard: string,
  text: string,
  reading: string | null | undefined,
): number {
  return Math.max(similarity(heard, text), reading ? similarity(heard, reading) : 0)
}

export type ScoreBand = 'good' | 'close' | 'retry'

/** ≥ 80 good, 50–79 close, below 50 try again (D50). */
export function scoreBand(score: number): ScoreBand {
  if (score >= 80) return 'good'
  if (score >= 50) return 'close'
  return 'retry'
}

/** A typed answer (romaji or kana) matches when it sounds the same as `reading`. */
export function soundsTheSame(typed: string, reading: string): boolean {
  const heard = canonicalSound(finishRomaji(typed.trim()))
  return heard.length > 0 && heard === canonicalSound(reading)
}
