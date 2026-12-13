import { useQuery } from '@tanstack/react-query'
import { useUiStore } from '@/stores/uiStore'
import * as languagesApi from '@/api/languages'
import { resolveLanguageCode } from '@/lib/courses'

export const languageKeys = {
  all: ['languages'] as const,
}

export function useLanguages() {
  return useQuery({ queryKey: languageKeys.all, queryFn: languagesApi.fetchLanguages })
}

/**
 * The language the learner is studying, limited to languages the backend has enabled (D3). The
 * stored choice defaults to 'en' even though only some languages have content, so an unsupported
 * choice falls back to the first enabled language. Undefined until the language list has loaded,
 * so callers never send a code the backend would reject.
 */
export function useActiveLanguageCode(): string | undefined {
  const storedCode = useUiStore((state) => state.selectedLanguageCode)
  const { data, isError } = useLanguages()
  if (isError) return storedCode
  if (!data) return undefined
  return resolveLanguageCode(storedCode, data)
}
