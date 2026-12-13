import { apiFetch } from './client'
import type { Course } from '@/types/domain'

export function fetchCourses(): Promise<Course[]> {
  return apiFetch<Course[]>('/curriculum/courses')
}
