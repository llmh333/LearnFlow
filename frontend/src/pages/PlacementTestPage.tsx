import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { Button } from '@/components/ui/Button'
import { QuizRunner } from '@/components/learning/QuizRunner'
import { useCourseTest, useTestOutCourse } from '@/hooks/useLearning'
import { KANA_COURSE_KEY, scorePercent } from '@/lib/kanaQuiz'
import { buildUnitTestQuiz } from '@/lib/lessonQuiz'

/**
 * Kana placement test (D32): 10 questions on basic Hiragana and Katakana. Passing skips the whole
 * Kana course; either way the learner continues on Today.
 */
export function PlacementTestPage() {
  const navigate = useNavigate()
  const test = useCourseTest(KANA_COURSE_KEY)
  const testOut = useTestOutCourse()
  const [startedAt] = useState(() => Date.now())
  const questions = useMemo(
    () =>
      test.data
        ? buildUnitTestQuiz(
            test.data.kana.filter((k) => k.group === 'BASIC'),
            [],
          )
        : [],
    [test.data],
  )

  if (test.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }

  const result = testOut.data
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">Kana check</h1>
      {test.isError || questions.length === 0 ? (
        <>
          <Alert type="info" showIcon message="The kana check is not available right now." />
          <Button type="button" variant="primary" onClick={() => navigate('/today')}>
            Go to Today
          </Button>
        </>
      ) : result ? (
        <Flex vertical gap={16} align="center" role="status">
          <span className="text-6xl" aria-hidden>
            {result.passed ? '🏆' : '🌱'}
          </span>
          <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
            {result.passed
              ? 'Great, you can skip the Kana course and start N5.'
              : 'Let us start with the Kana course; you will move fast through what you know.'}
          </p>
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate('/today', { replace: true })}
          >
            Go to Today
          </Button>
        </Flex>
      ) : testOut.isPending ? (
        <Flex justify="center" className="py-8">
          <Spin />
        </Flex>
      ) : (
        <QuizRunner
          items={questions}
          onFinish={(correct, total) =>
            testOut.mutate({
              courseKey: KANA_COURSE_KEY,
              score: scorePercent(correct, total),
              durationSeconds: Math.round((Date.now() - startedAt) / 1000),
            })
          }
        />
      )}
      {testOut.isError && (
        <Alert type="error" showIcon message="Could not save the result. Please try again." />
      )}
    </Flex>
  )
}
