import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ShadowingExercise } from './ShadowingExercise'
import type { SentenceItem } from '@/types/domain'

let supported = true
let heard: Promise<string[]> = Promise.resolve([])
vi.mock('@/lib/speechRecognition', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/speechRecognition')>()),
  isRecognitionSupported: () => supported,
  listenOnce: () => ({ result: heard, cancel: () => {} }),
}))

const SENTENCE: SentenceItem = {
  id: 1,
  key: 's1',
  text: '私は学生です。',
  reading: 'わたしはがくせいです。',
  furigana: '私[わたし]は学生[がくせい]です。',
  translationVi: 'Tôi là sinh viên.',
}

beforeEach(() => {
  supported = true
  localStorage.clear()
})

describe('ShadowingExercise', () => {
  it('asks about the microphone once, then scores what was heard', async () => {
    heard = Promise.resolve(['わたしはがくせです', '私は学生です'])
    const onDone = vi.fn()
    render(<ShadowingExercise sentence={SENTENCE} onDone={onDone} />)

    fireEvent.click(screen.getByRole('button', { name: 'Nói' }))
    expect(
      await screen.findByText(
        /Trình duyệt đổi giọng nói của bạn thành chữ để chấm phát âm\. Với Chrome, âm thanh được gửi tới Google để nhận dạng\. LearnFlow không ghi âm và không lưu giọng nói của bạn\./,
      ),
    ).toBeInTheDocument()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tôi hiểu' }))
    })

    expect(await screen.findByText('Rất tốt! · khớp 100%')).toBeInTheDocument()
    expect(localStorage.getItem('learnflow.micConsent')).toBe('yes')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(onDone).toHaveBeenCalledWith(100)
  })

  it('lets the learner rate themself without speech recognition', () => {
    supported = false
    const onDone = vi.fn()
    render(<ShadowingExercise sentence={SENTENCE} onDone={onDone} />)

    expect(screen.queryByRole('button', { name: 'Nói' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Gần được' }))
    expect(onDone).toHaveBeenCalledWith(65)
  })

  it('falls back to rating yourself when the mic is blocked', async () => {
    localStorage.setItem('learnflow.micConsent', 'yes')
    heard = Promise.reject('not-allowed')
    heard.catch(() => {})
    render(<ShadowingExercise sentence={SENTENCE} onDone={vi.fn()} />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Nói' }))
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Micro đang bị chặn')
    expect(screen.getByRole('button', { name: 'Tôi nói tốt' })).toBeInTheDocument()
  })
})
