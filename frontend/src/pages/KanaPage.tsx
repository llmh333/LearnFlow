import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Flex, Segmented, Spin, Tag } from 'antd'
import { CheckOutlined, LockOutlined, PlayCircleFilled } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { WordStrokeOrder } from '@/components/review/WordStrokeOrder'
import { KanaGrid } from '@/components/learning/KanaGrid'
import { useCourseProgress, useKanaChart } from '@/hooks/useLearning'
import { useDueCards } from '@/hooks/useReviews'
import { KANA_COURSE_KEY } from '@/lib/kanaQuiz'
import { cn } from '@/lib/cn'
import type { Kana, KanaScript, LessonProgressItem, LessonState } from '@/types/domain'

const STATE_TAGS: Record<LessonState, { color: string; label: string }> = {
  LOCKED: { color: 'default', label: 'Locked' },
  AVAILABLE: { color: 'processing', label: 'Ready' },
  COMPLETED: { color: 'success', label: 'Done' },
  TESTED_OUT: { color: 'success', label: 'Skipped' },
}

function LessonRow({ lesson }: { lesson: LessonProgressItem }) {
  const locked = lesson.state === 'LOCKED'
  const tag = STATE_TAGS[lesson.state]
  const body = (
    <Flex
      align="center"
      justify="space-between"
      gap={12}
      className={cn(
        'rounded-2xl border-2 border-b-4 px-4 py-3',
        locked
          ? 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
      )}
    >
      <Flex align="center" gap={10}>
        {locked ? (
          <LockOutlined />
        ) : lesson.state === 'AVAILABLE' ? (
          <PlayCircleFilled className="text-sky-500" />
        ) : (
          <CheckOutlined className="text-lime-600" />
        )}
        <span lang="ja" className="font-bold">
          {lesson.title}
        </span>
      </Flex>
      <Flex align="center" gap={6}>
        {lesson.score !== null && (
          <span className="text-xs font-semibold text-slate-500">{lesson.score}%</span>
        )}
        <Tag color={tag.color} className="m-0">
          {tag.label}
        </Tag>
      </Flex>
    </Flex>
  )
  if (locked) {
    return (
      <div aria-disabled="true" aria-label={`${lesson.title} (locked)`}>
        {body}
      </div>
    )
  }
  return (
    <Link to={`/kana/lessons/${encodeURIComponent(lesson.key)}`} aria-label={lesson.title}>
      {body}
    </Link>
  )
}

/** Kana home: the chart with mastery, the course's lessons and the way into today's reviews. */
export function KanaPage() {
  const navigate = useNavigate()
  const [script, setScript] = useState<KanaScript>('HIRAGANA')
  const [selected, setSelected] = useState<Kana | null>(null)
  const course = useCourseProgress(KANA_COURSE_KEY)
  const chart = useKanaChart(script)
  const due = useDueCards()

  if (course.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (course.isError || !course.data) {
    return <Alert type="error" showIcon message="Could not load the Kana course." />
  }

  const { nextLessonKey } = course.data
  const totalDue = due.data?.totalDue ?? 0

  return (
    <Flex vertical gap={24} className="mx-auto w-full max-w-2xl px-4 py-6">
      <Flex vertical gap={4}>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
          {course.data.title}
        </h1>
        {course.data.description && (
          <p className="text-sm text-slate-500 dark:text-slate-400">{course.data.description}</p>
        )}
      </Flex>

      <Flex vertical gap={12} className="sm:flex-row">
        {nextLessonKey && (
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate(`/kana/lessons/${encodeURIComponent(nextLessonKey)}`)}
          >
            Continue learning
          </Button>
        )}
        <Button
          type="button"
          variant="sky"
          className="w-full"
          disabled={totalDue === 0}
          onClick={() => navigate('/review')}
        >
          {totalDue > 0 ? `Review (${totalDue})` : 'Nothing to review'}
        </Button>
      </Flex>

      <Flex vertical gap={12}>
        <Segmented<KanaScript>
          block
          value={script}
          onChange={setScript}
          options={[
            { label: 'Hiragana', value: 'HIRAGANA' },
            { label: 'Katakana', value: 'KATAKANA' },
          ]}
        />
        {chart.data ? (
          <KanaGrid cells={chart.data} onSelect={setSelected} />
        ) : (
          <Flex justify="center" className="py-8">
            <Spin />
          </Flex>
        )}
      </Flex>

      <Flex vertical gap={20}>
        {course.data.units.map((unit) => (
          <Flex key={unit.key} vertical gap={8}>
            <Flex align="center" justify="space-between" gap={8} wrap>
              <Flex vertical>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                  {unit.title}
                </h2>
                {unit.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{unit.description}</p>
                )}
              </Flex>
              {unit.canTestOut && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/kana/units/${encodeURIComponent(unit.key)}/test`)}
                >
                  Already know it? Take the test
                </Button>
              )}
            </Flex>
            {unit.lessons.map((lesson) => (
              <LessonRow key={lesson.key} lesson={lesson} />
            ))}
          </Flex>
        ))}
      </Flex>

      <Dialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.character} · ${selected.romaji}` : ''}
      >
        {selected && (
          <Flex vertical align="center" gap={12}>
            <PronounceButton word={selected.character} languageCode="ja" size={24} />
            <WordStrokeOrder word={selected.character} languageCode="ja" />
          </Flex>
        )}
      </Dialog>
    </Flex>
  )
}
