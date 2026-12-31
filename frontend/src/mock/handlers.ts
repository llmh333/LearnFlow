import { MOCK_COURSES } from './data/curriculum'
import { MOCK_LANGUAGES } from './data/languages'
import {
  mockCompleteLesson,
  mockCourseTest,
  mockCourseProgress,
  mockDueCards,
  mockKanaChart,
  mockAddWord,
  mockLesson,
  mockProgress,
  mockReview,
  mockTestOut,
  mockTestOutCourse,
  mockToday,
  mockUnitTask,
  mockUnitTest,
  mockLookup,
  mockDialogues,
  mockFinishPractice,
  mockGrammarBook,
  mockGrammarPoint,
  mockMistakeBook,
  mockDueMistakes,
  mockPracticeOverview,
  mockPracticeSession,
} from './data/learning'
import { MOCK_WORDS, MOCK_LEVEL_COUNTS, toWordSummary } from './data/dictionary'
import {
  MOCK_CONVERSATION_SUMMARY,
  MOCK_SENTENCE_CORRECTION,
  MOCK_GRAMMAR_EXPLANATIONS,
  MOCK_SCENARIOS,
  MOCK_SCENARIOS_BY_LANG,
} from './data/ai'
import {
  appendMockMessage,
  createMockConversation,
  deleteMockConversation,
  endMockConversation,
  getMockConversation,
  getMockConversations,
  getMockProfile,
  getMockUser,
  setMockMode,
  updateMockProfile,
} from './state'
import { MOCK_AUTH_RESPONSE } from './data/auth'
import { ApiError } from '@/api/client'
import type { ConversationSummaryResult } from '@/api/ai'
import type {
  AuthResponse,
  PracticeSource,
  ProfileUpdate,
  ReviewAnswer,
  Skill,
  SkillAttempt,
} from '@/types/domain'

const MOCK_AI_LIMIT = 20
let mockAiCalls = 0

function countMockAiCall(): void {
  if (mockAiCalls >= MOCK_AI_LIMIT) {
    throw new ApiError(429, `Daily AI limit of ${MOCK_AI_LIMIT} requests reached.`)
  }
  mockAiCalls++
}

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function generateMockAssistantReply(userPrompt: string): string {
  const p = userPrompt.toLowerCase()
  if (
    p.includes('你好') ||
    p.includes('请问') ||
    p.includes('谢谢') ||
    p.includes('北京') ||
    p.includes('点心')
  ) {
    return '你好！很高兴和你一起练习中文。你的句子表达得很清晰、很地道。请问接下来你想聊聊什么呢？'
  }
  if (
    p.includes('こんにちは') ||
    p.includes('ラーメン') ||
    p.includes('駅') ||
    p.includes('ありがとう') ||
    p.includes('すみません')
  ) {
    return 'こんにちは！メッセージありがとうございます。とても自然な日本語ですね！続けて練習しましょう。'
  }
  if (
    p.includes('hello') ||
    p.includes('hi') ||
    p.includes('coffee') ||
    p.includes('station') ||
    p.includes('thank')
  ) {
    return 'Hello! That sounds great. Your phrasing is natural and easy to understand! What would you like to explore next?'
  }
  return `Thank you for your message: "${userPrompt}"! That is clear and well-formed. Let's keep practicing together!`
}

