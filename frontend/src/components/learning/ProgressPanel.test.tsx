import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressPanel } from './ProgressPanel'
import { StudyLanguageContext, studyLanguageOf } from '@/hooks/useLanguages'
import type { LearnerProgress } from '@/types/domain'

const PROGRESS: LearnerProgress = {
  streak: { current: 4, studiedToday: true, freezeUsedThisWeek: false },
  goalMinutes: 10,
  lastWeek: Array.from({ length: 7 }, (_, i) => ({
    date: `2026-12-0${i + 3}`,
    minutes: i * 2,
    studied: i > 2,
  })),
  courses: [{ key: 'ja.course.kana', title: 'Bảng chữ Kana', lessonsDone: 10, lessonsTotal: 40 }],
  items: [
    { target: 'KANA', byMastery: { LEARNING: 3, FAMILIAR: 20, MASTERED: 26 } },
    { target: 'WORD', byMastery: { LEARNING: 6, FAMILIAR: 0, MASTERED: 0 } },
    { target: 'HAN_CHARACTER', byMastery: {} },
  ],
  canDo: [
    {
      courseTitle: 'Bảng chữ Kana',
      unitKey: 'ja.kana.u01',
      unitTitle: 'Hiragana cơ bản',
      statements: ['Đọc và viết được 46 chữ Hiragana cơ bản.'],
    },
  ],
  skills: [
    { skill: 'SPEAKING', score: 45, count: 3 },
    { skill: 'LISTENING', score: 80, count: 10 },
    { skill: 'READING', score: null, count: 0 },
    { skill: 'WRITING', score: 100, count: 1 },
  ],
  memory: { correct: 18, answers: 24, rate: 75 },
}

describe('ProgressPanel', () => {
  it('shows the streak, course progress, known items and can-do statements', () => {
    render(<ProgressPanel progress={PROGRESS} />)

    expect(screen.getByText('4 ngày liên tiếp')).toBeInTheDocument()
    expect(screen.getByText('10/40 bài')).toBeInTheDocument()
    expect(screen.getByText('46')).toBeInTheDocument()
    expect(screen.getByText('Kana đã nhớ')).toBeInTheDocument()
    expect(screen.getByText('Đọc và viết được 46 chữ Hiragana cơ bản.')).toBeInTheDocument()
  })

  it('shows each skill score and the skills not practised yet', () => {
    render(<ProgressPanel progress={PROGRESS} />)

    expect(screen.getByText('45%')).toBeInTheDocument()
    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText('Chưa luyện')).toBeInTheDocument()
  })

  it('shows how often reviews were remembered, apart from the skills (D54)', () => {
    render(<ProgressPanel progress={PROGRESS} />)

    expect(screen.getByText('Nhớ 18 / 24 lần')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
  })

  it('says when there is no review to measure memory', () => {
    render(
      <ProgressPanel progress={{ ...PROGRESS, memory: { correct: 0, answers: 0, rate: null } }} />,
    )

    expect(screen.getByText('Bạn chưa ôn lần nào.')).toBeInTheDocument()
  })

  it('invites to finish a unit when there is no can-do yet', () => {
    render(<ProgressPanel progress={{ ...PROGRESS, canDo: [] }} />)

    expect(screen.getByText(/Học xong một chương để xem bạn làm được gì\./)).toBeInTheDocument()
  })

  it('counts only words in English: it has no kana or characters', () => {
    render(
      <StudyLanguageContext.Provider value={studyLanguageOf('en')}>
        <ProgressPanel progress={PROGRESS} />
      </StudyLanguageContext.Provider>,
    )
    expect(screen.getByText('Từ đã nhớ')).toBeInTheDocument()
    expect(screen.queryByText('Kana đã nhớ')).not.toBeInTheDocument()
    expect(screen.queryByText('Chữ Hán đã nhớ')).not.toBeInTheDocument()
  })
})
