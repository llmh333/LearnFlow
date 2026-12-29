import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiTutorPage } from './AiTutorPage'
import { ApiError } from '@/api/client'
import { StudyLanguageProvider } from '@/hooks/useLanguages'
import type { ConversationMessageItem } from '@/api/ai'

vi.mock('@/api/ai', () => ({
  UNIT_SCENARIO: 'UNIT',
  fetchAiUsage: vi.fn(() => Promise.resolve({ used: 3, limit: 20 })),
  fetchScenarios: vi.fn(() =>
    Promise.resolve([
      { code: 'cafe', label: '☕ Ordering Coffee & Breakfast' },
      { code: 'UNIT', label: '📘 A unit I learned' },
    ]),
  ),
  listConversations: vi.fn(() => Promise.resolve([])),
  fetchConversation: vi.fn(() => Promise.resolve(null)),
  sendConversationMessage: vi.fn(),
  streamConversationMessage: vi.fn(),
  explainGrammar: vi.fn(),
  generateExamples: vi.fn(),
  correctSentence: vi.fn(),
  endConversation: vi.fn(),
  deleteConversation: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/api/curriculum', () => ({
  fetchCourses: vi.fn(() =>
    Promise.resolve([{ id: 1, key: 'ja.course.n5', language: 'ja', title: 'N5', units: [] }]),
  ),
}))

vi.mock('@/api/learning', () => ({
  fetchCourseProgress: vi.fn(() =>
    Promise.resolve({
      key: 'ja.course.n5',
      title: 'N5',
      description: null,
      nextLessonKey: 'ja.n5.u02.l1',
      units: [
        {
          key: 'ja.n5.u01',
          title: 'Greetings',
          description: null,
          canDo: [],
          canTestOut: false,
          lessons: [{ key: 'l1', title: 'L1', itemCount: 1, state: 'COMPLETED', score: 90 }],
        },
        {
          key: 'ja.n5.u02',
          title: 'Family',
          description: null,
          canDo: [],
          canTestOut: true,
          lessons: [{ key: 'l2', title: 'L2', itemCount: 1, state: 'AVAILABLE', score: null }],
        },
      ],
    }),
  ),
}))

vi.mock('@/api/languages', () => ({
  fetchLanguages: vi.fn(() =>
    Promise.resolve([{ id: 1, code: 'ja', name: 'Japanese', nativeName: '日本語' }]),
  ),
}))

vi.mock('@/api/account', () => ({
  fetchProfile: vi.fn(() =>
    Promise.resolve({
      timezone: 'Asia/Ho_Chi_Minh',
      goal: 'JLPT',
      dailyMinutes: 10,
      dailyNewItems: 10,
      studyLanguage: 'ja',
      reminderEnabled: false,
      reminderHour: 20,
    }),
  ),
}))

