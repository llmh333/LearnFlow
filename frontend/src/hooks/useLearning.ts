import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as learningApi from '@/api/learning'
import { reviewKeys } from '@/hooks/useReviews'
import type { KanaScript, SkillAttempt } from '@/types/domain'

export const learningKeys = {
  all: ['learning'] as const,
  course: (courseKey: string) => [...learningKeys.all, 'course', courseKey] as const,
  lesson: (lessonKey: string) => [...learningKeys.all, 'lesson', lessonKey] as const,
  unitTest: (courseKey: string, unitKey: string) =>
    [...learningKeys.all, 'unit-test', courseKey, unitKey] as const,
  kana: (script: KanaScript) => [...learningKeys.all, 'kana', script] as const,
  courseTest: (courseKey: string) => [...learningKeys.all, 'course-test', courseKey] as const,
  today: () => [...learningKeys.all, 'today'] as const,
  progress: () => [...learningKeys.all, 'progress'] as const,
}

export function useToday() {
  return useQuery({ queryKey: learningKeys.today(), queryFn: learningApi.fetchToday })
}

export function useLearnerProgress() {
  return useQuery({ queryKey: learningKeys.progress(), queryFn: learningApi.fetchProgress })
}

export function useCourseTest(courseKey: string) {
  return useQuery({
    queryKey: learningKeys.courseTest(courseKey),
    queryFn: () => learningApi.fetchCourseTest(courseKey),
    retry: false,
  })
}

export function useCourseProgress(courseKey: string) {
  return useQuery({
    queryKey: learningKeys.course(courseKey),
    queryFn: () => learningApi.fetchCourseProgress(courseKey),
  })
}

export function useLesson(lessonKey: string) {
  return useQuery({
    queryKey: learningKeys.lesson(lessonKey),
    queryFn: () => learningApi.fetchLesson(lessonKey),
    retry: false,
  })
}

export function useUnitTest(courseKey: string, unitKey: string) {
  return useQuery({
    queryKey: learningKeys.unitTest(courseKey, unitKey),
    queryFn: () => learningApi.fetchUnitTest(courseKey, unitKey),
    retry: false,
  })
}

export function useKanaChart(script: KanaScript) {
  return useQuery({
    queryKey: learningKeys.kana(script),
    queryFn: () => learningApi.fetchKanaChart(script),
  })
}

/** Finishing a lesson or a placement test changes progress, the chart and what is due. */
function useInvalidateLearning() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: learningKeys.all }),
      queryClient.invalidateQueries({ queryKey: reviewKeys.all }),
    ])
}

export function useCompleteLesson() {
  const invalidate = useInvalidateLearning()
  return useMutation({
    mutationFn: ({
      lessonKey,
      score,
      durationSeconds,
    }: {
      lessonKey: string
      score: number
      durationSeconds?: number
    }) => learningApi.completeLesson(lessonKey, score, durationSeconds),
    onSuccess: invalidate,
  })
}

/** Stores skill exercises; scores and today's practice step change (D49, D52). */
export function useCreateSkillAttempts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (attempts: SkillAttempt[]) => learningApi.createSkillAttempts(attempts),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: learningKeys.today() }),
        queryClient.invalidateQueries({ queryKey: learningKeys.progress() }),
      ]),
  })
}

export function useTestOutUnit() {
  const invalidate = useInvalidateLearning()
  return useMutation({
    mutationFn: ({
      courseKey,
      unitKey,
      score,
      durationSeconds,
    }: {
      courseKey: string
      unitKey: string
      score: number
      durationSeconds?: number
    }) => learningApi.testOutUnit(courseKey, unitKey, score, durationSeconds),
    onSuccess: invalidate,
  })
}

export function useTestOutCourse() {
  const invalidate = useInvalidateLearning()
  return useMutation({
    mutationFn: ({
      courseKey,
      score,
      durationSeconds,
    }: {
      courseKey: string
      score: number
      durationSeconds?: number
    }) => learningApi.testOutCourse(courseKey, score, durationSeconds),
    onSuccess: invalidate,
  })
}
