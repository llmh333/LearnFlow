import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { CourseUnits } from '@/components/learning/CourseUnits'
import { useCourseProgress } from '@/hooks/useLearning'
import { lessonPath } from '@/lib/learningPaths'

/** One course: continue where you are, or open any unlocked lesson (D28). */
export function CoursePage() {
  const { courseKey = '' } = useParams()
  const navigate = useNavigate()
  const course = useCourseProgress(courseKey)

  if (course.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (course.isError || !course.data) {
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-2xl px-4 py-6">
        <Link
          to="/courses"
          className="flex items-center gap-2 text-sm font-semibold text-slate-500"
        >
          <ArrowLeftOutlined /> All courses
        </Link>
        <Alert type="error" showIcon message="Could not load this course." />
      </Flex>
    )
  }

  const { nextLessonKey } = course.data
  return (
    <Flex vertical gap={24} className="mx-auto w-full max-w-2xl px-4 py-6">
      <Link to="/courses" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
        <ArrowLeftOutlined /> All courses
      </Link>
      <Flex vertical gap={4}>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
          {course.data.title}
        </h1>
        {course.data.description && (
          <p className="text-sm text-slate-500 dark:text-slate-400">{course.data.description}</p>
        )}
      </Flex>
      {nextLessonKey ? (
        <Button
          type="button"
          variant="primary"
          className="w-full"
          onClick={() => navigate(lessonPath(nextLessonKey))}
        >
          Continue learning
        </Button>
      ) : (
        <Alert type="success" showIcon message="You finished every lesson of this course." />
      )}
      <CourseUnits course={course.data} />
    </Flex>
  )
}
