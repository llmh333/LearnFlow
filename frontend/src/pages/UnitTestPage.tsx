import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Checkbox, Flex, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { ApiError } from '@/api/client'
import { ProNotice } from '@/components/billing/ProNotice'
import { Button } from '@/components/ui/Button'
import { UnitTestRunner, type PartResult } from '@/components/learning/UnitTestRunner'
import { useTestOutUnit, useUnitTest } from '@/hooks/useLearning'
import { coursePath } from '@/lib/learningPaths'
import { buildUnitTest, unitTestScore } from '@/lib/unitTest'

/** Placement test: pass it to skip a whole unit of any course (D113). */
export function UnitTestPage() {
  const { courseKey = '', unitKey = '' } = useParams()
  const navigate = useNavigate()
  const test = useUnitTest(courseKey, unitKey)
  const testOut = useTestOutUnit()
  const [silent, setSilent] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [done, setDone] = useState<{ parts: PartResult[]; seconds: number } | null>(null)
  const sections = useMemo(
    () => (test.data ? buildUnitTest(test.data, { sound: !silent }) : []),
    [test.data, silent],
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
  if (test.isError || !test.data) {
    const status = test.error instanceof ApiError ? test.error.status : null
    const closed = status === 409
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-xl px-4 py-6">
        {back}
        {status === 403 ? (
          <ProNotice />
        ) : (
          <Alert
            type={closed ? 'info' : 'error'}
            showIcon
            message={
              closed
                ? 'Chương này đã học xong, hoặc chưa mở vì bạn chưa xong chương trước.'
                : 'Chưa tải được bài kiểm tra. Bạn thử lại nhé.'
            }
          />
        )}
      </Flex>
    )
  }

  const save = (finished: { parts: PartResult[]; seconds: number }) =>
    testOut.mutate({
      courseKey,
      unitKey,
      score: unitTestScore(finished.parts),
      durationSeconds: finished.seconds,
    })

  const { passScore, title } = test.data
  const result = testOut.data
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      {back}
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        Kiểm tra: {title}
      </h1>
      {done && result ? (
        <Flex vertical gap={16} align="center" role="status">
          <span className="text-6xl" aria-hidden>
            {result.passed ? '🏆' : '💪'}
          </span>
          <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
            {result.passed
              ? `Đạt rồi! Bạn bỏ qua được ${result.testedOutLessonKeys.length} bài.`
              : `Chưa đạt: cần ${result.passScore}% để bỏ qua chương này.`}
          </p>
          <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
            Điểm của bạn: {unitTestScore(done.parts)}%
          </p>
          <ul className="w-full text-base text-slate-700 dark:text-slate-200">
            {done.parts.map((p) => (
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
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate(coursePath(courseKey))}
          >
            Về khoá học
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
            Bài kiểm tra lấy câu hỏi từ mọi bài trong chương, có cả câu phải tự viết. Điểm tính theo
            từng phần, nên phần nào yếu cũng kéo điểm xuống. Đạt từ {passScore}% là bạn bỏ qua được
            chương này.
          </p>
          <ul className="list-disc pl-5">
            {sections.map((s) => (
              <li key={s.label}>
                {s.label}: {s.questions.length} câu
              </li>
            ))}
          </ul>
          {(silent || sections.some((s) => s.label === 'Nghe')) && (
            <Checkbox checked={silent} onChange={(e) => setSilent(e.target.checked)}>
              Mình không nghe được lúc này, bỏ phần Nghe
            </Checkbox>
          )}
          <Button
            type="button"
            variant="primary"
            disabled={sections.length === 0}
            onClick={() => setStartedAt(Date.now())}
          >
            Bắt đầu kiểm tra
          </Button>
        </Flex>
      )}
    </Flex>
  )
}
