import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Checkbox, Flex, Spin } from 'antd'
import { ApiError } from '@/api/client'
import { ProNotice } from '@/components/billing/ProNotice'
import { Button } from '@/components/ui/Button'
import { UnitTestRunner, type PartResult } from '@/components/learning/UnitTestRunner'
import { useCourseTest, useTestOutCourse } from '@/hooks/useLearning'
import { KANA_COURSE_KEY } from '@/lib/kanaQuiz'
import { buildCourseTest, courseTestScore } from '@/lib/unitTest'

/**
 * Placement test of a whole course (D32, D114), Kana by default: a few questions per ability. With
 * no ability under half and enough right in all, the course is skipped; either way the learner
 * continues on Today and sees which part to work on.
 */
export function PlacementTestPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const courseKey = params.get('course') ?? KANA_COURSE_KEY
  const isKana = courseKey === KANA_COURSE_KEY
  const test = useCourseTest(courseKey)
  const testOut = useTestOutCourse()
  const [silent, setSilent] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [done, setDone] = useState<{ parts: PartResult[]; seconds: number } | null>(null)
  const sections = useMemo(
    () => (test.data ? buildCourseTest(test.data, { sound: !silent }) : []),
    [test.data, silent],
  )

  if (test.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }

  const save = (finished: { parts: PartResult[]; seconds: number }) =>
    testOut.mutate({
      courseKey,
      score: courseTestScore(finished.parts, test.data?.passScore ?? 100),
      durationSeconds: finished.seconds,
    })

  const result = testOut.data
  const weak = done?.parts.filter((p) => p.correct * 5 < p.total * 4).map((p) => p.label) ?? []
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        {isKana ? 'Kiểm tra Kana' : `Kiểm tra ${test.data?.title ?? 'trình độ'}`}
      </h1>
      {test.isError || !test.data || (sections.length === 0 && !silent) ? (
        <>
          {test.error instanceof ApiError && test.error.status === 403 ? (
            <ProNotice />
          ) : (
            <Alert type="info" showIcon message="Bài kiểm tra hiện chưa mở được." />
          )}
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
                : 'Tốt lắm, bạn bỏ qua các bài đã kiểm tra và học phần tiếp theo.'
              : isKana
                ? 'Mình bắt đầu từ khoá Kana nhé. Phần đã biết bạn sẽ qua rất nhanh.'
                : 'Mình bắt đầu từ đầu nhé. Chương nào đã biết, bạn làm bài kiểm tra của chương đó để bỏ qua.'}
          </p>
          <ul className="w-full text-base text-slate-700 dark:text-slate-200">
            {done?.parts.map((p) => (
              <li key={p.label} className="py-1">
                <Flex justify="space-between">
                  <span>{p.label}</span>
                  <b>
                    {p.correct}/{p.total}
                  </b>
                </Flex>
              </li>
            ))}
          </ul>
          {silent && (
            <p className="text-center text-sm text-slate-600 dark:text-slate-300">
              Bạn đã tắt phần Nghe nên kết quả này chưa nói gì về khả năng nghe.
            </p>
          )}
          {!result.passed && weak.length > 0 && (
            <p className="text-center text-base text-slate-600 dark:text-slate-300">
              Phần nên học kỹ: {weak.join(', ')}.
            </p>
          )}
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate('/today', { replace: true })}
          >
            Về trang Hôm nay
          </Button>
        </Flex>
      ) : done ? (
        testOut.isError ? (
          <>
            <Alert type="error" showIcon message="Chưa lưu được kết quả." />
            <Button type="button" variant="primary" onClick={() => save(done)}>
              Lưu lại
            </Button>
          </>
        ) : (
          <Flex justify="center" className="py-8">
            <Spin />
          </Flex>
        )
      ) : startedAt !== null ? (
        <UnitTestRunner
          sections={sections}
          onFinish={(parts) => {
            const finished = { parts, seconds: Math.round((Date.now() - startedAt) / 1000) }
            setDone(finished)
            save(finished)
          }}
        />
      ) : (
        <Flex vertical gap={16} className="text-slate-600 dark:text-slate-300">
          <p>
            Đúng từ {test.data.passScore}% và không phần nào dưới một nửa là bạn bỏ qua được khoá
            này. Chưa đạt cũng không sao: bạn sẽ biết phần nào cần học kỹ.
          </p>
          <ul className="list-disc pl-5">
            {sections.map((s) => (
              <li key={s.label}>
                {s.label}: {s.questions.length} câu
              </li>
            ))}
          </ul>
          <Checkbox checked={silent} onChange={(e) => setSilent(e.target.checked)}>
            Mình không nghe được lúc này, bỏ phần Nghe
          </Checkbox>
          <Button
            type="button"
            variant="primary"
            disabled={sections.length === 0}
            onClick={() => setStartedAt(Date.now())}
          >
            Bắt đầu kiểm tra
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate('/today')}>
            Để sau
          </Button>
        </Flex>
      )}
    </Flex>
  )
}
