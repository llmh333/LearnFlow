import type { CourseProgress } from '@/types/domain'

export interface FinishedUnit {
  key: string
  title: string
  courseTitle: string
}

/** Units whose lessons are all done (completed or tested out), in course order (D67). */
export function finishedUnits(courses: CourseProgress[]): FinishedUnit[] {
  return courses.flatMap((course) =>
    course.units
      .filter(
        (u) =>
          u.lessons.length > 0 &&
          u.lessons.every((l) => l.state === 'COMPLETED' || l.state === 'TESTED_OUT'),
      )
      .map((u) => ({ key: u.key, title: u.title, courseTitle: course.title })),
  )
}