export async function handleMockRequest<T>(path: string, init?: RequestInit): Promise<T> {
  await delay(160)
  const method = (init?.method ?? 'GET').toUpperCase()
  let body: Record<string, unknown> = {}

  if (init?.body && typeof init.body === 'string') {
    try {
      body = JSON.parse(init.body) as Record<string, unknown>
    } catch {
      // not json
    }
  }

  // 0. Health
  if (path === '/health') {
    return {
      status: 'UP',
      time: new Date().toISOString(),
    } as T
  }

  // 1. Auth endpoints
  if (path === '/auth/login' && method === 'POST') {
    const email = (body.email as string) || 'learner@learnflow.app'
    const authRes: AuthResponse = {
      token: 'mock-jwt-token-' + Date.now(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      user: {
        id: 1,
        email,
        displayName: email.split('@')[0] || 'Learner',
        emailVerified: false,
      },
    }
    return authRes as T
  }

  if (path === '/auth/register' && method === 'POST') {
    const email = (body.email as string) || 'newuser@learnflow.app'
    const displayName = (body.displayName as string) || 'Learner'
    const authRes: AuthResponse = {
      token: 'mock-jwt-token-' + Date.now(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      user: {
        id: 1,
        email,
        displayName,
        emailVerified: false,
      },
    }
    const prof = getMockProfile()
    prof.onboardedAt = null
    prof.goal = null
    return authRes as T
  }

  // The real refresh token is an HttpOnly cookie; in mock mode being in mock mode is the session.
  if (path === '/auth/refresh' && method === 'POST') {
    return MOCK_AUTH_RESPONSE as T
  }

  if (path === '/auth/logout' && method === 'POST') {
    setMockMode(false)
    return undefined as T
  }

  if (path === '/auth/change-password' && method === 'POST') {
    const cur = (body.currentPassword as string) || ''
    const newP = (body.newPassword as string) || ''
    const conf = (body.confirmNewPassword as string) || ''
    if (!cur.trim()) {
      throw new ApiError(400, 'Current password is required', {
        currentPassword: 'Current password is required',
      })
    }
    if (newP !== conf) {
      throw new ApiError(400, 'Passwords do not match', {
        confirmNewPassword: 'Passwords do not match',
      })
    }
    if (newP.length < 8 || !/[a-zA-Z]/.test(newP) || !/\d/.test(newP)) {
      throw new ApiError(
        400,
        'Password must be 8+ characters and contain both letters and digits',
        {
          newPassword: 'Password must be 8+ characters and contain both letters and digits',
        },
      )
    }
    if (newP === cur) {
      throw new ApiError(400, 'New password must differ from current password', {
        newPassword: 'New password must differ from current password',
      })
    }
    return {
      token: 'mock-jwt-token-after-password-change',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      user: getMockUser(),
    } as T
  }

  // Any password deletes the "account": leaving mock mode is all there is to erase.
  if (path === '/auth/delete-account' && method === 'POST') {
    setMockMode(false)
    return undefined as T
  }

  // No server, so no push: the app then offers no reminders.
  if (path === '/push' && method === 'GET') {
    return { publicKey: null } as T
  }

  if (path === '/feedback' && method === 'POST') {
    return undefined as T
  }

  // Password reset: any email gets a "code", any 6 digits pass (real codes live in the backend log).
  if (path.startsWith('/auth/password-reset/') && method === 'POST') {
    return undefined as T
  }

  // Email verification: any 6 digits pass.
  if (path === '/auth/email-verification/request' && method === 'POST') {
    return undefined as T
  }
  if (path === '/auth/email-verification/confirm' && method === 'POST') {
    return { ...getMockUser(), emailVerified: true } as T
  }

  if (path === '/auth/me' && method === 'GET') {
    return getMockUser() as T
  }

  // 2. Profile endpoints
  if (path === '/account/profile') {
    if (method === 'PATCH') {
      const updated = updateMockProfile(body as ProfileUpdate)
      return updated as T
    }
    return getMockProfile() as T
  }

  // 3. Languages
  if (path === '/languages') {
    return MOCK_LANGUAGES as T
  }

  // 4. Curriculum courses
  if (path === '/curriculum/courses') {
    return MOCK_COURSES as T
  }

  if (path === '/billing/plan') {
    return { limited: false, proUntil: null } as T
  }

  // 5. AI endpoints
  if (path === '/ai/usage') {
    return { used: mockAiCalls, limit: MOCK_AI_LIMIT } as T
  }
  if (path.startsWith('/ai/') && method === 'POST') {
    countMockAiCall()
  }

  if (path === '/ai/grammar/explain' && method === 'POST') {
    return { explanation: MOCK_GRAMMAR_EXPLANATIONS.default } as T
  }

  if (path === '/ai/examples/generate' && method === 'POST') {
    const word = (body.word as string) || 'learn'
    const lang = (body.languageCode as string) || 'en'
    if (lang === 'zh') {
      return {
        examples: [
          `我每天都在努力学习新的汉字。 (I study new Chinese characters hard every day.)`,
          `学好一门外语需要持之以恒的练习。 (Mastering a foreign language requires consistent practice.)`,
          `你能给我举一个关于"${word}"的具体例句吗？ (Can you give me a specific example sentence for "${word}"?)`,
        ],
      } as T
    }
    if (lang === 'ja') {
      return {
        examples: [
          `毎日日本語の新しい単語を勉強しています。 (I study new Japanese words every day.)`,
          `「${word}」を使った自然な会話フレーズです。 (This is a natural conversational phrase using "${word}".)`,
          `この文法パターンは日常会話でよく使われます。 (This grammar pattern is frequently used in everyday conversation.)`,
        ],
      } as T
    }
    return {
      examples: [
        `Practice makes progress when learning "${word}".`,
        `She decided to incorporate "${word}" into her daily vocabulary.`,
        `Could you show me how native speakers use "${word}" in casual conversation?`,
      ],
    } as T
  }

  if (path === '/ai/sentence/correct' && method === 'POST') {
    if (body.text !== MOCK_SENTENCE_CORRECTION.corrected) return MOCK_SENTENCE_CORRECTION as T
    return {
      corrected: body.text,
      explanation: 'Câu này đúng rồi. Bạn dùng thì quá khứ "went" rất chuẩn.',
      suggestedCategory: null,
      suggestedTopic: null,
    } as T
  }

  if (path.startsWith('/ai/scenarios')) {
    const url = new URL('http://localhost' + path)
    const lang = url.searchParams.get('language') || 'en'
    return (MOCK_SCENARIOS_BY_LANG[lang] ?? MOCK_SCENARIOS) as T
  }

  if (path === '/ai/conversations' && method === 'GET') {
    return getMockConversations() as T
  }

  const convoDetailMatch = path.match(/^\/ai\/conversations\/(\d+)$/)
  if (convoDetailMatch && method === 'DELETE') {
    deleteMockConversation(parseInt(convoDetailMatch[1], 10))
    return undefined as T
  }
  if (convoDetailMatch && method === 'GET') {
    const id = parseInt(convoDetailMatch[1], 10)
    const convo = getMockConversation(id)
    if (!convo) {
      throw new Error(`Mock conversation with id ${id} not found`)
    }
    return convo as T
  }

  if (path === '/ai/conversation/message' && method === 'POST') {
    const lang = (body.languageCode as string) || 'ja'
    const scenario = (body.scenario as string) || null
    const userMsg = (body.message as string) || ''
    const reply = generateMockAssistantReply(userMsg)
    const newConvo = createMockConversation(lang, scenario, userMsg, reply)
    return {
      conversationId: newConvo.conversationId,
      reply,
    } as T
  }

  const convoMsgMatch = path.match(/^\/ai\/conversation\/(\d+)\/message$/)
  if (convoMsgMatch && method === 'POST') {
    const id = parseInt(convoMsgMatch[1], 10)
    const userMsg = (body.message as string) || ''
    const reply = generateMockAssistantReply(userMsg)
    appendMockMessage(id, userMsg, reply)
    return {
      conversationId: id,
      reply,
    } as T
  }

  const convoEndMatch = path.match(/^\/ai\/conversation\/(\d+)\/end$/)
  if (convoEndMatch && method === 'POST') {
    const id = parseInt(convoEndMatch[1], 10)
    const summary: ConversationSummaryResult = {
      ...MOCK_CONVERSATION_SUMMARY,
      conversationId: id,
      endedAt: new Date().toISOString(),
    }
    endMockConversation(id, summary)
    return summary as T
  }

  // 6. Dictionary endpoints
  if (path.startsWith('/dictionary/levels') && method === 'GET') {
    const url = new URL(path, 'http://localhost')
    const lang = url.searchParams.get('lang')
    if (!lang || lang !== 'ja') {
      throw new ApiError(400, 'Language parameter is required and must be supported', {
        lang: 'Language parameter is required and must be supported',
      })
    }
    return MOCK_LEVEL_COUNTS as T
  }

  const wordDetailMatch = path.match(/^\/dictionary\/words\/(\d+)$/)
  if (wordDetailMatch && method === 'GET') {
    const id = parseInt(wordDetailMatch[1], 10)
    const word = MOCK_WORDS.find((w) => w.id === id)
    if (!word) {
      throw new ApiError(404, `Word with id ${id} not found`)
    }
    return word as T
  }

  if (path.startsWith('/dictionary/words') && method === 'GET') {
    const url = new URL(path, 'http://localhost')
    const lang = url.searchParams.get('lang')
    if (!lang || lang !== 'ja') {
      throw new ApiError(400, 'Language parameter is required and must be supported', {
        lang: 'Language parameter is required and must be supported',
      })
    }
    const q = url.searchParams.get('q')?.toLowerCase() || ''
    const level = url.searchParams.get('level')?.toUpperCase() || ''
    const page = parseInt(url.searchParams.get('page') || '0', 10)
    const size = parseInt(url.searchParams.get('size') || '20', 10)

    let filtered = MOCK_WORDS
    if (level) {
      const validLevels = ['N5', 'N4', 'N3', 'N2', 'N1']
      if (!validLevels.includes(level)) {
        throw new ApiError(400, `Invalid level for language ${lang}: ${level}`, {
          level: `Invalid level for language ${lang}: ${level}`,
        })
      }
      filtered = filtered.filter((w) => w.level === level)
    }
    if (q) {
      filtered = filtered.filter(
        (w) =>
          w.reading.toLowerCase().includes(q) ||
          (w.written && w.written.toLowerCase().includes(q)) ||
          w.meaningsVi.some((m) => m.toLowerCase().includes(q)) ||
          w.meaningsEn.some((m) => m.toLowerCase().includes(q)),
      )
    }

    const totalElements = filtered.length
    const totalPages = Math.ceil(totalElements / size) || 1
    const start = page * size
    const pagedContent = filtered.slice(start, start + size).map(toWordSummary)

    return {
      content: pagedContent,
      page,
      size,
      totalElements,
      totalPages,
    } as T
  }

  // 7. Learning (Kana course) and reviews
  {
    const url = new URL(path, 'http://localhost')
    const p = url.pathname
    const parts = p.split('/').map(decodeURIComponent)
    const score = Number(body.score ?? 0)
    const durationSeconds = Number(body.durationSeconds ?? 0)
    if (p === '/learning/today') return mockToday() as T
    if (p === '/learning/progress') return mockProgress() as T
    if (p.startsWith('/learning/courses/') && parts.length === 5 && parts[4] === 'test') {
      return mockCourseTest(parts[3]) as T
    }
    if (p.startsWith('/learning/courses/') && parts.length === 5 && parts[4] === 'test-out') {
      return mockTestOutCourse(parts[3], score, durationSeconds) as T
    }
    if (p.startsWith('/learning/courses/') && parts.length === 4 && method === 'GET') {
      return mockCourseProgress(parts[3]) as T
    }
    if (p.startsWith('/learning/courses/') && parts[4] === 'units' && parts[6] === 'test') {
      return mockUnitTest(parts[3], parts[5]) as T
    }
    if (p.startsWith('/learning/courses/') && parts[4] === 'units' && parts[6] === 'task') {
      return mockUnitTask(parts[3], parts[5]) as T
    }
    if (p.startsWith('/learning/courses/') && parts[4] === 'units' && parts[6] === 'test-out') {
      return mockTestOut(parts[3], parts[5], score) as T
    }
    if (p.startsWith('/learning/lessons/') && parts[4] === 'complete' && method === 'POST') {
      return mockCompleteLesson(parts[3], score, durationSeconds) as T
    }
    if (p.startsWith('/learning/lessons/') && method === 'GET') {
      return mockLesson(parts[3]) as T
    }
    if (p === '/learning/skill-attempts' && method === 'POST') return undefined as T
    if (p === '/exams' && method === 'GET') return [] as T
    if (p === '/practice' && method === 'GET') return mockPracticeOverview() as T
    if (p === '/practice/dialogues' && method === 'GET') return mockDialogues() as T
    if (p === '/practice/sessions' && method === 'POST') {
      mockFinishPractice((body.attempts as SkillAttempt[] | undefined) ?? [], durationSeconds)
      return undefined as T
    }
    if (p.startsWith('/practice/') && method === 'GET') {
      const size = Number(url.searchParams.get('size') ?? 10)
      return mockPracticeSession(parts[2].toUpperCase() as Skill, {
        size: size === 5 || size === 20 ? size : 10,
        source: (url.searchParams.get('source') ?? 'mixed').toUpperCase() as PracticeSource,
        unit: url.searchParams.get('unit') ?? undefined,
      }) as T
    }
    if (p === '/dictionary/lookup' && method === 'GET') {
      return mockLookup(
        url.searchParams.get('text') ?? '',
        Number(url.searchParams.get('offset') ?? 0),
      ) as T
    }
    if (p === '/learning/kana') {
      return mockKanaChart(url.searchParams.get('script')) as T
    }
    if (p === '/learning/grammar') return mockGrammarBook() as T
    if (p.startsWith('/learning/grammar/')) return mockGrammarPoint(parts[3]) as T
    if (p === '/mistakes') return mockMistakeBook(url.searchParams.get('status') ?? 'open') as T
    if (p === '/mistakes/due') {
      return mockDueMistakes(Number(url.searchParams.get('limit') ?? 10)) as T
    }
    if (p === '/reviews/due') {
      return mockDueCards(Number(url.searchParams.get('limit') ?? 20)) as T
    }
    const addWordMatch = p.match(/^\/reviews\/words\/(\d+)$/)
    if (addWordMatch && method === 'POST') {
      return mockAddWord(Number(addWordMatch[1])) as T
    }
    const reviewMatch = p.match(/^\/reviews\/(\d+)$/)
    if (reviewMatch && method === 'POST') {
      return mockReview(Number(reviewMatch[1]), body as unknown as ReviewAnswer) as T
    }
  }

  // Fallback for unknown paths
  console.warn(`[Mock Mode] Unhandled mock path: ${method} ${path}`)
  return {} as T
}

export async function handleMockStream(
  conversationId: number,
  userMessage: string,
  onDelta: (chunk: string) => void,
): Promise<void> {
  countMockAiCall()
  const reply = generateMockAssistantReply(userMessage)
  // Split into chunks to simulate real streaming tokens
  const words = reply.split(/(.{1,4})/gu).filter(Boolean)

  for (const chunk of words) {
    await delay(45)
    onDelta(chunk)
  }

  // Update in-memory mock history
  appendMockMessage(conversationId, userMessage, reply)
}