function renderAiTutorPage(entry = '/ai-tutor') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <StudyLanguageProvider>
          <AiTutorPage />
        </StudyLanguageProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AiTutorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders chat tab and scenario chips by default', async () => {
    renderAiTutorPage()

    expect(screen.getByText('Trò chuyện')).toBeInTheDocument()
    expect(await screen.findByText(/☕ Trò chuyện tự do/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/^Nhập câu tiếng/i)).toBeInTheDocument()
  })

  async function checkSentence(text: string) {
    renderAiTutorPage()
    fireEvent.click(await screen.findByText('Sửa câu'))
    const input = await screen.findByPlaceholderText(/^Nhập câu của bạn/)
    fireEvent.change(input, { target: { value: text } })
    fireEvent.submit(input.closest('form')!)
    return input
  }

  it('strikes the checked sentence and explains a real mistake', async () => {
    const { correctSentence } = await import('@/api/ai')
    vi.mocked(correctSentence).mockResolvedValueOnce({
      corrected: 'I spend 8 hours working.',
      explanation: 'Thiếu -s ở "hours".',
      suggestedCategory: 'Grammar',
      suggestedTopic: 'Số nhiều',
    })
    const input = await checkSentence('I spend 8 hour working.')

    expect(await screen.findByText('Câu đã sửa')).toBeInTheDocument()
    expect(screen.getByText('Vì sao sửa')).toBeInTheDocument()
    expect(screen.getByText('Ngữ pháp')).toBeInTheDocument()

    // Typing the next sentence must not change the result on screen.
    fireEvent.change(input, { target: { value: 'Next' } })
    expect(screen.getByText('I spend 8 hour working.', { selector: 'p' })).toHaveClass(
      'line-through',
    )
  })

  it('does not strike a correct sentence', async () => {
    const { correctSentence } = await import('@/api/ai')
    vi.mocked(correctSentence).mockResolvedValueOnce({
      corrected: 'I spend 8 hours working.',
      explanation: 'Câu này đúng rồi.',
      suggestedCategory: null,
      suggestedTopic: null,
    })
    await checkSentence('I spend 8 hours working.')

    expect(await screen.findByText('Câu của bạn đúng rồi')).toBeInTheDocument()
    expect(screen.queryByText('Câu đã sửa')).not.toBeInTheDocument()
    expect(document.querySelector('.line-through')).toBeNull()
  })

  it('does not send a text over the limit, and does not cut it either', async () => {
    const { correctSentence } = await import('@/api/ai')
    const input = await checkSentence('a'.repeat(501))

    expect(input).toHaveValue('a'.repeat(501))
    expect(screen.getByText('501 / 500')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Kiểm tra câu/ })).toBeDisabled()
    expect(correctSentence).not.toHaveBeenCalled()
  })

  it('shows the used / allowed AI requests and refreshes them after a call', async () => {
    const { explainGrammar, fetchAiUsage } = await import('@/api/ai')
    vi.mocked(explainGrammar).mockResolvedValueOnce({ explanation: 'は marks the topic.' })
    renderAiTutorPage()
    expect(await screen.findByText('3 / 20')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Hỏi ngữ pháp'))
    const input = await screen.findByPlaceholderText(/^Ví dụ: Khi nào dùng/i)
    vi.mocked(fetchAiUsage).mockResolvedValueOnce({ used: 4, limit: 20 })
    fireEvent.change(input, { target: { value: 'Explain wa vs ga' } })
    fireEvent.submit(input.closest('form')!)

    expect(await screen.findByText('4 / 20')).toBeInTheDocument()
    expect(screen.getByText('Còn 16 lượt')).toBeInTheDocument()
  })

  describe('unit conversation (D67)', () => {
    it('starts a conversation about the unit passed from the practice page', async () => {
      const { sendConversationMessage } = await import('@/api/ai')
      vi.mocked(sendConversationMessage).mockResolvedValueOnce({
        conversationId: 7,
        reply: 'こんにちは',
      })
      renderAiTutorPage('/ai-tutor?scenario=UNIT&unit=ja.n5.u01')

      expect(await screen.findByLabelText('Chương muốn nói')).toBeInTheDocument()
      const input = screen.getByPlaceholderText(/^Nhập câu tiếng/i)
      fireEvent.change(input, { target: { value: 'はじめまして' } })
      fireEvent.submit(input.closest('form')!)

      await waitFor(() =>
        expect(sendConversationMessage).toHaveBeenCalledWith(
          null,
          'ja',
          'UNIT',
          'はじめまして',
          'ja.n5.u01',
        ),
      )
    })

    it('says how many mistakes went to the mistake book after the review', async () => {
      const { sendConversationMessage, endConversation } = await import('@/api/ai')
      vi.mocked(sendConversationMessage).mockResolvedValueOnce({ conversationId: 7, reply: 'はい' })
      vi.mocked(endConversation).mockResolvedValueOnce({
        conversationId: 7,
        overview: 'Good job',
        mistakes: [
          {
            category: 'Ngữ pháp',
            topic: 'も',
            original: 'わたしは',
            corrected: 'わたしも',
            explanation: null,
            grammarKey: 'ja.grammar.n-mo',
          },
        ],
        suggestedVocabulary: [],
        betterExpressions: [],
        grammarProblems: [],
        endedAt: '2026-12-18T00:00:00Z',
      })
      renderAiTutorPage('/ai-tutor?scenario=UNIT&unit=ja.n5.u01')

      const input = await screen.findByPlaceholderText(/^Nhập câu tiếng/i)
      fireEvent.change(input, { target: { value: 'はじめまして' } })
      fireEvent.submit(input.closest('form')!)
      fireEvent.click(await screen.findByText('✨ Kết thúc và xem nhận xét'))
      fireEvent.click(await screen.findByText('Kết thúc & Nhận đánh giá'))

      expect(await screen.findByText(/Đã lưu 1 lỗi/)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'sổ lỗi' })).toHaveAttribute('href', '/mistakes')
    })

    it('asks for a unit before sending, and offers only finished units', async () => {
      const { sendConversationMessage } = await import('@/api/ai')
      renderAiTutorPage()

      fireEvent.click(await screen.findByText('📘 A unit I learned'))
      const select = await screen.findByLabelText('Chương muốn nói')
      fireEvent.mouseDown(select)
      expect(await screen.findByText('N5 · Greetings')).toBeInTheDocument()
      expect(screen.queryByText('N5 · Family')).not.toBeInTheDocument()

      const input = screen.getByPlaceholderText(/^Nhập câu tiếng/i)
      fireEvent.change(input, { target: { value: 'hi' } })
      fireEvent.submit(input.closest('form')!)

      expect(await screen.findByText('Bạn chọn chương muốn nói trước nhé.')).toBeInTheDocument()
      expect(sendConversationMessage).not.toHaveBeenCalled()
    })
  })

  it('displays 429 quota exceeded notice when AI call rejects with 429', async () => {
    const { sendConversationMessage } = await import('@/api/ai')
    vi.mocked(sendConversationMessage).mockRejectedValueOnce(
      new ApiError(
        429,
        'Daily AI limit of 20 requests reached. It resets at midnight in your time zone.',
      ),
    )

    renderAiTutorPage()

    const input = await screen.findByPlaceholderText(/^Nhập câu tiếng/i)
    fireEvent.change(input, { target: { value: 'Hello AI' } })

    const form = input.closest('form')
    expect(form).not.toBeNull()
    fireEvent.submit(form!)

    // Check that the 429 notice appears with timezone and the limit the server reports
    const quotaNotice = await screen.findByTestId('ai-quota-exceeded-notice')
    expect(quotaNotice).toBeInTheDocument()
    expect(screen.getByText(/Đã dùng hết lượt AI hôm nay/i)).toBeInTheDocument()
    expect(await screen.findByText('20 lượt gọi AI')).toBeInTheDocument()
    expect(screen.getByText(/Asia\/Ho_Chi_Minh/i)).toBeInTheDocument()

    // And input form shows quota reached warning
    expect(screen.getByText(/Đã hết lượt gọi AI hôm nay/i)).toBeInTheDocument()
  })

  it('displays 429 notice in grammar tab when explain grammar rejects with 429', async () => {
    const { explainGrammar } = await import('@/api/ai')
    vi.mocked(explainGrammar).mockRejectedValueOnce(
      new ApiError(
        429,
        'Daily AI limit of 20 requests reached. It resets at midnight in your time zone.',
      ),
    )

    renderAiTutorPage()

    // Switch to the grammar tab
    const grammarTab = screen.getByText('Hỏi ngữ pháp')
    fireEvent.click(grammarTab)

    expect(await screen.findByText('Hỏi ngữ pháp')).toBeInTheDocument()

    const askInput = await screen.findByPlaceholderText(/^Ví dụ: Khi nào dùng/i)
    fireEvent.change(askInput, { target: { value: 'Explain wa vs ga' } })

    const form = askInput.closest('form')
    expect(form).not.toBeNull()
    fireEvent.submit(form!)

    const quotaNotice = await screen.findByTestId('ai-quota-exceeded-notice')
    expect(quotaNotice).toBeInTheDocument()
    expect(screen.getByText(/Đã dùng hết lượt AI hôm nay/i)).toBeInTheDocument()
  })

  describe('chat conversation', () => {
    let serverMessages: ConversationMessageItem[]

    function turn(role: 'USER' | 'ASSISTANT', content: string): ConversationMessageItem {
      return { role, content, createdAt: '2026-12-11T00:00:00Z' }
    }

    async function startConversation() {
      const api = await import('@/api/ai')
      serverMessages = [turn('USER', 'Hi'), turn('ASSISTANT', 'Hello! How are you?')]
      vi.mocked(api.sendConversationMessage).mockResolvedValueOnce({
        conversationId: 7,
        reply: 'Hello! How are you?',
      })
      vi.mocked(api.fetchConversation).mockImplementation(() =>
        Promise.resolve({
          conversationId: 7,
          language: null,
          scenario: null,
          startedAt: '2026-12-11T00:00:00Z',
          endedAt: null,
          summary: null,
          messages: [...serverMessages],
        }),
      )
      renderAiTutorPage()
      await send('Hi')
      expect(await screen.findByText('Hello! How are you?')).toBeInTheDocument()
      return api
    }

    async function send(text: string) {
      const input = await screen.findByPlaceholderText(/^Nhập câu tiếng/i)
      await waitFor(() => expect(input).toBeEnabled())
      fireEvent.change(input, { target: { value: text } })
      fireEvent.submit(input.closest('form')!)
    }

    it('keeps the learner message next to the streamed reply', async () => {
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockImplementationOnce(async (_id, msg, onDelta) => {
        onDelta('Great, ')
        onDelta('me too!')
        serverMessages.push(turn('USER', msg), turn('ASSISTANT', 'Great, me too!'))
      })

      await send("I'm fine")

      expect(await screen.findByText('Great, me too!')).toBeInTheDocument()
      expect(screen.getByText("I'm fine")).toBeInTheDocument()
      expect(screen.getByText('Hi')).toBeInTheDocument()
    })

    it('shows the saved reply when only the connection was cut off', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockImplementationOnce(async (_id, msg) => {
        serverMessages.push(turn('USER', msg))
        setTimeout(() => serverMessages.push(turn('ASSISTANT', 'Great, me too!')), 4000)
        throw new TypeError('network error')
      })

      await send("I'm fine")
      await act(() => vi.advanceTimersByTimeAsync(10_000))

      expect(await screen.findByText('Great, me too!')).toBeInTheDocument()
      expect(
        screen.queryByText(
          /Câu trả lời của AI bị ngắt giữa chừng\. Tin nhắn của bạn đã được lưu, gửi lại để tiếp tục\./i,
        ),
      ).not.toBeInTheDocument()
    })

    it('keeps the learner message when the reply stream is cut off', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockImplementationOnce(async (_id, msg, onDelta) => {
        // The server saved the message, sent part of the reply, then the connection dropped.
        serverMessages.push(turn('USER', msg))
        onDelta('Great, ')
        throw new TypeError('network error')
      })

      await send("I'm fine")
      await act(() => vi.advanceTimersByTimeAsync(10_000))

      expect(
        await screen.findByText(
          /Câu trả lời của AI bị ngắt giữa chừng\. Tin nhắn của bạn đã được lưu, gửi lại để tiếp tục\./i,
        ),
      ).toBeInTheDocument()
      expect(screen.getByText("I'm fine")).toBeInTheDocument()
    })

    it('keeps the learner message when the AI fails to answer', async () => {
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockImplementationOnce(async (_id, msg) => {
        serverMessages.push(turn('USER', msg))
        throw new ApiError(502, 'AI service is temporarily unavailable. Please try again.')
      })

      await send("I'm fine")

      expect(
        await screen.findByText(
          /Câu trả lời của AI bị ngắt giữa chừng\. Tin nhắn của bạn đã được lưu, gửi lại để tiếp tục\./i,
        ),
      ).toBeInTheDocument()
      expect(screen.getByText("I'm fine")).toBeInTheDocument()
    })

    it('puts the text back in the box when a follow-up is rejected by the daily limit', async () => {
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockRejectedValueOnce(
        new ApiError(429, 'Daily AI limit of 20 requests reached.'),
      )

      await send('One more question')

      expect(await screen.findByTestId('ai-quota-exceeded-notice')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/Đã hết lượt AI/i)).toHaveValue('One more question')
    })
  })

  describe('conversation history', () => {
    const SAVED = {
      conversationId: 42,
      language: null,
      scenario: 'Du lịch',
      startedAt: '2026-12-13T10:20:00Z',
      endedAt: null,
      summary: null,
    }

    async function openHistory() {
      renderAiTutorPage()
      fireEvent.click(await screen.findByRole('button', { name: /lịch sử hội thoại/i }))
      return screen.findByRole('dialog')
    }

    it('offers a single new-chat button', async () => {
      const drawer = await openHistory()

      expect(
        within(drawer).getAllByRole('button', { name: /new chat|hội thoại mới/i }),
      ).toHaveLength(1)
    })

    it('deletes a conversation after confirmation', async () => {
      const api = await import('@/api/ai')
      vi.mocked(api.listConversations).mockResolvedValueOnce([SAVED]).mockResolvedValue([])
      const drawer = await openHistory()

      fireEvent.click(await within(drawer).findByRole('button', { name: /xoá đoạn chat du lịch/i }))
      expect(api.deleteConversation).not.toHaveBeenCalled()
      fireEvent.click(await screen.findByRole('button', { name: /^xoá$/i }))

      await waitFor(() => expect(api.deleteConversation).toHaveBeenCalledWith(42))
      expect(await within(drawer).findByText(/Chưa có cuộc trò chuyện nào\./i)).toBeInTheDocument()
    })
  })

  it('chats in an enabled language even when English is still the stored choice', async () => {
    const api = await import('@/api/ai')
    vi.mocked(api.sendConversationMessage).mockResolvedValueOnce({
      conversationId: 7,
      reply: 'こんにちは！',
    })
    renderAiTutorPage()

    const input = await screen.findByPlaceholderText(/^Nhập câu tiếng/i)
    await waitFor(() => expect(input).toBeEnabled())
    fireEvent.change(input, { target: { value: 'Excuse me, where is the station?' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => expect(api.sendConversationMessage).toHaveBeenCalled())
    expect(vi.mocked(api.sendConversationMessage).mock.calls[0][1]).toBe('ja')
    expect(api.fetchScenarios).not.toHaveBeenCalledWith('en')
  })
})
