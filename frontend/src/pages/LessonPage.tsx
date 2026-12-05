import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin, message } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { ApiError } from '@/api/client'
import { LessonPlayer } from '@/components/learning/LessonPlayer'
import { useCompleteLesson, useLesson } from '@/hooks/useLearning'

function BackLink() {
  return (
    <Link to="/kana" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
      <ArrowLeftOutlined /> Back to Kana
    </Link>
  )
}

/** Plays one lesson full screen and saves the result. */
export function LessonPage() {
  const { lessonKey = '' } = useParams()
  const navigate = useNavigate()
  const lesson = useLesson(lessonKey)
  const complete = useCompleteLesson()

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

  const limitError =
    complete.error instanceof ApiError && complete.error.status === 409 ? complete.error : null

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <BackLink />
      <h1 lang="ja" className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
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
        kana={lesson.data.kana}
        saving={complete.isPending}
        onComplete={(score) =>
          complete.mutate(
            { lessonKey, score },
            {
              onSuccess: (result) => {
                if (result.newCards > 0) {
                  message.success(`${result.newCards} new kana added to your reviews`)
                }
                navigate('/kana')
              },
            },
          )
        }
      />
    </Flex>
  )
}
