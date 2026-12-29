import { useEffect, useRef, useState } from 'react'
import { Button, Card, Drawer, Flex, Form, Input, Select, Spin, Tag } from 'antd'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  HistoryOutlined,
  MedicineBoxOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { ChatWindow } from '@/components/ai-tutor/ChatWindow'
import { ConversationList } from '@/components/ai-tutor/ConversationList'
import { ConversationSummaryCard } from '@/components/ai-tutor/ConversationSummaryCard'
import { ModeTabs, type AiTutorMode } from '@/components/ai-tutor/ModeTabs'
import { Flowy } from '@/assets'
import { useQueryClient } from '@tanstack/react-query'
import {
  aiTutorKeys,
  useConversation,
  useConversationList,
  useCorrectSentence,
  useDeleteConversation,
  useEndConversation,
  useExplainGrammar,
  useGenerateExamples,
  useScenarios,
  useSendConversationMessage,
} from '@/hooks/useAiTutor'
import { useProfile } from '@/hooks/useAccount'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { useFinishedUnits } from '@/hooks/useLearning'
import { ApiError } from '@/api/client'
import { fetchConversation, streamConversationMessage, UNIT_SCENARIO } from '@/api/ai'
import type { ConversationMessageItem, ConversationSummaryResult } from '@/api/ai'
import { AiQuotaNotice } from '@/components/ai-tutor/AiQuotaNotice'
import { AiUsageMeter } from '@/components/ai-tutor/AiUsageMeter'
import { Markdown } from '@/components/ui/Markdown'
import { COURSES_BY_CODE } from '@/lib/courses'
import { cn } from '@/lib/cn'

function AskTab({ languageCode }: { languageCode: string }) {
  const [form] = Form.useForm<{ question: string }>()
  const question: string = Form.useWatch('question', form) ?? ''
  const explainGrammar = useExplainGrammar()
  const { data: profile } = useProfile()

  function handleFinish(values: { question: string }) {
    explainGrammar.mutate({ languageCode, question: values.question.trim() })
  }

  const askPlaceholder =
    languageCode === 'zh'
      ? 'Ví dụ: Phân biệt 的, 得 và 地 thế nào? Cho tôi vài câu dễ hiểu.'
      : languageCode === 'ja'
        ? 'Ví dụ: Khi nào dùng は, khi nào dùng が? Cho tôi vài câu dễ hiểu.'
        : 'Ví dụ: Khi nào dùng since, khi nào dùng for? Cho tôi vài câu dễ hiểu.'

  return (
    <Flex vertical gap={20} className="max-w-4xl animate-fade-in">
      <Card
        className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] shadow-xs"
        styles={{ body: { padding: '1.5rem' } }}
      >
        <Flex align="center" gap={12} className="mb-4">
          <Flex
            align="center"
            justify="center"
            className="h-11 w-11 shrink-0 rounded-2xl bg-[#FFF5CC] border-2 border-b-4 border-amber-300 text-2xl shadow-xs"
          >
            <BookOutlined className="text-amber-800" />
          </Flex>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Hỏi ngữ pháp</h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Hỏi bằng tiếng Việt, nhận lời giải thích ngắn kèm câu ví dụ.
            </p>
          </div>
        </Flex>

        <Form form={form} onFinish={handleFinish} className="flex flex-col gap-7">
          <Form.Item name="question" noStyle>
            <Input.TextArea
              rows={3}
              placeholder={askPlaceholder}
              maxLength={500}
              showCount
              className="!rounded-2xl !border-2 text-sm !bg-slate-50 dark:!bg-[#131F24]"
            />
          </Form.Item>
          <Flex justify="flex-end">
            <Button
              type="primary"
              htmlType="submit"
              disabled={explainGrammar.isPending || !question.trim()}
              loading={explainGrammar.isPending}
              icon={<BookOutlined />}
              className="!rounded-2xl !bg-[#ffc800] hover:!bg-[#ffd226] !border-b-4 !border-[#e5a500] active:!border-b-2 active:!translate-y-[2px] !text-amber-950 !font-extrabold shadow-xs"
            >
              {explainGrammar.isPending ? 'Đang trả lời…' : 'Hỏi'}
            </Button>
          </Flex>
        </Form>
      </Card>

      <AiQuotaNotice error={explainGrammar.error} userTimezone={profile?.timezone} />

      {explainGrammar.data && (
        <Card
          className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] animate-pop-in shadow-xs"
          styles={{ body: { padding: '1.5rem' } }}
        >
          <Flex align="center" gap={8} className="mb-3 text-[#58CC02]">
            <BulbOutlined className="text-xl" />
            <span className="text-sm font-black uppercase tracking-wider">Giải thích</span>
          </Flex>
          <Markdown className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
            {explainGrammar.data.explanation}
          </Markdown>
        </Card>
      )}
    </Flex>
  )
}

