import { apiFetch } from './client'
import type { Exam, ExamAnswers, ExamAttempt, ExamSummary } from '@/types/domain'

export function fetchExams(): Promise<ExamSummary[]> {
  return apiFetch<ExamSummary[]>('/exams')
}

/** 403 when the exam needs Pro. */
export function fetchExam(key: string): Promise<Exam> {
  return apiFetch<Exam>(`/exams/${encodeURIComponent(key)}`)
}

export function createExamAttempt(key: string, answers: ExamAnswers): Promise<ExamAttempt> {
  return apiFetch<ExamAttempt>(`/exams/${encodeURIComponent(key)}/attempts`, {
    method: 'POST',
    body: JSON.stringify(answers),
  })
}
