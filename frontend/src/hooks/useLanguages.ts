import { useQuery } from '@tanstack/react-query'
import { createContext, createElement, useContext, useEffect, type ReactNode } from 'react'
import * as languagesApi from '@/api/languages'
import { useProfile } from '@/hooks/useAccount'
import { languageTraits, type LanguageTraits } from '@/lib/languages'
import type { Language } from '@/types/domain'

export const languageKeys = {
  all: ['languages'] as const,
}

export function useLanguages() {
  return useQuery({ queryKey: languageKeys.all, queryFn: languagesApi.fetchLanguages })
}

export interface StudyLanguage extends LanguageTraits {
  /** The profile's study language (D70); empty until the profile has loaded. */
  code: string
  language: Language | undefined
  /** Locale for speech (D74); the code itself until the language list has loaded. */
  speechLocale: string
  isLoading: boolean
}

/** A study language from its code and, once loaded, its row from the language list. */
export function studyLanguageOf(
  code: string,
  language?: Language,
  isLoading = false,
): StudyLanguage {
  return {
    code,
    language,
    speechLocale: language?.speechLocale ?? code,
    isLoading,
    ...languageTraits(code || undefined),
  }
}

export const StudyLanguageContext = createContext<StudyLanguage | null>(null)

/**
 * Before the profile has loaded (and in tests without a provider) readings stay visible and text
 * is not split into words: showing an extra line is harmless, hiding one is not.
 */
const NO_LANGUAGE: StudyLanguage = {
  ...studyLanguageOf('', undefined, true),
  separatesWords: false,
  usesKana: true,
}

/**
 * Reads the study language from the server profile once for the signed-in pages (D70, D76), so
 * leaf components (exercises, cards) get it without each holding a query.
 */
export function StudyLanguageProvider({ children }: { children: ReactNode }) {
  const profile = useProfile()
  const languages = useLanguages()
  const code = profile.data?.studyLanguage ?? ''
  const value = studyLanguageOf(
    code,
    languages.data?.find((l) => l.code === code),
    profile.isLoading,
  )
  // On <html>, so that dialogs and popovers drawn outside the app's root get the right font too.
  useEffect(() => {
    if (code) document.documentElement.dataset.studyLanguage = code
    return () => {
      delete document.documentElement.dataset.studyLanguage
    }
  }, [code])
  return createElement(StudyLanguageContext.Provider, { value }, children)
}

/**
 * The language the learner studies. Every learning page is scoped to it on the server, so the UI
 * only reads it to label, speak and write text; it is changed with useChangeStudyLanguage.
 */
export function useStudyLanguage(): StudyLanguage {
  return useContext(StudyLanguageContext) ?? NO_LANGUAGE
}
