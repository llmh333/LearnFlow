import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createExamAttempt, fetchExam, fetchExams } from '@/api/exams'
import { learningKeys } from './useLearning'
import type { Exam, ExamAnswers } from '@/types/domain'

export const examKeys = {
  all: ['exams'] as const,
  list: () => [...examKeys.all, 'list'] as const,
  detail: (key: string) => [...examKeys.all, 'detail', key] as const,
}

export function useExams() {
  return useQuery({ queryKey: examKeys.list(), queryFn: fetchExams })
}

/** One exam (D127); not refetched behind the learner's back while they take it. */
export function useExam(key: string) {
  return useQuery({
    queryKey: examKeys.detail(key),
    queryFn: () => fetchExam(key),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

/** Hands in an exam; its time counts as practice, so Today and progress change with it. */
export function useSubmitExam(key: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (answers: ExamAnswers) => createExamAttempt(key, answers),
    onSuccess: (attempt) => {
      queryClient.setQueryData<Exam>(
        examKeys.detail(key),
        (exam) => exam && { ...exam, attempts: [attempt, ...exam.attempts] },
      )
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: examKeys.list() }),
        queryClient.invalidateQueries({ queryKey: learningKeys.today() }),
        queryClient.invalidateQueries({ queryKey: learningKeys.progress() }),
      ])
    },
  })
}
