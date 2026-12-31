import { useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin, message } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { ApiError } from '@/api/client'
import { ProNotice } from '@/components/billing/ProNotice'
import { LessonPlayer } from '@/components/learning/LessonPlayer'
import { useCompleteLesson, useCreateSkillAttempts, useLesson } from '@/hooks/useLearning'
import { coursePath } from '@/lib/learningPaths'

function BackLink({ courseKey }: { courseKey?: string }) {
  return (
    <Link
      to={courseKey ? coursePath(courseKey) : '/courses'}
      className="flex items-center gap-2 text-sm font-semibold text-slate-500"
    >
      <ArrowLeftOutlined /> Về khoá học
    </Link>
  )
}

/** Plays one lesson of any course full screen and saves the result (D28). */
export function LessonPage() {
  const study = useStudyLanguage()
  const { lessonKey = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const fromToday = (location.state as { from?: string } | null)?.from === 'today'
  const [startedAt] = useState(() => Date.now())
  const lesson = useLesson(lessonKey)
  const complete = useCompleteLesson()
  // Skill scores are a bonus to the lesson (D49): a failed save is not worth stopping the learner.
  const skillAttempts = useCreateSkillAttempts()

  if (lesson.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (lesson.isError || !lesson.data) {
    const status = lesson.error instanceof ApiError ? lesson.error.status : null
    const locked = status === 409
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-xl px-4 py-6">
        <BackLink />
        {status === 403 ? (
          <ProNotice />
        ) : (
          <Alert
            type={locked ? 'info' : 'error'}
            showIcon
            message={
              locked ? 'Bài này chưa mở. Bạn học xong bài trước nhé.' : 'Chưa tải được bài học này.'
            }
          />
        )}
      </Flex>
    )
  }

  const { courseKey } = lesson.data
  const limitError =
    complete.error instanceof ApiError && complete.error.status === 409 ? complete.error : null
  // The plan ended while the lesson was open.
  const proEnded = complete.error instanceof ApiError && complete.error.status === 403

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <BackLink courseKey={lesson.data.courseKey} />
      <h1
        lang={study.code || undefined}
        className="text-xl font-extrabold text-slate-800 dark:text-slate-100"
      >
        {lesson.data.title}
      </h1>
      {limitError && (
        <Alert
          type="warning"
          showIcon
          message="Bạn đã học đủ số mục mới của hôm nay."
          description="Bài này chưa được lưu. Bạn ôn lại rồi mai học tiếp, hoặc tăng giới hạn trong Cài đặt học tập."
        />
      )}
      {proEnded && <ProNotice />}
      {complete.error && !limitError && !proEnded && (
        <Alert type="error" showIcon message="Chưa lưu được bài học. Bạn thử lại nhé." />
      )}
      <LessonPlayer
        lesson={lesson.data}
        saving={complete.isPending}
        onSkillAttempts={(attempts) => skillAttempts.mutate(attempts)}
        onComplete={(score) =>
          complete.mutate(
            {
              lessonKey,
              score,
              durationSeconds: Math.round((Date.now() - startedAt) / 1000),
            },
            {
              onSuccess: (result) => {
                if (result.newCards > 0) {
                  message.success(`Đã thêm ${result.newCards} mục mới vào phần ôn tập`)
                }
                navigate(fromToday ? '/today' : coursePath(courseKey))
              },
            },
          )
        }
      />
    </Flex>
  )
}
