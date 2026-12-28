import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TRIAL_KANA, takeTrialScore } from '@/lib/trialLesson'
import { TrialLessonPage } from './TrialLessonPage'

vi.mock('@/components/review/WordStrokeOrder', () => ({ WordStrokeOrder: () => null }))

function meetAllKana() {
  for (let i = 1; i < TRIAL_KANA.length; i++) {
    fireEvent.click(screen.getByRole('button', { name: 'Chữ tiếp theo' }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra xem nhớ chưa' }))
}

function answerAll(right: boolean) {
  for (let i = 0; i < TRIAL_KANA.length; i++) {
    const kana = TRIAL_KANA.find((k) => screen.queryByText(k.character))!
    const options = TRIAL_KANA.map((k) => screen.queryByRole('button', { name: k.romaji })).filter(
      (b) => b !== null,
    )
    fireEvent.click(options.find((b) => (b.textContent === kana.romaji) === right)!)
    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[buttons.length - 1])
  }
}

describe('TrialLessonPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    render(
      <MemoryRouter>
        <TrialLessonPage />
      </MemoryRouter>,
    )
  })

  it('keeps the score of a good round for sign-up', () => {
    meetAllKana()
    answerAll(true)
    expect(screen.getByRole('heading', { name: /đọc đúng 5\/5 chữ/ })).toBeInTheDocument()
    expect(takeTrialScore()).toBe(100)
    expect(takeTrialScore()).toBeNull()
  })

  it('offers another round first after a weak one', () => {
    meetAllKana()
    answerAll(false)
    expect(screen.getByRole('heading', { name: /Mới đúng 0\/5 chữ/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Học lại 5 chữ này' }))
    expect(screen.getByText('Chữ 1 / 5')).toBeInTheDocument()
  })
})
