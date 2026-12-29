import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import * as learningApi from '@/api/learning'
import { reviewKeys } from '@/hooks/useReviews'
import { useCourses } from '@/hooks/useCurriculum'
import { finishedUnits } from '@/lib/finishedUnits'
import type { KanaScript, SkillAttempt } from '@/types/domain'

export const learningKeys = {
  all: ['learning'] as const,
  course: (courseKey: string) => [...learningKeys.all, 'course', courseKey] as const,
  lesson: (lessonKey: string) => [...learningKeys.all, 'lesson', lessonKey] as const,
  unitTest: (courseKey: string, unitKey: string) =>
    [...learningKeys.all, 'unit-test', courseKey, unitKey] as const,
  unitTask: (courseKey: string, unitKey: string) =>
    [...learningKeys.all, 'unit-task', courseKey, unitKey] as const,
  kana: (script: KanaScript) => [...learningKeys.all, 'kana', script] as const,
  courseTest: (courseKey: string) => [...learningKeys.all, 'course-test', courseKey] as const,
  today: () => [...learningKeys.all, 'today'] as const,
  progress: () => [...learningKeys.all, 'progress'] as const,
  grammar: () => [...learningKeys.all, 'grammar'] as const,
  grammarPoint: (key: string) => [...learningKeys.all, 'grammar', key] as const,
}

/**
 * A placement test stays as it is while it is on screen (a refetch would change its questions) and
 * is fetched again on the next visit.
 */
const TEST_QUERY = { retry: false, staleTime: Infinity, gcTime: 0 } as const

export function useGrammarBook() {
  return useQuery({ queryKey: learningKeys.grammar(), queryFn: learningApi.fetchGrammarBook })
}

export function useGrammarPoint(key: string) {
  return useQuery({
    queryKey: learningKeys.grammarPoint(key),
    queryFn: () => learningApi.fetchGrammarPoint(key),
    retry: false,
  })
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
    ...TEST_QUERY,
  })
}

export function useCourseProgress(courseKey: string) {
  return useQuery({
    queryKey: learningKeys.course(courseKey),
    queryFn: () => learningApi.fetchCourseProgress(courseKey),
  })
}

/** Units of a language the learner has finished (D67), for unit conversations with the AI. */
export function useFinishedUnits(languageCode: string) {
  const courses = useCourses()
  const keys = (courses.data ?? []).filter((c) => c.language === languageCode).map((c) => c.key)
  return useQueries({
    queries: keys.map((courseKey) => ({
      queryKey: learningKeys.course(courseKey),
      queryFn: () => learningApi.fetchCourseProgress(courseKey),
    })),
    combine: (results) => ({
      units: finishedUnits(results.flatMap((r) => (r.data ? [r.data] : []))),
      isLoading: courses.isLoading || results.some((r) => r.isLoading),
    }),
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
    ...TEST_QUERY,
  })
}

export function useUnitTask(courseKey: string, unitKey: string) {
  return useQuery({
    queryKey: learningKeys.unitTask(courseKey, unitKey),
    queryFn: () => learningApi.fetchUnitTask(courseKey, unitKey),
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
      queryClient.invalidateQueries({
        queryKey: learningKeys.all,
        // The test just passed is still on screen: asking for it again is a 409 (D113).
        predicate: ({ queryKey }) => queryKey[1] !== 'unit-test' && queryKey[1] !== 'course-test',
      }),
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
