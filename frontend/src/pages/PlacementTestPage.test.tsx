import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PlacementTestPage } from './PlacementTestPage'
import type { Kana } from '@/types/domain'

const api = vi.hoisted(() => ({ fetchCourseTest: vi.fn(), testOutCourse: vi.fn() }))
vi.mock('@/api/learning', () => api)

const ROMAJI = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku']
const KANA = [...'あいうえおかきく'].map((character, i): Kana => ({
  id: i,
  key: character,
  character,
  romaji: ROMAJI[i],
  script: 'HIRAGANA',
  group: 'BASIC',
  row: 'a',
  position: i,
}))

describe('PlacementTestPage', () => {
  it('fails a learner who can read kana but not write it, and says what to study', async () => {
    api.fetchCourseTest.mockResolvedValue({
      courseKey: 'ja.course.kana',
      title: 'Kana',
      passScore: 80,
      lessons: [
        {
          key: 'l1',
          title: 'L1',
          unitKey: 'u1',
          courseKey: 'ja.course.kana',
          kana: KANA,
          words: [],
          characters: [],
          grammar: [],
          sentences: [],
          passage: null,
        },
      ],
      grammarQuestions: [],
    })
    api.testOutCourse.mockResolvedValue({
      passed: false,
      passScore: 80,
      testedOutLessonKeys: [],
      nextLessonKey: 'l1',
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <PlacementTestPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu kiểm tra' }))
    for (let i = 0; i < KANA.length; i++) {
      const shown = KANA.find((k) => screen.queryByText(k.character))!
      fireEvent.click(screen.getByRole('button', { name: shown.romaji }))
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    }
    for (let i = 0; i < KANA.length; i++) {
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'ん' } })
      fireEvent.click(screen.getByRole('button', { name: /Kiểm tra|Trả lời/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    }

    expect(await screen.findByText('Phần nên học kỹ: Viết.')).toBeInTheDocument()
    expect(api.testOutCourse).toHaveBeenCalledWith('ja.course.kana', 50, expect.any(Number))
  })
})
