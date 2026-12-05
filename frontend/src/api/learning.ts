import { apiFetch } from './client'
import type {
  CompleteLessonResult,
  CourseProgress,
  KanaProgress,
  KanaScript,
  LessonDetail,
  TestOutResult,
  UnitTest,
} from '@/types/domain'

const enc = encodeURIComponent

export function fetchCourseProgress(courseKey: string): Promise<CourseProgress> {
  return apiFetch<CourseProgress>(`/learning/courses/${enc(courseKey)}`)
}

export function fetchLesson(lessonKey: string): Promise<LessonDetail> {
  return apiFetch<LessonDetail>(`/learning/lessons/${enc(lessonKey)}`)
}

export function completeLesson(lessonKey: string, score: number): Promise<CompleteLessonResult> {
  return apiFetch<CompleteLessonResult>(`/learning/lessons/${enc(lessonKey)}/complete`, {
    method: 'POST',
    body: JSON.stringify({ score }),
  })
}

export function fetchUnitTest(courseKey: string, unitKey: string): Promise<UnitTest> {
  return apiFetch<UnitTest>(`/learning/courses/${enc(courseKey)}/units/${enc(unitKey)}/test`)
}

export function testOutUnit(
  courseKey: string,
  unitKey: string,
  score: number,
): Promise<TestOutResult> {
  return apiFetch<TestOutResult>(
    `/learning/courses/${enc(courseKey)}/units/${enc(unitKey)}/test-out`,
    { method: 'POST', body: JSON.stringify({ score }) },
  )
}

export function fetchKanaChart(script: KanaScript): Promise<KanaProgress[]> {
  return apiFetch<KanaProgress[]>(`/learning/kana?script=${script.toLowerCase()}`)
}
