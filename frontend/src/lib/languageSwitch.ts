import { coursePath } from './learningPaths'

/** Pages about one course, lesson or test, which no other language has. */
const COURSE_PAGE = /^\/(kana|placement|lessons|courses\/.)/

export function isCoursePage(pathname: string): boolean {
  return COURSE_PAGE.test(pathname)
}

/**
 * The page to show after the study language changed: the same one, or the closest page that exists
 * in the new language. Query strings are dropped, since they name units and sources of the old one.
 *
 * @param courseKey the learner's current course in the new language; only needed on a course page
 */
export function pageAfterSwitch(pathname: string, courseKey: string | null = null): string {
  if (isCoursePage(pathname)) return courseKey ? coursePath(courseKey) : '/courses'
  if (pathname.startsWith('/practice/roleplay/')) return '/practice/roleplay'
  if (pathname.startsWith('/exams/')) return '/practice'
  if (pathname.startsWith('/grammar/')) return '/grammar'
  return pathname
}
