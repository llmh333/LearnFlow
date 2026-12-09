import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Flex, Segmented, Spin } from 'antd'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { WordStrokeOrder } from '@/components/review/WordStrokeOrder'
import { CourseUnits } from '@/components/learning/CourseUnits'
import { KanaGrid } from '@/components/learning/KanaGrid'
import { useCourseProgress, useKanaChart } from '@/hooks/useLearning'
import { useDueCards } from '@/hooks/useReviews'
import { KANA_COURSE_KEY } from '@/lib/kanaQuiz'
import { lessonPath } from '@/lib/learningPaths'
import type { Kana, KanaScript } from '@/types/domain'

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
            onClick={() => navigate(lessonPath(nextLessonKey))}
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

      <CourseUnits course={course.data} />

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
