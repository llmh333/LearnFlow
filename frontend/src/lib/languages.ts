/**
 * What the UI needs to know about how a language is written. The backend keeps the full rules
 * (curriculum/engine/LanguageRules); this mirrors the two that change what a page shows.
 */
export interface LanguageTraits {
  /** Words are separated by spaces: shadowing is scored by words, lookups take whole words (D74). */
  separatesWords: boolean
  /** Written with kana and kanji: furigana, kana typing and on/kun readings apply. */
  usesKana: boolean
}

const TRAITS: Record<string, LanguageTraits> = {
  ja: { separatesWords: false, usesKana: true },
  zh: { separatesWords: false, usesKana: false },
}

const SPACED: LanguageTraits = { separatesWords: true, usesKana: false }

/** The `lang` of a reading: Pinyin is Chinese in latin letters, kana is Japanese as it is. */
export function readingLang(code: string | undefined): string | undefined {
  return code === 'zh' ? 'zh-Latn' : code || undefined
}

export function languageTraits(code: string | undefined): LanguageTraits {
  return (code && TRAITS[code]) || SPACED
}
