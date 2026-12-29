import { KANA_COURSE_KEY } from './kanaQuiz'

/** Route of a lesson (D28: one player for every course). */
export function lessonPath(lessonKey: string): string {
  return `/lessons/${encodeURIComponent(lessonKey)}`
}

/** Route of a course page; the Kana course lives on /kana next to the kana chart. */
export function coursePath(courseKey: string): string {
  return courseKey === KANA_COURSE_KEY ? '/kana' : `/courses/${encodeURIComponent(courseKey)}`
}

export function unitTestPath(courseKey: string, unitKey: string): string {
  return `/courses/${encodeURIComponent(courseKey)}/units/${encodeURIComponent(unitKey)}/test`
}

export function unitTaskPath(courseKey: string, unitKey: string): string {
  return `/courses/${encodeURIComponent(courseKey)}/units/${encodeURIComponent(unitKey)}/task`
}
