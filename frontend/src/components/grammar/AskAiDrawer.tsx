import { useState } from 'react'
import { Drawer, Flex, Input, Spin } from 'antd'
import { Button } from '@/components/ui/Button'
import { Markdown } from '@/components/ui/Markdown'
import { AiQuotaNotice } from '@/components/ai-tutor/AiQuotaNotice'
import { AiUsageMeter } from '@/components/ai-tutor/AiUsageMeter'
import { useExplainGrammar } from '@/hooks/useAiTutor'
import { useProfile } from '@/hooks/useAccount'

const GRAMMAR_PROMPTS = [
  'Giải thích đơn giản hơn',
  'Cho thêm ví dụ',
  'So sánh với mẫu ngữ pháp giống nó',
]
const MISTAKE_PROMPTS = ['Vì sao câu này sai?', ...GRAMMAR_PROMPTS.slice(0, 2)]

interface Turn {
  question: string
  answer: string
}

/**
 * "Ask AI" about a grammar point and/or one of the learner's own mistakes (D66): suggested
 * questions plus a free one; the AI also gets the learner's context (D65).
 */
export function AskAiDrawer({
  open,
  onClose,
  languageCode,
  title,
  grammarKey = null,
  mistakeId = null,
}: {
  open: boolean
  onClose: () => void
  languageCode: string
  title: string
  grammarKey?: string | null
  mistakeId?: number | null
}) {
  const explain = useExplainGrammar()
  const { data: profile } = useProfile()
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState('')
  const prompts = mistakeId !== null ? MISTAKE_PROMPTS : GRAMMAR_PROMPTS

  const ask = (q: string) => {
    const text = q.trim()
    if (!text || explain.isPending) return
    explain.mutate(
      { languageCode, question: text, grammarKey, mistakeId },
      {
        onSuccess: (result) => {
          setTurns((prev) => [...prev, { question: text, answer: result.explanation }])
          setQuestion('')
        },
      },
    )
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Hỏi AI · ${title}`}
      placement="right"
      size="min(420px, 100vw)"
    >
      <Flex vertical gap={16}>
        <AiUsageMeter />
        {turns.map((t, i) => (
          <Flex key={i} vertical gap={6}>
            <span className="self-end rounded-2xl bg-sky-100 px-3 py-2 text-sm font-semibold text-sky-900 dark:bg-sky-900/40 dark:text-sky-100">
              {t.question}
            </span>
            <Markdown
              lang="vi"
              className="rounded-2xl bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t.answer}
            </Markdown>
          </Flex>
        ))}
        {explain.isPending && (
          <Flex justify="center">
            <Spin />
          </Flex>
        )}
        <AiQuotaNotice error={explain.error} userTimezone={profile?.timezone} />
        <Flex wrap gap={8}>
          {prompts.map((p) => (
            <Button
              key={p}
              type="button"
              variant="secondary"
              size="sm"
              disabled={explain.isPending}
              onClick={() => ask(p)}
            >
              {p}
            </Button>
          ))}
        </Flex>
        <Input.TextArea
          aria-label="Câu hỏi của bạn"
          placeholder="Hỏi điều bạn chưa hiểu…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          autoSize={{ minRows: 2, maxRows: 5 }}
          maxLength={500}
          className="mb-3"
          showCount
        />
        <Button
          type="button"
          variant="primary"
          disabled={!question.trim() || explain.isPending}
          onClick={() => ask(question)}
        >
          Hỏi
        </Button>
      </Flex>
    </Drawer>
  )
}
