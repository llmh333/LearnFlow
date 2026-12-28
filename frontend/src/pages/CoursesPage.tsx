import { Link } from 'react-router-dom'
import { Alert, Flex, Spin, Tag } from 'antd'
import { RightOutlined } from '@ant-design/icons'
import { useCourses } from '@/hooks/useCurriculum'
import { coursePath } from '@/lib/learningPaths'

/** The learning path: every course in order, each opening its own page. */
export function CoursesPage() {
  const courses = useCourses()

  if (courses.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (courses.isError || !courses.data) {
    return <Alert type="error" showIcon message="Chưa tải được danh sách khoá học." />
  }

  return (
    <Flex vertical gap={16} className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">Khoá học</h1>
      {courses.data.map((course) => {
        const lessons = course.units.reduce((n, u) => n + u.lessons.length, 0)
        return (
          <Link key={course.key} to={coursePath(course.key)} aria-label={course.title}>
            <Flex
              align="center"
              justify="space-between"
              gap={12}
              className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-4 py-4 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900"
            >
              <Flex vertical gap={4}>
                <Flex align="center" gap={8}>
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                    {course.title}
                  </span>
                  {course.level && <Tag className="m-0">{course.level}</Tag>}
                </Flex>
                {course.description && (
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {course.description}
                  </span>
                )}
                <span className="text-xs font-semibold text-slate-400">
                  {course.units.length} chương · {lessons} bài
                </span>
              </Flex>
              <RightOutlined className="text-slate-400" />
            </Flex>
          </Link>
        )
      })}
    </Flex>
  )
}
