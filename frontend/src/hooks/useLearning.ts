import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as learningApi from '@/api/learning'
import { reviewKeys } from '@/hooks/useReviews'
import type { KanaScript } from '@/types/domain'

export const learningKeys = {
  all: ['learning'] as const,
  course: (courseKey: string) => [...learningKeys.all, 'course', courseKey] as const,
  lesson: (lessonKey: string) => [...learningKeys.all, 'lesson', lessonKey] as const,
  unitTest: (courseKey: string, unitKey: string) =>
    [...learningKeys.all, 'unit-test', courseKey, unitKey] as const,
  kana: (script: KanaScript) => [...learningKeys.all, 'kana', script] as const,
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
    mutationFn: ({ lessonKey, score }: { lessonKey: string; score: number }) =>
      learningApi.completeLesson(lessonKey, score),
    onSuccess: invalidate,
  })
}

export function useTestOutUnit() {
  const invalidate = useInvalidateLearning()
  return useMutation({
    mutationFn: ({
      courseKey,
      unitKey,
      score,
    }: {
      courseKey: string
      unitKey: string
      score: number
    }) => learningApi.testOutUnit(courseKey, unitKey, score),
    onSuccess: invalidate,
  })
}