function ExamplesTab({ languageCode }: { languageCode: string }) {
  const [form] = Form.useForm<{ word: string }>()
  const word: string = Form.useWatch('word', form) ?? ''
  const generateExamples = useGenerateExamples()
  const { data: profile } = useProfile()

  function handleFinish(values: { word: string }) {
    generateExamples.mutate({ languageCode, word: values.word.trim() })
  }

  const placeholder =
    languageCode === 'zh'
      ? 'Ví dụ: 咖啡, 学习, 朋友…'
      : languageCode === 'ja'
        ? 'Ví dụ: 食べる, 友達, 楽しい…'
        : 'Ví dụ: book, travel, tired…'

  return (
    <Flex vertical gap={20} className="max-w-4xl animate-fade-in">
      <Card
        className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] shadow-xs"
        styles={{ body: { padding: '1.5rem' } }}
      >
        <Flex align="center" gap={12} className="mb-4">
          <Flex
            align="center"
            justify="center"
            className="h-11 w-11 shrink-0 rounded-2xl bg-purple-100 border-2 border-b-4 border-purple-300 text-2xl shadow-xs"
          >
            <ThunderboltOutlined className="text-purple-700" />
          </Flex>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Tạo câu ví dụ</h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nhập một từ hoặc cụm từ để xem nó được dùng trong câu thế nào.
            </p>
          </div>
        </Flex>

        <Form form={form} onFinish={handleFinish} className="flex flex-col sm:flex-row gap-3">
          <Form.Item name="word" noStyle>
            <Input
              size="large"
              placeholder={placeholder}
              maxLength={50}
              showCount
              className="flex-1 !rounded-2xl !border-2 text-sm !bg-slate-50 dark:!bg-[#131F24]"
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={generateExamples.isPending}
            disabled={generateExamples.isPending || !word.trim()}
            icon={<ThunderboltOutlined />}
            className="!rounded-2xl !bg-[#a855f7] hover:!bg-[#9333ea] !border-b-4 !border-[#7e22ce] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black shadow-xs shrink-0"
          >
            {generateExamples.isPending ? 'Đang tạo…' : 'Tạo ví dụ'}
          </Button>
        </Form>
      </Card>

      <AiQuotaNotice error={generateExamples.error} userTimezone={profile?.timezone} />

      {generateExamples.data && (
        <Card
          className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] animate-pop-in shadow-xs"
          styles={{ body: { padding: '1.5rem' } }}
        >
          <Flex align="center" gap={8} className="mb-3 text-purple-600 dark:text-purple-400">
            <ThunderboltOutlined className="text-lg" />
            <span className="text-sm font-black uppercase tracking-wider">
              Câu ví dụ với &quot;{word}&quot;
            </span>
          </Flex>
          <Flex vertical gap={10}>
            {generateExamples.data.examples.map((example, idx) => (
              <div
                key={idx}
                className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 text-sm font-medium text-slate-800 dark:border-[#2B3940] dark:bg-[#131F24] dark:text-slate-200 leading-relaxed"
              >
                <Markdown>{example}</Markdown>
              </div>
            ))}
          </Flex>
        </Card>
      )}
    </Flex>
  )
}

const MAX_CORRECT_CHARS = 500

/** Categories are fixed English keys from the API; anything else is shown as it came. */
const MISTAKE_CATEGORY: Record<string, string> = {
  Vocabulary: 'Từ vựng',
  Grammar: 'Ngữ pháp',
  'Word order': 'Trật tự từ',
  Pronunciation: 'Phát âm',
  Usage: 'Cách dùng',
  Spelling: 'Chính tả',
  Tone: 'Sắc thái',
  Other: 'Khác',
}

