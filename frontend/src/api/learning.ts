import { apiFetch } from './client'
import type {
  GrammarBookItem,
  GrammarPointDetail,
  CompleteLessonResult,
  CourseTest,
  LearnerProgress,
  TodayPlan,
  CourseProgress,
  KanaProgress,
  KanaScript,
  LessonDetail,
  SkillAttempt,
  TestOutResult,
  UnitTask,
  UnitTest,
} from '@/types/domain'

const enc = encodeURIComponent

export function fetchCourseProgress(courseKey: string): Promise<CourseProgress> {
  return apiFetch<CourseProgress>(`/learning/courses/${enc(courseKey)}`)
}

export function fetchLesson(lessonKey: string): Promise<LessonDetail> {
  return apiFetch<LessonDetail>(`/learning/lessons/${enc(lessonKey)}`)
}

/** `durationSeconds`: how long the lesson took, for minutes studied (D29). */
export function completeLesson(
  lessonKey: string,
  score: number,
  durationSeconds?: number,
): Promise<CompleteLessonResult> {
  return apiFetch<CompleteLessonResult>(`/learning/lessons/${enc(lessonKey)}/complete`, {
    method: 'POST',
    body: JSON.stringify({ score, durationSeconds }),
  })
}

export function fetchUnitTest(courseKey: string, unitKey: string): Promise<UnitTest> {
  return apiFetch<UnitTest>(`/learning/courses/${enc(courseKey)}/units/${enc(unitKey)}/test`)
}

export function fetchUnitTask(courseKey: string, unitKey: string): Promise<UnitTask> {
  return apiFetch<UnitTask>(`/learning/courses/${enc(courseKey)}/units/${enc(unitKey)}/task`)
}

export function testOutUnit(
  courseKey: string,
  unitKey: string,
  score: number,
  durationSeconds?: number,
): Promise<TestOutResult> {
  return apiFetch<TestOutResult>(
    `/learning/courses/${enc(courseKey)}/units/${enc(unitKey)}/test-out`,
    { method: 'POST', body: JSON.stringify({ score, durationSeconds }) },
  )
}

export function fetchCourseTest(courseKey: string): Promise<CourseTest> {
  return apiFetch<CourseTest>(`/learning/courses/${enc(courseKey)}/test`)
}

/** Placement test for a whole course (D32): passing skips every unfinished lesson. */
export function testOutCourse(
  courseKey: string,
  score: number,
  durationSeconds?: number,
): Promise<TestOutResult> {
  return apiFetch<TestOutResult>(`/learning/courses/${enc(courseKey)}/test-out`, {
    method: 'POST',
    body: JSON.stringify({ score, durationSeconds }),
  })
}

export function fetchToday(): Promise<TodayPlan> {
  return apiFetch<TodayPlan>('/learning/today')
}

export function fetchProgress(): Promise<LearnerProgress> {
  return apiFetch<LearnerProgress>('/learning/progress')
}

/** Exercises of a finished lesson part or practice session (D49). */
export function createSkillAttempts(attempts: SkillAttempt[]): Promise<void> {
  return apiFetch<void>('/learning/skill-attempts', {
    method: 'POST',
    body: JSON.stringify({ attempts }),
  })
}

export function fetchKanaChart(script: KanaScript): Promise<KanaProgress[]> {
  return apiFetch<KanaProgress[]>(`/learning/kana?script=${script.toLowerCase()}`)
}

/** The grammar book (D64): every grammar point of the courses with the learner's state. */
export function fetchGrammarBook(): Promise<GrammarBookItem[]> {
  return apiFetch('/learning/grammar')
}

export function fetchGrammarPoint(key: string): Promise<GrammarPointDetail> {
  return apiFetch(`/learning/grammar/${encodeURIComponent(key)}`)
}
