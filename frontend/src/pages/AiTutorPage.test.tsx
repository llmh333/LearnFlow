import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AiTutorPage } from './AiTutorPage'
import { ApiError } from '@/api/client'
import type { ConversationMessageItem } from '@/api/ai'

vi.mock('@/api/ai', () => ({
  fetchScenarios: vi.fn(() =>
    Promise.resolve([{ code: 'cafe', label: '☕ Ordering Coffee & Breakfast' }]),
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
    }),
  ),
}))

function renderAiTutorPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/ai-tutor']}>
        <AiTutorPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AiTutorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders chat tab and scenario chips by default', async () => {
    renderAiTutorPage()

    expect(screen.getByText('AI Conversation')).toBeInTheDocument()
    expect(await screen.findByText(/☕ Trò chuyện tự do/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Type your message/i)).toBeInTheDocument()
  })

  it('displays 429 quota exceeded notice when AI call rejects with 429', async () => {
    const { sendConversationMessage } = await import('@/api/ai')
    vi.mocked(sendConversationMessage).mockRejectedValueOnce(
      new ApiError(
        429,
        'Daily AI limit of 50 requests reached. It resets at midnight in your time zone.',
      ),
    )

    renderAiTutorPage()

    const input = await screen.findByPlaceholderText(/Type your message/i)
    fireEvent.change(input, { target: { value: 'Hello AI' } })

    const form = input.closest('form')
    expect(form).not.toBeNull()
    fireEvent.submit(form!)

    // Check that the 429 notice appears with timezone and 50 calls limit
    const quotaNotice = await screen.findByTestId('ai-quota-exceeded-notice')
    expect(quotaNotice).toBeInTheDocument()
    expect(screen.getByText(/Đã dùng hết lượt AI hôm nay/i)).toBeInTheDocument()
    expect(screen.getByText(/50 lượt gọi AI/i)).toBeInTheDocument()
    expect(screen.getByText(/Asia\/Ho_Chi_Minh/i)).toBeInTheDocument()

    // And input form shows quota reached warning
    expect(
      screen.getByText(/Đã hết lượt gọi AI hôm nay \(tối đa 50 lượt\/ngày\)/i),
    ).toBeInTheDocument()
  })

  it('displays 429 notice in grammar tab when explain grammar rejects with 429', async () => {
    const { explainGrammar } = await import('@/api/ai')
    vi.mocked(explainGrammar).mockRejectedValueOnce(
      new ApiError(
        429,
        'Daily AI limit of 50 requests reached. It resets at midnight in your time zone.',
      ),
    )

    renderAiTutorPage()

    // Switch to Grammar tab
    const grammarTab = screen.getByText('Grammar Clinic')
    fireEvent.click(grammarTab)

    expect(await screen.findByText('Grammar Clinic & Guide')).toBeInTheDocument()

    const askInput = screen.getByPlaceholderText(/When should I use/i)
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
      const input = await screen.findByPlaceholderText(/Type your message/i)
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

    it('keeps the learner message when the reply stream is cut off', async () => {
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockImplementationOnce(async (_id, msg, onDelta) => {
        // The server saved the message, sent part of the reply, then the connection dropped.
        serverMessages.push(turn('USER', msg))
        onDelta('Great, ')
        throw new TypeError('network error')
      })

      await send("I'm fine")

      expect(await screen.findByText(/reply was interrupted/i)).toBeInTheDocument()
      expect(screen.getByText("I'm fine")).toBeInTheDocument()
    })

    it('puts the text back in the box when a follow-up is rejected by the daily limit', async () => {
      const api = await startConversation()
      vi.mocked(api.streamConversationMessage).mockRejectedValueOnce(
        new ApiError(429, 'Daily AI limit of 50 requests reached.'),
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
      expect(await within(drawer).findByText(/no previous chats yet/i)).toBeInTheDocument()
    })
  })

  it('chats in an enabled language even when English is still the stored choice', async () => {
    const api = await import('@/api/ai')
    vi.mocked(api.sendConversationMessage).mockResolvedValueOnce({
      conversationId: 7,
      reply: 'こんにちは！',
    })
    renderAiTutorPage()

    const input = await screen.findByPlaceholderText(/Type your message/i)
    await waitFor(() => expect(input).toBeEnabled())
    fireEvent.change(input, { target: { value: 'Excuse me, where is the station?' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => expect(api.sendConversationMessage).toHaveBeenCalled())
    expect(vi.mocked(api.sendConversationMessage).mock.calls[0][1]).toBe('ja')
    expect(api.fetchScenarios).not.toHaveBeenCalledWith('en')
  })
})
