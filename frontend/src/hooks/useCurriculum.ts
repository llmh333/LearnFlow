import { useQuery } from '@tanstack/react-query'
import * as curriculumApi from '@/api/curriculum'

export const curriculumKeys = {
  all: ['curriculum'] as const,
  courses: () => [...curriculumKeys.all, 'courses'] as const,
}

export function useCourses() {
  return useQuery({
    queryKey: curriculumKeys.courses(),
    queryFn: curriculumApi.fetchCourses,
  })
}
