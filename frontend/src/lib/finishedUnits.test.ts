import { describe, expect, it } from 'vitest'
import { finishedUnits } from './finishedUnits'
import type { CourseProgress, LessonState } from '@/types/domain'

function course(units: { key: string; states: LessonState[] }[]): CourseProgress {
  return {
    key: 'ja.course.n5',
    title: 'N5',
    description: null,
    nextLessonKey: null,
    units: units.map((u) => ({
      key: u.key,
      title: `Unit ${u.key}`,
      description: null,
      canDo: [],
      canTestOut: false,
      lessons: u.states.map((state, i) => ({
        key: `${u.key}.l${i}`,
        title: 'Lesson',
        itemCount: 1,
        state,
        score: null,
      })),
    })),
  }
}

describe('finishedUnits', () => {
  it('keeps only units whose lessons are all completed or tested out', () => {
    const units = finishedUnits([
      course([
        { key: 'u1', states: ['COMPLETED', 'TESTED_OUT'] },
        { key: 'u2', states: ['COMPLETED', 'AVAILABLE'] },
        { key: 'u3', states: [] },
      ]),
    ])
    expect(units).toEqual([{ key: 'u1', title: 'Unit u1', courseTitle: 'N5' }])
  })
})
