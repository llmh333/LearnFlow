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
        {isKana ? 'Kiểm tra Kana' : `Kiểm tra ${test.data?.title ?? 'trình độ'}`}
      </h1>
      {test.isError || questions.length === 0 ? (
        <>
          <Alert type="info" showIcon message="Bài kiểm tra hiện chưa mở được." />
          <Button type="button" variant="primary" onClick={() => navigate('/today')}>
            Về trang Hôm nay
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
                ? 'Tốt lắm, bạn bỏ qua khoá Kana và vào thẳng N5.'
                : 'Tốt lắm, bạn bỏ qua khoá này và học khoá tiếp theo.'
              : isKana
                ? 'Mình bắt đầu từ khoá Kana nhé. Phần đã biết bạn sẽ qua rất nhanh.'
                : 'Mình bắt đầu từ đầu nhé. Phần đã biết bạn sẽ qua rất nhanh.'}
          </p>
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate('/today', { replace: true })}
          >
            Về trang Hôm nay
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
        <Alert type="error" showIcon message="Chưa lưu được kết quả. Bạn thử lại nhé." />
      )}
    </Flex>
  )
}