function CorrectTab({ languageCode }: { languageCode: string }) {
  const [form] = Form.useForm<{ text: string }>()
  const text: string = Form.useWatch('text', form) ?? ''
  const correctSentence = useCorrectSentence()
  // The API names a category only when the sentence had a mistake.
  const category = correctSentence.data?.suggestedCategory
  const { data: profile } = useProfile()

  function handleFinish(values: { text: string }) {
    correctSentence.mutate({ languageCode, text: values.text.trim() })
  }

  const correctPlaceholder =
    languageCode === 'zh'
      ? 'Nhập câu của bạn, ví dụ: 昨天我和朋友去吃中国菜'
      : languageCode === 'ja'
        ? 'Nhập câu của bạn, ví dụ: 私は寿司を食べます'
        : 'Nhập câu của bạn, ví dụ: Yesterday I go to cinema with my friend'

  return (
    <Flex vertical gap={20} className="max-w-4xl animate-fade-in">
      <Card
        className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] shadow-xs"
        styles={{ body: { padding: '1.5rem' } }}
      >
        <Flex align="center" gap={12} className="mb-4">
          <Flex
            align="center"
            justify="center"
            className="h-11 w-11 shrink-0 rounded-2xl bg-[#DDF4FF] border-2 border-b-4 border-sky-300 text-2xl shadow-xs"
          >
            <MedicineBoxOutlined className="text-[#0284c7]" />
          </Flex>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Sửa câu</h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nhập một câu bạn tự viết. AI cho biết câu đúng hay sai và giải thích.
            </p>
          </div>
        </Flex>

        <Form form={form} onFinish={handleFinish} className="flex flex-col gap-7">
          <Form.Item name="text" noStyle>
            <Input.TextArea
              rows={3}
              placeholder={correctPlaceholder}
              // No maxLength: it would silently cut a pasted text, and the AI would "fix" the cut end.
              count={{ show: true, max: MAX_CORRECT_CHARS }}
              className="!rounded-2xl !border-2 text-sm !bg-slate-50 dark:!bg-[#131F24]"
            />
          </Form.Item>
          <Flex justify="flex-end">
            <Button
              type="primary"
              htmlType="submit"
              loading={correctSentence.isPending}
              disabled={
                correctSentence.isPending || !text.trim() || text.length > MAX_CORRECT_CHARS
              }
              icon={<CheckCircleOutlined />}
              className="!rounded-2xl !bg-[#1cb0f6] hover:!bg-[#34bdff] !border-b-4 !border-[#1899d6] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black shadow-xs"
            >
              {correctSentence.isPending ? 'Đang kiểm tra…' : 'Kiểm tra câu'}
            </Button>
          </Flex>
        </Form>
      </Card>

      <AiQuotaNotice error={correctSentence.error} userTimezone={profile?.timezone} />

      {correctSentence.data && (
        <Card
          className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] animate-pop-in shadow-xs"
          styles={{
            body: { padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' },
          }}
        >
          {category && (
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-[#131F24]">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                Câu của bạn
              </p>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 line-through">
                {correctSentence.variables.text}
              </p>
            </div>
          )}

          <div className="rounded-2xl border-2 border-b-4 border-emerald-300 bg-[#D7FFB8]/50 p-4 dark:border-emerald-700 dark:bg-emerald-950/40">
            <Flex align="center" gap={8} className="text-[#347800] dark:text-[#79e32a] mb-1.5">
              <CheckOutlined />
              <p className="text-xs font-black uppercase tracking-wide">
                {category ? 'Câu đã sửa' : 'Câu của bạn đúng rồi'}
              </p>
            </Flex>
            <Markdown className="text-base font-black text-[#265900] dark:text-emerald-100">
              {correctSentence.data.corrected}
            </Markdown>
          </div>

          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950/40">
            <Flex align="center" gap={8} className="text-amber-800 dark:text-amber-300 mb-1.5">
              <BulbOutlined />
              <p className="text-xs font-black uppercase tracking-wide">
                {category ? 'Vì sao sửa' : 'Nhận xét'}
              </p>
            </Flex>
            <Markdown className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
              {correctSentence.data.explanation}
            </Markdown>
          </div>

          {category && (
            <Flex align="center" gap={8} wrap>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Loại lỗi:
              </span>
              <Tag color="purple" className="!rounded-md !font-bold">
                {MISTAKE_CATEGORY[category] ?? category}
              </Tag>
              <span className="text-xs font-black text-slate-700 dark:text-slate-300">
                {correctSentence.data.suggestedTopic}
              </span>
            </Flex>
          )}
        </Card>
      )}
    </Flex>
  )
}

