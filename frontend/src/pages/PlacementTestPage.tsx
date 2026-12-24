import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { Button } from '@/components/ui/Button'
import { QuizRunner } from '@/components/learning/QuizRunner'
import { useCourseTest, useTestOutCourse } from '@/hooks/useLearning'
import { KANA_COURSE_KEY, scorePercent } from '@/lib/kanaQuiz'
import { buildUnitTestQuiz } from '@/lib/lessonQuiz'

/** Longer test for a whole course of words (the N5 placement, D32). */
const COURSE_TEST_QUESTIONS = 15

/**
 * Placement test (D32). By default 10 questions on basic Hiragana and Katakana; with
 * `?course=<key>` a course of words is tested instead (15 questions). Passing skips the whole
 * course; either way the learner continues on Today.
 */
export function PlacementTestPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const courseKey = params.get('course') ?? KANA_COURSE_KEY
  const isKana = courseKey === KANA_COURSE_KEY
  const test = useCourseTest(courseKey)
  const testOut = useTestOutCourse()
  const [startedAt] = useState(() => Date.now())
  const questions = useMemo(
    () =>
      test.data
        ? isKana
          ? buildUnitTestQuiz(
              test.data.kana.filter((k) => k.group === 'BASIC'),
              [],
            )
          : buildUnitTestQuiz([], test.data.words, Math.random, COURSE_TEST_QUESTIONS)
        : [],
    [test.data, isKana],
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
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        {isKana ? 'Kana check' : `${test.data?.title ?? 'Course'} check`}
      </h1>
      {test.isError || questions.length === 0 ? (
        <>
          <Alert type="info" showIcon message="The check is not available right now." />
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
              ? isKana
                ? 'Great, you can skip the Kana course and start N5.'
                : 'Great, you can skip this course and move on to the next one.'
              : isKana
                ? 'Let us start with the Kana course; you will move fast through what you know.'
                : 'Let us start from the beginning; you will move fast through what you know.'}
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
              courseKey,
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
