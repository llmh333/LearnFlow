import { useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin, message } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { ApiError } from '@/api/client'
import { LessonPlayer } from '@/components/learning/LessonPlayer'
import { useCompleteLesson, useCreateSkillAttempts, useLesson } from '@/hooks/useLearning'
import { coursePath } from '@/lib/learningPaths'

function BackLink({ courseKey }: { courseKey?: string }) {
  return (
    <Link
      to={courseKey ? coursePath(courseKey) : '/courses'}
      className="flex items-center gap-2 text-sm font-semibold text-slate-500"
    >
      <ArrowLeftOutlined /> Back to the course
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
    const locked = lesson.error instanceof ApiError && lesson.error.status === 409
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-xl px-4 py-6">
        <BackLink />
        <Alert
          type={locked ? 'info' : 'error'}
          showIcon
          message={
            locked
              ? 'This lesson is locked. Finish the lesson before it first.'
              : 'Could not load this lesson.'
          }
        />
      </Flex>
    )
  }

  const { courseKey } = lesson.data
  const limitError =
    complete.error instanceof ApiError && complete.error.status === 409 ? complete.error : null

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
          message="You reached today's limit of new items."
          description="Your lesson was not saved. Review what you learned and come back tomorrow, or raise the limit in your profile."
        />
      )}
      {complete.error && !limitError && (
        <Alert type="error" showIcon message="Could not save the lesson. Please try again." />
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
                  message.success(`${result.newCards} new items added to your reviews`)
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
