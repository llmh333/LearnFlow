import { useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Link } from 'react-router-dom'
import { Alert, Flex, Input, Spin, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useGrammarBook } from '@/hooks/useLearning'
import { cn } from '@/lib/cn'
import { GRAMMAR_MASTERY, groupGrammar } from '@/lib/grammarBook'

/**
 * The grammar book (D64): every grammar point by level and unit, with how well it is known. Points
 * of lessons not done yet stay readable as reference, dimmed.
 */
export function GrammarPage() {
  const study = useStudyLanguage()
  const book = useGrammarBook()
  const [query, setQuery] = useState('')

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">📘 Grammar</h1>
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Search a pattern or a meaning"
        aria-label="Search grammar"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {book.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : book.isError || !book.data ? (
        <Alert type="error" showIcon title="Could not load the grammar book." />
      ) : (
        (() => {
          const groups = groupGrammar(book.data, query)
          if (groups.length === 0) {
            return <Alert type="info" showIcon title="No grammar point matches." />
          }
          return groups.map((g) => (
            <Flex key={`${g.level}:${g.unitKey}`} vertical gap={8}>
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {g.level} · {g.unitTitle}
              </h2>
              {g.items.map((item) => {
                const mastery = GRAMMAR_MASTERY[item.mastery]
                return (
                  <Link
                    key={item.key}
                    to={`/grammar/${encodeURIComponent(item.key)}`}
                    className={cn(
                      'rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900',
                      item.mastery === 'NOT_STARTED' && 'opacity-60',
                    )}
                  >
                    <Flex align="center" justify="space-between" gap={8}>
                      <Flex vertical className="min-w-0">
                        <span
                          lang={study.code || undefined}
                          className="truncate text-lg font-bold text-slate-800 dark:text-slate-100"
                        >
                          {item.pattern}
                        </span>
                        {item.meaningVi && (
                          <span lang="vi" className="text-sm text-slate-500 dark:text-slate-400">
                            {item.meaningVi}
                          </span>
                        )}
                      </Flex>
                      <Flex vertical align="end" gap={4}>
                        <Tag color={mastery.color} className="!m-0">
                          {mastery.label}
                        </Tag>
                        {item.openMistakes > 0 && (
                          <span className="text-xs font-bold text-red-500">
                            {item.openMistakes} open{' '}
                            {item.openMistakes === 1 ? 'mistake' : 'mistakes'}
                          </span>
                        )}
                      </Flex>
                    </Flex>
                  </Link>
                )
              })}
            </Flex>
          ))
        })()
      )}
    </Flex>
  )
}
