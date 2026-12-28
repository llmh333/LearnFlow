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
      <ArrowLeftOutlined /> Về khoá học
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
        <Alert type="info" showIcon message="Bài kiểm tra này hiện chưa mở được." />
      </Flex>
    )
  }

  const result = testOut.data
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      {back}
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        Kiểm tra: {test.data.title}
      </h1>
      {result ? (
        <Flex vertical gap={16} align="center" role="status">
          <span className="text-6xl" aria-hidden>
            {result.passed ? '🏆' : '💪'}
          </span>
          <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
            {result.passed
              ? `Đạt rồi! Bạn bỏ qua được ${result.testedOutLessonKeys.length} bài.`
              : `Chưa đạt: cần ${result.passScore}% để bỏ qua chương này.`}
          </p>
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate(coursePath(courseKey))}
          >
            Về khoá học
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
            Trả lời {Math.min(MAX_QUESTIONS, questions.length)} câu. Đạt từ {test.data.passScore}%
            là bạn bỏ qua được cả chương này; những gì chương dạy vẫn quay lại trong phần ôn tập.
          </p>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setStartedAt(Date.now())
              setStarted(true)
            }}
          >
            Bắt đầu kiểm tra
          </Button>
        </Flex>
      )}
      {testOut.isError && (
        <Alert type="error" showIcon message="Chưa lưu được kết quả. Bạn thử lại nhé." />
      )}
    </Flex>
  )
}
