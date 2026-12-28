import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Flex, Pagination, Progress, Segmented, Spin, Tag } from 'antd'
import { Markdown } from '@/components/ui/Markdown'
import { Button } from '@/components/ui/Button'
import { AskAiDrawer } from '@/components/grammar/AskAiDrawer'
import { useMistakes } from '@/hooks/useMistakes'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { mistakeText } from '@/lib/mistakes'
import { SKILL_EMOJI, SKILL_LABELS } from '@/lib/skillExercises'
import type { MistakeStatus } from '@/api/mistakes'
import type { Mistake } from '@/types/domain'

function MistakeCard({ mistake, onAsk }: { mistake: Mistake; onAsk: () => void }) {
  const study = useStudyLanguage()
  const navigate = useNavigate()
  const fromAi = mistake.source === 'AI_CONVERSATION'
  const open = mistake.resolvedAt === null
  return (
    <Flex
      vertical
      gap={10}
      className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
    >
      <Flex align="center" gap={6} wrap>
        {fromAi ? (
          <Tag color="purple" className="!m-0">
            🤖 Trò chuyện với AI
          </Tag>
        ) : (
          mistake.skill && (
            <Tag color="blue" className="!m-0">
              {SKILL_EMOJI[mistake.skill]} {SKILL_LABELS[mistake.skill]}
            </Tag>
          )
        )}
        {mistake.grammar && (
          <Link to={`/grammar/${encodeURIComponent(mistake.grammar.key)}`}>
            <Tag color="geekblue" className="!m-0" lang={study.code || undefined}>
              📘 {mistake.grammar.pattern}
            </Tag>
          </Link>
        )}
      </Flex>
      {fromAi ? (
        <Flex vertical gap={2}>
          <span
            lang={study.code || undefined}
            className="text-base text-red-600 line-through dark:text-red-400"
          >
            {mistake.original}
          </span>
          <span
            lang={study.code || undefined}
            className="text-lg font-bold text-emerald-700 dark:text-emerald-400"
          >
            {mistake.corrected}
          </span>
          {mistake.explanation && (
            <Markdown lang="vi" className="text-sm text-slate-600 dark:text-slate-300">
              {mistake.explanation}
            </Markdown>
          )}
        </Flex>
      ) : (
        <Flex vertical gap={2}>
          <span
            lang={study.code || undefined}
            className="text-lg font-bold text-slate-800 dark:text-slate-100"
          >
            {mistakeText(mistake)}
          </span>
          {mistake.sentence && (
            <span lang="vi" className="text-sm text-slate-600 dark:text-slate-300">
              {mistake.sentence.translationVi}
            </span>
          )}
          <span className="text-xs font-semibold text-slate-500">
            Sai {mistake.timesWrong} lần
            {open &&
              mistake.dueOn &&
              ` · ôn lại ngày ${mistake.dueOn.split('-').reverse().join('/')}`}
          </span>
          {open && (
            <Progress
              percent={mistake.fixes * 50}
              steps={2}
              size="small"
              format={() => `Đã sửa ${mistake.fixes}/2`}
              aria-label={`Đã sửa ${mistake.fixes} trên 2 lần`}
            />
          )}
        </Flex>
      )}
      <Flex gap={8} wrap>
        {open && !fromAi && mistake.skill && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => navigate(`/practice/${mistake.skill!.toLowerCase()}?source=mistakes`)}
          >
            Luyện ngay
          </Button>
        )}
        <Button type="button" variant="sky" size="sm" onClick={onAsk}>
          ✨ Hỏi AI
        </Button>
      </Flex>
    </Flex>
  )
}

/**
 * The mistake book (D60–D62): open mistakes with how close they are to fixed, and fixed ones.
 * Exercise mistakes come back in Review on their own; AI ones are kept to read and ask about.
 */
export function MistakesPage() {
  const [status, setStatus] = useState<MistakeStatus>('open')
  const [page, setPage] = useState(0)
  const [asking, setAsking] = useState<Mistake | null>(null)
  const languageCode = useStudyLanguage().code
  const mistakes = useMistakes(status, page)

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">📕 Lỗi của tôi</h1>
      <Segmented<MistakeStatus>
        block
        value={status}
        onChange={(value) => {
          setStatus(value)
          setPage(0)
        }}
        options={[
          { label: 'Chưa sửa', value: 'open' },
          { label: 'Đã sửa', value: 'resolved' },
        ]}
      />
      {mistakes.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : mistakes.isError || !mistakes.data ? (
        <Alert type="error" showIcon title="Chưa tải được danh sách lỗi." />
      ) : mistakes.data.content.length === 0 ? (
        <Alert
          type="info"
          showIcon
          title={status === 'open' ? 'Không còn lỗi nào 🎉' : 'Chưa sửa lỗi nào'}
          description={
            status === 'open'
              ? 'Câu dưới 50% trong bài học và phần luyện tập hiện ở đây, rồi quay lại khi bạn ôn tập.'
              : 'Một lỗi được tính là đã sửa khi bạn làm đúng hai lần ở hai ngày ôn khác nhau.'
          }
        />
      ) : (
        <>
          {mistakes.data.content.map((m) => (
            <MistakeCard key={m.id} mistake={m} onAsk={() => setAsking(m)} />
          ))}
          {mistakes.data.totalPages > 1 && (
            <Pagination
              align="center"
              current={page + 1}
              pageSize={mistakes.data.size}
              total={mistakes.data.totalElements}
              onChange={(p) => setPage(p - 1)}
            />
          )}
        </>
      )}
      <AskAiDrawer
        // A new drawer per mistake, so one mistake's answers never show under another.
        key={asking?.id ?? 'none'}
        open={asking !== null}
        onClose={() => setAsking(null)}
        languageCode={languageCode}
        title={asking ? mistakeText(asking) : ''}
        grammarKey={asking?.grammar?.key ?? null}
        mistakeId={asking?.id ?? null}
      />
    </Flex>
  )
}
