import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { QuizRunner } from '@/components/learning/QuizRunner'
import { useTestOutUnit, useUnitTest } from '@/hooks/useLearning'
import { scorePercent } from '@/lib/kanaQuiz'
import { coursePath } from '@/lib/learningPaths'
import { MAX_QUESTIONS, buildUnitTestQuiz } from '@/lib/lessonQuiz'

/** Placement test: pass it to skip a whole unit of any course. */
export function UnitTestPage() {
  const { courseKey = '', unitKey = '' } = useParams()
  const navigate = useNavigate()
  const test = useUnitTest(courseKey, unitKey)
  const testOut = useTestOutUnit()
  const [started, setStarted] = useState(false)
  const [startedAt, setStartedAt] = useState(0)
  const questions = useMemo(
    () => (test.data ? buildUnitTestQuiz(test.data.kana, test.data.words) : []),
    [test.data],
  )

  const back = (
    <Link
      to={coursePath(courseKey)}
      className="flex items-center gap-2 text-sm font-semibold text-slate-500"
    >
      <ArrowLeftOutlined /> Back to the course
    </Link>
  )

  if (test.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (test.isError || !test.data || questions.length === 0) {
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-xl px-4 py-6">
        {back}
        <Alert type="info" showIcon message="This test is not available right now." />
      </Flex>
    )
  }

  const result = testOut.data
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      {back}
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        Test: {test.data.title}
      </h1>
      {result ? (
        <Flex vertical gap={16} align="center" role="status">
          <span className="text-6xl" aria-hidden>
            {result.passed ? '🏆' : '💪'}
          </span>
          <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
            {result.passed
              ? `Passed! ${result.testedOutLessonKeys.length} lessons skipped.`
              : `Not yet: you need ${result.passScore}% to skip this unit.`}
          </p>
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate(coursePath(courseKey))}
          >
            Back to the course
          </Button>
        </Flex>
      ) : started ? (
        testOut.isPending ? (
          <Flex justify="center" className="py-8">
            <Spin />
          </Flex>
        ) : (
          <QuizRunner
            items={questions}
            onFinish={(correct, total) =>
              testOut.mutate({
                courseKey,
                unitKey,
                score: scorePercent(correct, total),
                durationSeconds: Math.round((Date.now() - startedAt) / 1000),
              })
            }
          />
        )
      ) : (
        <Flex vertical gap={16}>
          <p className="text-slate-600 dark:text-slate-300">
            Answer {Math.min(MAX_QUESTIONS, questions.length)} questions. Score{' '}
            {test.data.passScore}% or more to skip every lesson of this unit; what it teaches still
            comes back in your reviews.
          </p>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setStartedAt(Date.now())
              setStarted(true)
            }}
          >
            Start the test
          </Button>
        </Flex>
      )}
      {testOut.isError && (
        <Alert type="error" showIcon message="Could not save the test result. Please try again." />
      )}
    </Flex>
  )
}
