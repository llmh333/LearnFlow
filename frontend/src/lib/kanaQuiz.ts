import type { Kana } from '@/types/domain'

/** The Kana course key; R2 has a single course in the learning flow. */
export const KANA_COURSE_KEY = 'ja.course.kana'

export interface QuizQuestion {
  kana: Kana
  /** Romaji options, the answer included, shuffled. */
  options: string[]
}

export const OPTION_COUNT = 4

/** Wrong options for a lesson too short to fill them with its own kana. */
const SPARE_ROMAJI = ['a', 'i', 'u', 'ka', 'na', 'ra', 'wa']

/** Fisher–Yates with an injectable random source so tests are deterministic. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/**
 * Builds "see the kana, pick its romaji" questions. Distractors come from `pool` (usually the
 * whole lesson or unit) and never repeat the answer's romaji (じ and ぢ are both "ji").
 */
export function buildRomajiQuiz(
  kana: readonly Kana[],
  pool: readonly Kana[],
  count: number,
  random: () => number = Math.random,
): QuizQuestion[] {
  return shuffle(kana, random)
    .slice(0, count)
    .map((k) => {
      const own = new Set(pool.map((p) => p.romaji))
      const distractors = [
        ...shuffle([...own], random),
        ...shuffle(
          SPARE_ROMAJI.filter((r) => !own.has(r)),
          random,
        ),
      ]
        .filter((r) => r !== k.romaji)
        .slice(0, OPTION_COUNT - 1)
      return { kana: k, options: shuffle([k.romaji, ...distractors], random) }
    })
}

/** Score as a whole percentage, 0 when there were no questions. */
export function scorePercent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100)
}
