import { useEffect, useRef, useState } from 'react'
import { Button, Flex, Form, Input, type InputRef } from 'antd'
import { SendOutlined } from '@ant-design/icons'
import { Flowy } from '@/assets'
import { ConfirmModal } from '@/components/common/ConfirmModal'
import { MessageBubble } from './MessageBubble'
import type { ConversationMessageItem } from '@/api/ai'

const QUICK_PROMPTS_BY_LANG: Record<string, string[]> = {
  en: [
    'Hi! What do you recommend from the menu? ☕',
    'Excuse me, how do I get to the nearest station? 🚆',
    'Let me introduce myself! Nice to meet you. 🤝',
  ],
  zh: [
    '你好！请问有什么好推荐的招牌菜吗？ 🥟',
    '请问，去最近的地铁站怎么走？ 🚆',
    '我来做个自我介绍吧！很高兴认识你。 🤝',
  ],
  ja: [
    'こんにちは！おすすめのメニューは何ですか？ 🍜',
    'すみません、駅への行き方を教えてください。 🚆',
    '自己紹介をさせてください！ 🤝',
  ],
}

interface ChatWindowProps {
  languageCode?: string
  messages: ConversationMessageItem[]
  streamingReply?: string
  /** Resolves false when the message was not accepted; the text then goes back in the input. */
  onSend: (message: string) => Promise<boolean>
  isSending: boolean
  onEnd: () => void
  isEnding: boolean
  ended: boolean
  isQuotaExceeded?: boolean
}

