import { useQuery } from '@tanstack/react-query'
import {
  fetchLevelCounts,
  fetchLookup,
  fetchWordDetail,
  fetchWords,
  type SearchWordsParams,
} from '@/api/dictionary'

export const dictionaryKeys = {
  all: ['dictionary'] as const,
  words: (params: SearchWordsParams) => [...dictionaryKeys.all, 'words', params] as const,
  word: (id: number) => [...dictionaryKeys.all, 'word', id] as const,
  levels: (lang: string) => [...dictionaryKeys.all, 'levels', lang] as const,
  lookup: (lang: string, text: string, offset: number) =>
    [...dictionaryKeys.all, 'lookup', lang, text, offset] as const,
}

/** The word under a tapped character (D46); idle while `offset` is null. */
export function useLookup(lang: string, text: string, offset: number | null) {
  return useQuery({
    queryKey: dictionaryKeys.lookup(lang, text, offset ?? -1),
    queryFn: () => fetchLookup(lang, text, offset!),
    enabled: offset !== null && text.length > 0 && lang.length > 0,
    staleTime: 10 * 60 * 1000,
  })
}

export function useWords(params: SearchWordsParams) {
  return useQuery({
    queryKey: dictionaryKeys.words(params),
    queryFn: () => fetchWords(params),
    enabled: Boolean(params.lang),
    staleTime: 5 * 60 * 1000,
  })
}

export function useWordDetail(id: number | null | undefined) {
  return useQuery({
    queryKey: dictionaryKeys.word(id ?? 0),
    queryFn: () => fetchWordDetail(id!),
    enabled: typeof id === 'number' && id > 0,
    staleTime: 10 * 60 * 1000,
  })
}

export function useLevelCounts(lang: string) {
  return useQuery({
    queryKey: dictionaryKeys.levels(lang),
    queryFn: () => fetchLevelCounts(lang),
    enabled: Boolean(lang),
    staleTime: 15 * 60 * 1000,
  })
}
