import { useQuery } from '@tanstack/react-query'
import { fetchDueMistakes, fetchMistakes, type MistakeStatus } from '@/api/mistakes'

export const mistakeKeys = {
  all: ['mistakes'] as const,
  list: (status: MistakeStatus, page: number) =>
    [...mistakeKeys.all, 'list', status, page] as const,
  due: () => [...mistakeKeys.all, 'due'] as const,
}

export function useMistakes(status: MistakeStatus, page = 0) {
  return useQuery({
    queryKey: mistakeKeys.list(status, page),
    queryFn: () => fetchMistakes(status, page),
  })
}

export function useDueMistakes() {
  return useQuery({ queryKey: mistakeKeys.due(), queryFn: () => fetchDueMistakes(10) })
}
