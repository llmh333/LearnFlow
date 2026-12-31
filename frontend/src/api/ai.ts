import { API_BASE, apiFetch, ApiError, refreshSession } from './client'
import { isMockAvailable, isMockMode, handleMockStream } from '@/mock'
import { useAuthStore } from '@/stores/authStore'
import type { Language } from '@/types/domain'

/** AI calls used and allowed: per local day (D8), or per 7 days once plans apply (D99). */
export interface AiUsage {
  used: number
  limit: number
  weekly?: boolean
  /** End of the running 7 days; null when daily, or before the first call. */
  resetsAt?: string | null
}

export function fetchAiUsage(): Promise<AiUsage> {
  return apiFetch('/ai/usage')
}

/** `grammarKey` / `mistakeId` (D66): the grammar point or own mistake the question is about. */
export function explainGrammar(
  languageCode: string,
  question: string,
  grammarKey: string | null = null,
  mistakeId: number | null = null,
): Promise<{ explanation: string }> {
  return apiFetch('/ai/grammar/explain', {
    method: 'POST',
    body: JSON.stringify({ languageCode, question, grammarKey, mistakeId }),
  })
}

export function generateExamples(
  languageCode: string,
  word: string,
): Promise<{ examples: string[] }> {
  return apiFetch('/ai/examples/generate', {
    method: 'POST',
    body: JSON.stringify({ languageCode, word }),
  })
}

export interface SentenceCorrectionResult {
  corrected: string
  explanation: string
  suggestedCategory: string | null
  suggestedTopic: string | null
}

export function correctSentence(
  languageCode: string,
  text: string,
): Promise<SentenceCorrectionResult> {
  return apiFetch('/ai/sentence/correct', {
    method: 'POST',
    body: JSON.stringify({ languageCode, text }),
  })
}

export interface Scenario {
  code: string
  label: string
}

/** Scenario code of a conversation about a finished unit (D67); needs a `unitKey`. */
export const UNIT_SCENARIO = 'UNIT'

export function fetchScenarios(languageCode: string): Promise<Scenario[]> {
  return apiFetch(`/ai/scenarios?language=${languageCode}`)
}

export interface ConversationMessageResult {
  conversationId: number
  reply: string
}

export function sendConversationMessage(
  conversationId: number | null,
  languageCode: string,
  scenario: string | null,
  message: string,
  unitKey: string | null = null,
): Promise<ConversationMessageResult> {
  const path = conversationId
    ? `/ai/conversation/${conversationId}/message`
    : '/ai/conversation/message'
  return apiFetch(path, {
    method: 'POST',
    body: JSON.stringify({ languageCode, scenario, unitKey, message }),
  })
}

/**
 * Consumes the SSE stream manually via fetch()+ReadableStream instead of native EventSource,
 * because EventSource can't send an Authorization header and our auth is Bearer-token-based.
 */
export async function streamConversationMessage(
  conversationId: number,
  message: string,
  onDelta: (delta: string) => void,
): Promise<void> {
  if (isMockMode()) {
    return handleMockStream(conversationId, message, onDelta)
  }

  const params = new URLSearchParams({ message })
  const url = `${API_BASE}/ai/conversation/${conversationId}/stream?${params.toString()}`
  const send = () => {
    const token = useAuthStore.getState().token
    return fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  }
  let response: Response
  try {
    response = await send()
    // Access token expired mid-session: refresh once (shared with apiFetch) and retry.
    if (response.status === 401 && (await refreshSession())) {
      response = await send()
    }
  } catch (err) {
    // Dev/demo only: production must surface the failure instead of replying with fake text.
    if (err instanceof TypeError && isMockAvailable()) {
      console.warn(`[LearnFlow AI] Backend stream unreachable. Falling back to Mock Stream.`)
      return handleMockStream(conversationId, message, onDelta)
    }
    throw err
  }

  if (!response.ok || !response.body) {
    // Same ProblemDetail body as apiFetch errors (e.g. 429 daily limit, 404 unknown chat).
    let detail: { detail?: string; title?: string } = {}
    try {
      detail = (await response.json()) as typeof detail
    } catch {
      // Body was not JSON; fall back to the status text.
    }
    throw new ApiError(
      response.status,
      detail.detail ?? detail.title ?? 'AI chưa trả lời được. Bạn thử lại nhé.',
    )
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let eventData: string[] = []

  function flushEvent() {
    if (eventData.length > 0) {
      onDelta(eventData.join('\n'))
      eventData = []
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const rawLine of lines) {
      const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
      if (line.startsWith('data:')) {
        // SSE payload is everything after 'data:'.
        // Note: Spring SseEmitter does NOT put a delimiter space after 'data:'.
        // Any leading space is part of the original token (e.g. " hello").
        // We must NEVER call trimStart() as that deletes all spaces between words.
        eventData.push(line.slice(5))
      } else if (line === '') {
        flushEvent()
      }
    }
  }

  if (buffer.startsWith('data:')) {
    const line = buffer.endsWith('\r') ? buffer.slice(0, -1) : buffer
    eventData.push(line.slice(5))
  }
  flushEvent()
}

export interface ConversationMistake {
  category: string | null
  topic: string | null
  original: string
  corrected: string
  explanation: string | null
  /** Grammar point the AI tied the mistake to (D67), if any. */
  grammarKey: string | null
}

export interface SuggestedVocabulary {
  word: string
  meaningVietnamese: string
}

export interface ConversationSummaryResult {
  conversationId: number
  overview: string
  mistakes: ConversationMistake[]
  suggestedVocabulary: SuggestedVocabulary[]
  betterExpressions: string[]
  grammarProblems: string[]
  endedAt: string
}

export function endConversation(conversationId: number): Promise<ConversationSummaryResult> {
  return apiFetch(`/ai/conversation/${conversationId}/end`, { method: 'POST' })
}

export interface ConversationListItem {
  conversationId: number
  language: Language | null
  scenario: string | null
  startedAt: string
  endedAt: string | null
  summary: string | null
}

export function listConversations(): Promise<ConversationListItem[]> {
  return apiFetch('/ai/conversations')
}

export interface ConversationMessageItem {
  role: 'USER' | 'ASSISTANT'
  content: string
  createdAt: string
}

export interface ConversationDetail extends ConversationListItem {
  messages: ConversationMessageItem[]
}

export function fetchConversation(id: number): Promise<ConversationDetail> {
  return apiFetch(`/ai/conversations/${id}`)
}

/** Deletes one of the learner's conversations together with its messages. */
export function deleteConversation(id: number): Promise<void> {
  return apiFetch(`/ai/conversations/${id}`, { method: 'DELETE' })
}
