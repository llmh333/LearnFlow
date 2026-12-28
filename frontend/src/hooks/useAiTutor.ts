import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import * as aiApi from '@/api/ai'
import { mistakeKeys } from './useMistakes'

export const aiTutorKeys = {
  usage: ['ai', 'usage'] as const,
  conversations: ['ai', 'conversations'] as const,
  conversation: (id: number) => ['ai', 'conversations', id] as const,
  scenarios: (language: string) => ['ai', 'scenarios', language] as const,
}

export function useAiUsage() {
  return useQuery({ queryKey: aiTutorKeys.usage, queryFn: aiApi.fetchAiUsage })
}

/** For `onSettled`: a call that failed at the provider still counts. */
const refreshUsage = (queryClient: QueryClient) => () =>
  queryClient.invalidateQueries({ queryKey: aiTutorKeys.usage })

export function useExplainGrammar() {
  const queryClient = useQueryClient()
  return useMutation({
    onSettled: refreshUsage(queryClient),
    mutationFn: ({
      languageCode,
      question,
      grammarKey = null,
      mistakeId = null,
    }: {
      languageCode: string
      question: string
      grammarKey?: string | null
      mistakeId?: number | null
    }) => aiApi.explainGrammar(languageCode, question, grammarKey, mistakeId),
  })
}

export function useGenerateExamples() {
  const queryClient = useQueryClient()
  return useMutation({
    onSettled: refreshUsage(queryClient),
    mutationFn: ({ languageCode, word }: { languageCode: string; word: string }) =>
      aiApi.generateExamples(languageCode, word),
  })
}

export function useCorrectSentence() {
  const queryClient = useQueryClient()
  return useMutation({
    onSettled: refreshUsage(queryClient),
    mutationFn: ({ languageCode, text }: { languageCode: string; text: string }) =>
      aiApi.correctSentence(languageCode, text),
  })
}

export function useScenarios(languageCode: string) {
  return useQuery({
    queryKey: aiTutorKeys.scenarios(languageCode),
    queryFn: () => aiApi.fetchScenarios(languageCode),
    enabled: Boolean(languageCode),
  })
}

export function useConversationList() {
  return useQuery({ queryKey: aiTutorKeys.conversations, queryFn: aiApi.listConversations })
}

export function useConversation(id: number | undefined) {
  return useQuery({
    queryKey: aiTutorKeys.conversation(id ?? -1),
    queryFn: () => aiApi.fetchConversation(id as number),
    enabled: id !== undefined,
  })
}

export function useSendConversationMessage() {
  const queryClient = useQueryClient()
  return useMutation({
    onSettled: refreshUsage(queryClient),
    mutationFn: ({
      conversationId,
      languageCode,
      scenario,
      message,
      unitKey = null,
    }: {
      conversationId: number | null
      languageCode: string
      scenario: string | null
      message: string
      unitKey?: string | null
    }) => aiApi.sendConversationMessage(conversationId, languageCode, scenario, message, unitKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: aiTutorKeys.conversations }),
  })
}

export function useDeleteConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => aiApi.deleteConversation(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: aiTutorKeys.conversation(id) })
      return queryClient.invalidateQueries({ queryKey: aiTutorKeys.conversations })
    },
  })
}

export function useEndConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    onSettled: refreshUsage(queryClient),
    mutationFn: aiApi.endConversation,
    // D67: the summary's mistakes went to the mistake book.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: aiTutorKeys.conversations }),
        queryClient.invalidateQueries({ queryKey: mistakeKeys.all }),
      ]),
  })
}
