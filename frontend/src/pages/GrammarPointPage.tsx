import { useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Link, useParams } from 'react-router-dom'
import { Alert, Flex, Spin, Tag } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { WordLookupPopover } from '@/components/learning/WordLookupPopover'
import { AskAiDrawer } from '@/components/grammar/AskAiDrawer'
import { useGrammarPoint } from '@/hooks/useLearning'
import { GRAMMAR_MASTERY } from '@/lib/grammarBook'
import { lessonPath } from '@/lib/learningPaths'
import { ApiError } from '@/api/client'

/** One grammar point (D64): pattern, explanation, examples, where it is taught, Ask AI (D66). */
export function GrammarPointPage() {
  const study = useStudyLanguage()
  const key = useParams().grammarKey ?? ''
  const point = useGrammarPoint(key)
  const [askOpen, setAskOpen] = useState(false)

  const back = (
    <Link to="/grammar" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
      <ArrowLeftOutlined /> Grammar book
    </Link>
  )

  if (point.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (point.isError || !point.data) {
    const notFound = point.error instanceof ApiError && point.error.status === 404
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-xl px-4 py-6">
        {back}
        <Alert
          type="error"
          showIcon
          title={notFound ? 'This grammar point does not exist.' : 'Could not load it.'}
        />
      </Flex>
    )
  }

  const { grammar, mastery, lessons, openMistakes } = point.data
  const language = grammar.key.split('.')[0]
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      {back}
      <Flex vertical gap={8} align="center">
        <span
          lang={study.code || undefined}
          className="text-center text-3xl font-extrabold text-sky-700 dark:text-sky-300"
        >
          {grammar.pattern}
        </span>
        {grammar.meaningVi && (
          <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
            {grammar.meaningVi}
          </p>
        )}
        <Tag color={GRAMMAR_MASTERY[mastery].color}>{GRAMMAR_MASTERY[mastery].label}</Tag>
      </Flex>
      <p lang="vi" className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {grammar.explanationVi}
      </p>
      <Flex vertical gap={8}>
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">Examples</h2>
        {grammar.examples.map((s) => (
          <Flex
            key={s.key}
            vertical
            gap={2}
            className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800"
          >
            <Flex align="center" gap={4}>
              <WordLookupPopover
                sentence={s}
                showFurigana
                className="text-lg leading-loose text-slate-800 dark:text-slate-100"
              />
              <PronounceButton word={s.text} languageCode={language} size={14} />
            </Flex>
            <span lang="vi" className="text-sm text-slate-600 dark:text-slate-300">
              {s.translationVi}
            </span>
          </Flex>
        ))}
      </Flex>
      {lessons.length > 0 && (
        <Flex vertical gap={8}>
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
            Taught in
          </h2>
          {lessons.map((l) => (
            <Link
              key={l.key}
              to={lessonPath(l.key)}
              className="text-sm font-semibold text-sky-600 dark:text-sky-400"
            >
              {l.unitTitle} · {l.title}
            </Link>
          ))}
        </Flex>
      )}
      {openMistakes > 0 && (
        <Link to="/mistakes" className="text-sm font-bold text-red-500">
          {openMistakes} open {openMistakes === 1 ? 'mistake' : 'mistakes'} about this point
        </Link>
      )}
      <Button type="button" variant="sky" onClick={() => setAskOpen(true)}>
        ✨ Ask AI
      </Button>
      <AskAiDrawer
        open={askOpen}
        onClose={() => setAskOpen(false)}
        languageCode={language}
        title={grammar.pattern}
        grammarKey={grammar.key}
      />
    </Flex>
  )
}
