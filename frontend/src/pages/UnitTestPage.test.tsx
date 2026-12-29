import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import * as learningApi from '@/api/learning'
import { UnitTestPage } from './UnitTestPage'
import type { UnitTest } from '@/types/domain'

vi.mock('@/api/learning')
const api = vi.mocked(learningApi)

const TEST: UnitTest = {
  courseKey: 'c1',
  unitKey: 'u1',
  title: 'Đồ ăn',
  passScore: 80,
  lessons: [
    {
      key: 'l1',
      title: 'Bài 1',
      unitKey: 'u1',
      courseKey: 'c1',
      kana: [],
      words: [
        {
          id: 1,
          key: 'en.word.bread',
          language: 'en',
          written: 'bread',
          reading: '/bred/',
          meaningsVi: ['bánh mì'],
          partOfSpeech: ['noun'],
          level: 'a1',
          note: null,
        },
      ],
      characters: [],
      grammar: [],
      sentences: [],
      passage: null,
    },
  ],
  grammarQuestions: [],
}

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/courses/c1/units/u1/test']}>
        <Routes>
          <Route path="/courses/:courseKey/units/:unitKey/test" element={<UnitTestPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function answer(text: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu kiểm tra' }))
  fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
  fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
}

describe('UnitTestPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.fetchUnitTest.mockResolvedValue(TEST)
  })

  it('shows the result after passing and does not ask for the closed test again', async () => {
    api.testOutUnit.mockResolvedValue({
      passed: true,
      passScore: 80,
      testedOutLessonKeys: ['l1'],
      nextLessonKey: null,
    })
    renderPage()
    await answer('Bread')

    expect(await screen.findByText('Đạt rồi! Bạn bỏ qua được 1 bài.')).toBeInTheDocument()
    expect(screen.getByText('1/1')).toBeInTheDocument()
    expect(api.fetchUnitTest).toHaveBeenCalledTimes(1)
  })

  it('shows how each part went after failing', async () => {
    api.testOutUnit.mockResolvedValue({
      passed: false,
      passScore: 80,
      testedOutLessonKeys: [],
      nextLessonKey: 'l1',
    })
    renderPage()
    await answer('rice')

    expect(await screen.findByText('Chưa đạt: cần 80% để bỏ qua chương này.')).toBeInTheDocument()
    expect(screen.getByText('0/1')).toBeInTheDocument()
  })

  it('says so when the unit is closed', async () => {
    api.fetchUnitTest.mockRejectedValue(new ApiError(409, 'Unit is locked or already done: u1'))
    renderPage()
    expect(await screen.findByText(/Chương này đã học xong/)).toBeInTheDocument()
  })
})
