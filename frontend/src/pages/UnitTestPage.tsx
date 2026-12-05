import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { KanaQuiz } from '@/components/learning/KanaQuiz'
import { useTestOutUnit, useUnitTest } from '@/hooks/useLearning'
import { KANA_COURSE_KEY, buildRomajiQuiz, scorePercent } from '@/lib/kanaQuiz'

/** How many kana a placement test asks, sampled from the whole unit. */
export const TEST_QUESTION_COUNT = 10

/** Placement test: pass it to skip a whole unit. */
export function UnitTestPage() {
  const { unitKey = '' } = useParams()
  const navigate = useNavigate()
  const test = useUnitTest(KANA_COURSE_KEY, unitKey)
  const testOut = useTestOutUnit()
  const [started, setStarted] = useState(false)
  const questions = useMemo(
    () => (test.data ? buildRomajiQuiz(test.data.kana, test.data.kana, TEST_QUESTION_COUNT) : []),
    [test.data],
  )

  const back = (
    <Link to="/kana" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
      <ArrowLeftOutlined /> Back to Kana
    </Link>
  )

  if (test.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (test.isError || !test.data) {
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
            onClick={() => navigate('/kana')}
          >
            Back to Kana
          </Button>
        </Flex>
      ) : started ? (
        testOut.isPending ? (
          <Flex justify="center" className="py-8">
            <Spin />
          </Flex>
        ) : (
          <KanaQuiz
            questions={questions}
            onFinish={(correct, total) =>
              testOut.mutate({
                courseKey: KANA_COURSE_KEY,
                unitKey,
                score: scorePercent(correct, total),
              })
            }
          />
        )
      ) : (
        <Flex vertical gap={16}>
          <p className="text-slate-600 dark:text-slate-300">
            Answer {Math.min(TEST_QUESTION_COUNT, test.data.kana.length)} questions. Score{' '}
            {test.data.passScore}% or more to skip every lesson of this unit; those kana still come
            back in your reviews.
          </p>
          <Button type="button" variant="primary" onClick={() => setStarted(true)}>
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