export function ChatWindow({
  languageCode = 'en',
  messages,
  streamingReply,
  onSend,
  isSending,
  onEnd,
  isEnding,
  ended,
  isQuotaExceeded = false,
}: ChatWindowProps) {
  const [form] = Form.useForm<{ draft: string }>()
  const draft: string = Form.useWatch('draft', form) ?? ''
  const [confirmEndOpen, setConfirmEndOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<InputRef>(null)

  useEffect(() => {
    // Only the message list scrolls: scrollIntoView would also pull the page down on opening it.
    const list = listRef.current
    list?.scrollTo?.({ top: list.scrollHeight, behavior: 'smooth' })
  }, [messages.length, streamingReply])

  // The input is disabled while a reply is on its way; give focus back once it is usable again.
  useEffect(() => {
    if (!isSending && !ended && messages.length > 0) inputRef.current?.focus()
  }, [isSending, ended, messages.length])

  async function submit(text: string) {
    form.resetFields()
    const accepted = await onSend(text)
    if (!accepted && !form.getFieldValue('draft')) form.setFieldValue('draft', text)
  }

  function handleFinish(values: { draft?: string }) {
    const text = values.draft?.trim()
    if (!text || isSending || ended) return
    void submit(text)
  }

  function handleQuickPrompt(text: string) {
    if (isSending || ended) return
    void submit(text)
  }

  const quickPrompts = QUICK_PROMPTS_BY_LANG[languageCode] ?? QUICK_PROMPTS_BY_LANG.en

  const langGreeting =
    languageCode === 'zh'
      ? {
          title: '你好! Mình trò chuyện một chút nhé?',
          desc: 'Bạn cứ nói tiếng Trung thoải mái, sai cũng không sao. Hoặc chọn một câu mở đầu:',
          placeholder: 'Nhập câu tiếng Trung…',
        }
      : languageCode === 'ja'
        ? {
            title: 'Konnichiwa! Bắt đầu luyện nhé?',
            desc: 'Bạn cứ nói tiếng Nhật thoải mái, sai cũng không sao. Hoặc chọn một câu mở đầu:',
            placeholder: 'Nhập câu tiếng Nhật…',
          }
        : {
            title: 'Hello! Mình trò chuyện một chút nhé?',
            desc: 'Bạn cứ nói tiếng Anh thoải mái, sai cũng không sao. Hoặc chọn một câu mở đầu:',
            placeholder: 'Nhập câu tiếng Anh…',
          }

  return (
    <Flex
      vertical
      gap={12}
      className="h-[38rem] rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-4 sm:p-5 dark:border-[#2B3940] dark:bg-[#1B272C] shadow-xs"
    >
      {/* Messages Scroll Area */}
      <div ref={listRef} className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden pr-1.5">
        {messages.length === 0 && !streamingReply && (
          <Flex
            vertical
            align="center"
            justify="center"
            gap={16}
            className="h-full text-center p-6 animate-fade-in"
          >
            <Flex
              align="center"
              justify="center"
              className="h-16 w-16 rounded-3xl bg-[#FFF5CC] border-2 border-b-4 border-amber-300 shadow-sm"
            >
              <Flowy size={44} className="animate-bounce-playful" />
            </Flex>
            <div className="max-w-md">
              <h3 className="text-base font-black text-slate-800 dark:text-white">
                {langGreeting.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {langGreeting.desc}
              </p>
            </div>
            {/* Quick Prompts */}
            <Flex wrap justify="center" gap={10} className="mt-2 max-w-xl">
              {quickPrompts.map((prompt) => (
                <Button
                  key={prompt}
                  type="default"
                  onClick={() => handleQuickPrompt(prompt)}
                  className="!rounded-2xl !border-2 !border-b-4 !border-slate-200 !bg-slate-50 px-4 !py-2 !h-auto text-xs font-bold text-slate-700 hover:!border-[#58CC02] hover:!bg-[#D7FFB8]/40 hover:!text-[#347800] active:!border-b-2 active:!translate-y-[2px] transition-all cursor-pointer dark:!border-slate-700 dark:!bg-[#131F24] dark:!text-slate-300"
                >
                  {prompt}
                </Button>
              ))}
            </Flex>
          </Flex>
        )}

        {messages.map((message, index) => (
          <MessageBubble
            key={`${index}-${message.role}`}
            role={message.role}
            content={message.content}
          />
        ))}

        {streamingReply && <MessageBubble role="ASSISTANT" content={streamingReply} />}

        {isSending && !streamingReply && (
          <Flex
            align="center"
            gap={8}
            className="text-xs font-bold text-[#58CC02] p-2 italic animate-pulse"
          >
            <Flowy size={18} />
            <span>AI đang trả lời…</span>
          </Flex>
        )}
      </div>

      {/* Quota Exceeded Inline Warning */}
      {isQuotaExceeded && (
        <div className="rounded-2xl border-2 border-amber-300 bg-[#FFF9E6] dark:border-amber-700/60 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 animate-fade-in">
          <span>⚠️ Đã hết lượt gọi AI hôm nay. Hạn mức sẽ tự động được mở lại vào 00:00!</span>
        </div>
      )}

      {/* Input form */}
      <Form
        form={form}
        onFinish={handleFinish}
        className="flex gap-2.5 pt-3 border-t-2 border-slate-100 dark:border-[#2B3940]"
      >
        <Form.Item name="draft" noStyle>
          <Input
            ref={inputRef}
            size="large"
            maxLength={500}
            autoComplete="off"
            placeholder={
              ended
                ? 'Cuộc trò chuyện đã kết thúc.'
                : isQuotaExceeded
                  ? 'Đã hết lượt AI hôm nay (tự động làm mới lúc 00:00)...'
                  : langGreeting.placeholder
            }
            disabled={ended || isSending || isQuotaExceeded}
            className="flex-1 !rounded-2xl !border-2 text-sm !bg-slate-50 dark:!bg-[#131F24]"
          />
        </Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          icon={<SendOutlined />}
          loading={isSending}
          disabled={ended || isSending || isQuotaExceeded || !draft.trim()}
          className="shrink-0 px-5 !rounded-2xl !bg-[#58cc02] hover:!bg-[#61e002] !border-b-4 !border-[#46a302] active:!border-b-2 active:!translate-y-[2px] !text-white !font-black"
        >
          {isSending ? 'Đang gửi…' : 'Gửi'}
        </Button>
      </Form>

      {!ended && messages.length > 0 && (
        <Flex justify="flex-end" className="pt-1">
          <Button
            type="default"
            size="small"
            onClick={() => setConfirmEndOpen(true)}
            disabled={isEnding || isSending}
            className="!rounded-xl !border-2 !border-slate-200 text-xs font-bold text-slate-600 dark:!border-slate-700 dark:text-slate-300"
          >
            {isEnding ? 'Đang nhận xét…' : '✨ Kết thúc và xem nhận xét'}
          </Button>
        </Flex>
      )}

      <ConfirmModal
        open={confirmEndOpen}
        onClose={() => setConfirmEndOpen(false)}
        onConfirm={() => {
          setConfirmEndOpen(false)
          onEnd()
        }}
        title="Kết thúc buổi luyện tập?"
        description="AI Coach sẽ phân tích toàn bộ hội thoại, tổng kết từ vựng, ngữ pháp và lập báo cáo đánh giá tiến độ cho bạn."
        confirmText="Kết thúc & Nhận đánh giá"
        cancelText="Tiếp tục trò chuyện"
        variant="primary"
        icon="mascot"
        isLoading={isEnding}
      />
    </Flex>
  )
}
