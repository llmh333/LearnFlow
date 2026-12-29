import { parseFurigana } from './furigana'
import { finishRomaji, normalizeKana } from './romajiToKana'

/**
 * Text comparison for listening and speaking (D50): katakana as hiragana, ー as its vowel,
 * punctuation and spaces dropped.
 */
export function normalizeJapanese(text: string): string {
  return normalizeKana(text.replace(/[\s\p{P}　-〄〈-〿！-／]/gu, ''))
}

/** How a particle sounds when it is not read as it is written. */
const PARTICLE_SOUND: Record<string, string> = { は: 'わ', へ: 'え', を: 'お' }

/**
 * For every は へ を of a sentence's reading, in order, whether it is a particle. A reading over
 * kanji (花[はな]) never is; a kana one is, except where it starts a word: at the start of the
 * sentence (はい), after を お ご (くつをはきます, おはよう, ごはん) and in はがき.
 */
function particleFlags(reading: string, furigana: string | null | undefined): boolean[] {
  const segments = (furigana && parseFurigana(furigana)) || [{ text: reading, reading: null }]
  return segments.flatMap((segment, at) =>
    Array.from((segment.reading ?? segment.text).matchAll(/[はへをハヘヲ]/g), (m) => {
      if (segment.reading !== null || !(m[0] in PARTICLE_SOUND)) return false
      const before = segment.text.slice(0, m.index)
      const wordStart = before === '' ? at === 0 : /[をおご\p{P}\s]$/u.test(before)
      return !wordStart && !/^はがき/.test(segment.text.slice(m.index))
    }),
  )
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

/**
 * A typed answer (romaji or kana) matches when it is the reading; the particles は へ を may also be
 * typed as they sound (わ え お), and only the particles.
 */
export function soundsTheSame(typed: string, reading: string, furigana?: string | null): boolean {
  const heard = normalizeJapanese(finishRomaji(typed.trim()))
  const expected = normalizeJapanese(reading)
  if (heard.length === 0 || heard.length !== expected.length) return false
  const flags = particleFlags(reading, furigana)
  let nth = 0
  return Array.from(expected).every((ch, i) => {
    const particle = ch in PARTICLE_SOUND && flags[nth++]
    return heard[i] === ch || (particle && heard[i] === PARTICLE_SOUND[ch])
  })
}
