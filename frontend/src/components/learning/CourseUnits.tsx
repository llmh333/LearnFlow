import { Link, useNavigate } from 'react-router-dom'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Flex, Tag } from 'antd'
import { CheckOutlined, LockOutlined, PlayCircleFilled } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { lessonPath, unitTaskPath, unitTestPath } from '@/lib/learningPaths'
import { cn } from '@/lib/cn'
import type { CourseProgress, LessonProgressItem, LessonState } from '@/types/domain'

const STATE_TAGS: Record<LessonState, { color: string; label: string }> = {
  LOCKED: { color: 'default', label: 'Chưa mở' },
  PRO: { color: 'gold', label: 'Gói Pro' },
  AVAILABLE: { color: 'processing', label: 'Học được' },
  COMPLETED: { color: 'success', label: 'Xong' },
  TESTED_OUT: { color: 'success', label: 'Đã bỏ qua' },
}

function LessonRow({ lesson }: { lesson: LessonProgressItem }) {
  const study = useStudyLanguage()
  const locked = lesson.state === 'LOCKED' || lesson.state === 'PRO'
  const tag = STATE_TAGS[lesson.state]
  const body = (
    <Flex
      align="center"
      justify="space-between"
      gap={12}
      className={cn(
        'rounded-2xl border-2 border-b-4 px-4 py-3',
        locked
          ? 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
      )}
    >
      <Flex align="center" gap={10}>
        {locked ? (
          <LockOutlined />
        ) : lesson.state === 'AVAILABLE' ? (
          <PlayCircleFilled className="text-sky-500" />
        ) : (
          <CheckOutlined className="text-lime-600" />
        )}
        <span lang={study.code || undefined} className="font-bold">
          {lesson.title}
        </span>
      </Flex>
      <Flex align="center" gap={6}>
        {lesson.score !== null && (
          <span className="text-xs font-semibold text-slate-500">{lesson.score}%</span>
        )}
        <Tag color={tag.color} className="m-0">
          {tag.label}
        </Tag>
      </Flex>
    </Flex>
  )
  if (locked) {
    return (
      <div
        aria-disabled="true"
        aria-label={`${lesson.title} (${lesson.state === 'PRO' ? 'thuộc gói Pro' : 'chưa mở'})`}
      >
        {body}
      </div>
    )
  }
  return (
    <Link to={lessonPath(lesson.key)} aria-label={lesson.title}>
      {body}
    </Link>
  )
}

/** A course's units with every lesson's state, links to open lessons and the unit tests. */
export function CourseUnits({ course }: { course: CourseProgress }) {
  const navigate = useNavigate()
  return (
    <Flex vertical gap={20}>
      {course.units.map((unit) => (
        <Flex key={unit.key} vertical gap={8}>
          <Flex align="center" justify="space-between" gap={8} wrap>
            <Flex vertical>
              <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                {unit.title}
              </h2>
              {unit.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400">{unit.description}</p>
              )}
            </Flex>
            {unit.canTestOut && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(unitTestPath(course.key, unit.key))}
              >
                Biết rồi? Làm bài kiểm tra để bỏ qua
              </Button>
            )}
          </Flex>
          {unit.lessons.map((lesson) => (
            <LessonRow key={lesson.key} lesson={lesson} />
          ))}
          {unit.lessons.every((l) => l.state === 'COMPLETED' || l.state === 'TESTED_OUT') && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate(unitTaskPath(course.key, unit.key))}
            >
              Nhiệm vụ cuối chương
            </Button>
          )}
        </Flex>
      ))}
    </Flex>
  )
}