/** After a dropped stream: checks a few times whether the server saved a reply to `message`. */
async function replyWasSaved(conversationId: number, message: string): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 3000))
    try {
      const [asked, reply] = (await fetchConversation(conversationId)).messages.slice(-2)
      if (asked?.content === message && reply?.role === 'ASSISTANT') return true
    } catch {
      // Still offline; try again.
    }
  }
  return false
}

function ChatTab({
  languageCode,
  initialScenario,
  initialUnit,
}: {
  languageCode: string
  /** Scenario code to preselect, e.g. UNIT from the practice page (D67). */
  initialScenario?: string | null
  initialUnit?: string | null
}) {
  const queryClient = useQueryClient()
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null)
  // Scenario code; '' is free chat. The AI gets the label, or UNIT plus a unit key (D67).
  const [scenarioCode, setScenarioCode] = useState(initialScenario ?? '')
  const [unitKey, setUnitKey] = useState<string | null>(initialUnit ?? null)
  const [messages, setMessages] = useState<ConversationMessageItem[]>([])
  const [streamingReply, setStreamingReply] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  // Mirrors isStreaming for the sync effect, which must not re-run just because a reply finished.
  const streamingRef = useRef(false)
  const [chatError, setChatError] = useState<unknown>(null)
  const [ended, setEnded] = useState(false)
  const [summary, setSummary] = useState<ConversationSummaryResult | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  const { data: profile } = useProfile()
  const { data: scenarios } = useScenarios(languageCode)
  const finished = useFinishedUnits(languageCode)
  const isUnit = scenarioCode === UNIT_SCENARIO
  const scenario = scenarios?.find((s) => s.code === scenarioCode)?.label ?? ''
  const scenarioName = (stored: string | null) =>
    stored === UNIT_SCENARIO
      ? (scenarios?.find((s) => s.code === UNIT_SCENARIO)?.label ?? 'Một chương đã học')
      : stored
  const conversationList = useConversationList()
  const conversationDetail = useConversation(activeConversationId ?? undefined)
  const sendMessage = useSendConversationMessage()
  const endConversation = useEndConversation()
  const deleteConversation = useDeleteConversation()

  const pastCount = conversationList.data?.length ?? 0
  const isSending = sendMessage.isPending || isStreaming

  // The server is the source of truth: whenever the saved conversation (re)loads, show it as is.
  // Skipped mid-reply so a background refetch can't drop the turn that is still streaming.
  useEffect(() => {
    if (conversationDetail.data && !streamingRef.current) {
      setMessages(conversationDetail.data.messages)
      setEnded(Boolean(conversationDetail.data.endedAt))
    }
  }, [conversationDetail.data])

  function resetChat(conversationId: number | null) {
    setActiveConversationId(conversationId)
    setMessages([])
    setStreamingReply('')
    setChatError(null)
    setEnded(false)
    setSummary(null)
    sendMessage.reset()
  }

  function refreshConversation(conversationId: number) {
    void queryClient.invalidateQueries({ queryKey: aiTutorKeys.conversation(conversationId) })
    void queryClient.invalidateQueries({ queryKey: aiTutorKeys.conversations })
    void queryClient.invalidateQueries({ queryKey: aiTutorKeys.usage })
  }

  /** Resolves false when the message was not accepted, so the input can give the text back. */
  async function handleSend(message: string): Promise<boolean> {
    setChatError(null)
    if (activeConversationId === null && isUnit && !unitKey) {
      setChatError(new Error('Bạn chọn chương muốn nói trước nhé.'))
      return false
    }
    setMessages((prev) => [
      ...prev,
      { role: 'USER', content: message, createdAt: new Date().toISOString() },
    ])

    if (activeConversationId === null) {
      try {
        const result = await sendMessage.mutateAsync({
          conversationId: null,
          languageCode,
          scenario: isUnit ? UNIT_SCENARIO : scenario || null,
          unitKey: isUnit ? unitKey : null,
          message,
        })
        setMessages((prev) => [
          ...prev,
          { role: 'ASSISTANT', content: result.reply, createdAt: new Date().toISOString() },
        ])
        setActiveConversationId(result.conversationId)
        return true
      } catch (error) {
        // Nothing was saved (e.g. 429 daily limit): take the optimistic turn back.
        setMessages((prev) => prev.slice(0, -1))
        setChatError(error)
        return false
      }
    }

    const conversationId = activeConversationId
    let reply = ''
    streamingRef.current = true
    setIsStreaming(true)
    setStreamingReply('')
    try {
      await streamConversationMessage(conversationId, message, (delta) => {
        reply += delta
        setStreamingReply(reply)
      })
      setMessages((prev) => [
        ...prev,
        { role: 'ASSISTANT', content: reply, createdAt: new Date().toISOString() },
      ])
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) {
        // Rejected before the server saved anything (429, 404, ...).
        setMessages((prev) => prev.slice(0, -1))
        setChatError(error)
        return false
      }
      // The connection dropped, but the server still finishes and saves the reply. The refresh
      // below then shows it.
      if (!(error instanceof ApiError) && (await replyWasSaved(conversationId, message))) {
        return true
      }
      // No reply is coming, but the learner's message is saved: keep it.
      setChatError(
        new Error(
          'Câu trả lời của AI bị ngắt giữa chừng. Tin nhắn của bạn đã được lưu, gửi lại để tiếp tục.',
        ),
      )
      return true
    } finally {
      setStreamingReply('')
      streamingRef.current = false
      setIsStreaming(false)
      refreshConversation(conversationId)
    }
  }

  function handleEnd() {
    if (!activeConversationId) return
    endConversation.mutate(activeConversationId, {
      onSuccess: (result) => {
        setEnded(true)
        setSummary(result)
      },
      onError: (error) => setChatError(error),
    })
  }

  return (
    <Flex vertical gap={16} className="w-full animate-fade-in">
      {/* Top Action Bar & Status */}
      <Flex vertical justify="space-between" gap={12} className="sm:flex-row sm:items-center">
        {/* Left: New chat & active scenario info */}
        <Flex align="center" gap={8} wrap>
          <Button
            type="primary"
            size="middle"
            onClick={() => resetChat(null)}
            disabled={isSending}
            icon={<PlusOutlined />}
            className="!rounded-2xl !bg-[#58cc02] hover:!bg-[#61e002] !border-b-4 !border-[#46a302] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black !text-xs shadow-xs"
          >
            Đoạn chat mới
          </Button>

          {activeConversationId !== null ? (
            <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-[#2B3940] dark:bg-[#1B272C] dark:text-slate-200">
              <span className="text-slate-400 font-medium">Chủ đề:</span>
              <span className="font-extrabold text-[#58CC02]">
                {scenarioName(conversationDetail.data?.scenario ?? scenario) || 'Trò chuyện tự do'}
              </span>
            </div>
          ) : scenario ? (
            <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-[#2B3940] dark:bg-[#1B272C] dark:text-slate-200">
              <span className="text-slate-400 font-medium">Đã chọn:</span>
              <span className="font-extrabold text-[#58CC02]">{scenario}</span>
              <button
                type="button"
                onClick={() => setScenarioCode('')}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer ml-1"
                title="Bỏ chọn chủ đề"
              >
                <CloseOutlined className="text-xs" />
              </button>
            </div>
          ) : null}
        </Flex>

        {/* Right: History Drawer Trigger */}
        <Flex align="center" gap={8}>
          <Button
            type="default"
            size="middle"
            onClick={() => setHistoryOpen(true)}
            icon={<HistoryOutlined />}
            className="!rounded-2xl !border-2 !border-b-4 !border-slate-200 !bg-white text-xs font-extrabold text-slate-700 hover:!bg-slate-50 dark:!border-[#2B3940] dark:!bg-[#1B272C] dark:!text-slate-200"
          >
            <span>Lịch sử hội thoại</span>
            {pastCount > 0 && (
              <Tag
                color="cyan"
                className="!rounded-full !font-black !text-[10px] !px-1.5 !py-0 !m-0 !ml-1"
              >
                {pastCount}
              </Tag>
            )}
          </Button>
        </Flex>
      </Flex>

      {/* Scenario Selection Pills Wrap */}
      {activeConversationId === null && (
        <Card
          className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] shadow-xs"
          styles={{ body: { padding: '1rem 1.25rem' } }}
        >
          <div className="flex flex-col gap-3">
            <Flex align="center" justify="space-between" className="text-xs">
              <span className="font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <ThunderboltOutlined className="text-amber-500" />
                <span>Kịch bản luyện tập:</span>
              </span>
              <span className="text-[11px] font-bold text-slate-400">
                {(scenarios ?? []).length + 1} tình huống thực tế
              </span>
            </Flex>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type={scenarioCode === '' ? 'primary' : 'default'}
                onClick={() => setScenarioCode('')}
                className={cn(
                  '!rounded-2xl !text-xs !font-black !h-9 !px-3.5 !border-2 !border-b-4 transition-all cursor-pointer',
                  scenarioCode === ''
                    ? '!bg-[#58cc02] hover:!bg-[#61e002] !border-[#46a302] !text-white shadow-xs'
                    : '!border-slate-200 !bg-slate-50 hover:!bg-slate-100 !text-slate-700 dark:!border-[#2B3940] dark:!bg-[#131F24] dark:!text-slate-300',
                )}
              >
                ☕ Trò chuyện tự do
              </Button>
              {(scenarios ?? []).map((s) => (
                <Button
                  key={s.code}
                  type={scenarioCode === s.code ? 'primary' : 'default'}
                  onClick={() => setScenarioCode(s.code)}
                  className={cn(
                    '!rounded-2xl !text-xs !font-black !h-9 !px-3.5 !border-2 !border-b-4 transition-all cursor-pointer',
                    scenarioCode === s.code
                      ? '!bg-[#58cc02] hover:!bg-[#61e002] !border-[#46a302] !text-white shadow-xs'
                      : '!border-slate-200 !bg-slate-50 hover:!bg-slate-100 !text-slate-700 dark:!border-[#2B3940] dark:!bg-[#131F24] dark:!text-slate-300',
                  )}
                >
                  {s.label}
                </Button>
              ))}
            </div>
            {isUnit &&
              (finished.units.length > 0 ? (
                <Select
                  aria-label="Chương muốn nói"
                  placeholder="Chọn chương đã học xong"
                  value={unitKey ?? undefined}
                  onChange={setUnitKey}
                  loading={finished.isLoading}
                  options={finished.units.map((u) => ({
                    value: u.key,
                    label: `${u.courseTitle} · ${u.title}`,
                  }))}
                  className="w-full sm:max-w-sm"
                />
              ) : (
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {finished.isLoading
                    ? 'Đang tải các chương…'
                    : 'Học xong mọi bài của một chương để nói về chương đó với AI.'}
                </p>
              ))}
          </div>
        </Card>
      )}

      {/* Main Full-Width Chat Canvas */}
      <Flex vertical gap={16} className="min-w-0 w-full">
        <AiQuotaNotice error={chatError} userTimezone={profile?.timezone} />
        <ChatWindow
          languageCode={languageCode}
          messages={messages}
          streamingReply={streamingReply}
          onSend={handleSend}
          isSending={isSending}
          onEnd={handleEnd}
          isEnding={endConversation.isPending}
          ended={ended}
          isQuotaExceeded={chatError instanceof ApiError && chatError.status === 429}
        />
        {ended && summary && <ConversationSummaryCard summary={summary} />}
        {ended && summary && summary.mistakes.length > 0 && (
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            Đã lưu {summary.mistakes.length} lỗi vào <Link to="/mistakes">sổ lỗi</Link>.
          </p>
        )}
        {ended && !summary && conversationDetail.data?.summary && (
          // Reopened from history: only the stored text summary is kept.
          <Card
            title="Nhận xét cuộc trò chuyện"
            className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 dark:!border-[#2B3940] dark:!bg-[#1B272C]"
          >
            <Markdown className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {conversationDetail.data.summary}
            </Markdown>
          </Card>
        )}
      </Flex>

      {/* Ant Design Slide-over Conversation History Drawer */}
      <Drawer
        title={
          <Flex align="center" gap={10}>
            <Flex
              align="center"
              justify="center"
              className="h-9 w-9 rounded-2xl bg-sky-100 text-[#0284C7] dark:bg-sky-950 dark:text-sky-300"
            >
              <ClockCircleOutlined />
            </Flex>
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider">
                Lịch Sử Hội Thoại
              </h3>
              <p className="text-[11px] text-slate-400 font-normal">
                {pastCount} cuộc hội thoại đã lưu
              </p>
            </div>
          </Flex>
        }
        placement="right"
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        className="dark:!bg-[#1A262C]"
      >
        <Flex vertical gap={16}>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            disabled={isSending}
            onClick={() => {
              resetChat(null)
              setHistoryOpen(false)
            }}
            className="w-full !rounded-2xl !bg-[#58cc02] hover:!bg-[#61e002] !border-b-4 !border-[#46a302] !text-white !font-black !text-xs uppercase tracking-wide"
          >
            Bắt đầu hội thoại mới
          </Button>

          <ConversationList
            conversations={conversationList.data ?? []}
            activeId={activeConversationId}
            onSelect={(id) => {
              if (isSending) return
              if (id !== activeConversationId) resetChat(id)
              setHistoryOpen(false)
            }}
            onDelete={(id) =>
              deleteConversation.mutate(id, {
                // The open chat was deleted: start over instead of showing what no longer exists.
                onSuccess: () => {
                  if (id === activeConversationId) resetChat(null)
                },
              })
            }
            deletingId={deleteConversation.isPending ? deleteConversation.variables : null}
            activeBusy={isSending}
          />
        </Flex>
      </Drawer>
    </Flex>
  )
}

export function AiTutorPage() {
  // D78: the tutor practises the language the learner studies; it is changed in the course switcher.
  const study = useStudyLanguage()
  const languageCode = study.code || undefined
  const [mode, setMode] = useState<AiTutorMode>('chat')
  const [params] = useSearchParams()

  return (
    <Flex vertical gap={24}>
      {/* Playful Hero Header */}
      <Card
        className="!rounded-3xl !border-2 !border-b-4 !border-slate-200 !bg-white dark:!border-[#2B3940] dark:!bg-[#1B272C] shadow-xs"
        styles={{ body: { padding: '1.5rem' } }}
      >
        <Flex vertical gap={16} className="sm:flex-row sm:items-center sm:justify-between">
          <Flex align="center" gap={16}>
            <Flex
              align="center"
              justify="center"
              className="h-14 w-14 rounded-3xl bg-white dark:bg-[#131F24] border-2 border-b-4 border-slate-200 dark:border-[#2B3940] shadow-sm"
            >
              <Flowy size={42} className="animate-bounce-playful" />
            </Flex>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <span>Luyện với AI</span>
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                Trò chuyện, sửa câu và hỏi ngữ pháp với AI.
              </p>
            </div>
          </Flex>

          <Flex vertical gap={8} className="shrink-0 sm:items-end">
            {study.language && (
              <Tag className="!m-0 !self-start !rounded-full !px-3 !py-1 !text-sm !font-bold sm:!self-end">
                {COURSES_BY_CODE[study.language.code]?.name ?? study.language.name}
              </Tag>
            )}
            <AiUsageMeter />
          </Flex>
        </Flex>
      </Card>

      {/* Playful 3D Mode Switcher */}
      <ModeTabs active={mode} onChange={setMode} />

      {/* Active Tab View */}
      {!languageCode ? (
        <Flex justify="center" className="py-10">
          <Spin />
        </Flex>
      ) : (
        <>
          {mode === 'chat' && (
            // A conversation belongs to one language; switching language starts a fresh chat.
            <ChatTab
              key={languageCode}
              languageCode={languageCode}
              initialScenario={params.get('scenario')}
              initialUnit={params.get('unit')}
            />
          )}
          {mode === 'correct' && <CorrectTab languageCode={languageCode} />}
          {mode === 'ask' && <AskTab languageCode={languageCode} />}
          {mode === 'examples' && <ExamplesTab languageCode={languageCode} />}
        </>
      )}
    </Flex>
  )
}
