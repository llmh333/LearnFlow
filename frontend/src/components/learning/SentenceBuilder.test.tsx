import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SentenceBuilder } from './SentenceBuilder'
import type { SentenceItem } from '@/types/domain'

const SENTENCE: SentenceItem = {
  id: 1,
  key: 's1',
  text: '私は学生です。',
  reading: 'わたしはがくせいです。',
  furigana: null,
  translationVi: 'Tôi là sinh viên.',
}

function renderBuilder(onDone = vi.fn()) {
  render(
    <SentenceBuilder
      sentence={SENTENCE}
      pieces={['です', '私は', '学生']}
      answer={['私は', '学生', 'です']}
      onDone={onDone}
    />,
  )
  return onDone
}

function tap(piece: string) {
  fireEvent.click(within(screen.getByLabelText('Các mảnh')).getByRole('button', { name: piece }))
}

describe('SentenceBuilder', () => {
  it('checks the pieces in the order they were placed', () => {
    const onDone = renderBuilder()
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled()

    tap('私は')
    tap('学生')
    tap('です')
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))

    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi!')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(onDone).toHaveBeenCalledWith(true)
  })

  it('takes a placed piece back and shows the sentence when wrong', () => {
    const onDone = renderBuilder()
    tap('学生')
    fireEvent.click(
      within(screen.getByLabelText('Câu của bạn')).getByRole('button', { name: '学生' }),
    )
    tap('です')
    tap('私は')
    tap('学生')
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))

    expect(screen.getByRole('status')).toHaveTextContent('私は学生です。')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(onDone).toHaveBeenCalledWith(false)
  })
})
