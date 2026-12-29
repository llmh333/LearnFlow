import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { message } from 'antd'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PronounceButton } from './PronounceButton'
import type { SpeechResult } from '@/lib/speech'

const speak = vi.fn<(...args: unknown[]) => Promise<SpeechResult>>()
const supported = vi.fn(() => true)
vi.mock('@/lib/speech', () => ({
  speak: (...args: unknown[]) => speak(...args),
  isSpeechSupported: () => supported(),
}))

describe('PronounceButton', () => {
  beforeEach(() => {
    speak.mockReset().mockResolvedValue('ended')
    supported.mockReturnValue(true)
  })

  // The toast has its own React root: left alone, it may still render after jsdom is gone.
  afterEach(async () => {
    await act(async () => {
      message.destroy()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  })

  it('speaks at the normal pace, slower on the next tap, then normal again', async () => {
    render(<PronounceButton word="achieve" languageCode="en" />)

    fireEvent.click(screen.getByRole('button', { name: 'Nghe phát âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Nghe phát âm chậm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Nghe phát âm' }))

    await waitFor(() => expect(speak).toHaveBeenCalledTimes(3))
    expect(speak.mock.calls.map((c) => (c[2] as { pace: string }).pace)).toEqual([
      'normal',
      'slow',
      'normal',
    ])
    expect(speak.mock.calls[0].slice(0, 2)).toEqual(['achieve', 'en'])
  })

  it('says when the browser has no voice for the language', async () => {
    speak.mockResolvedValue('no-voice')
    render(<PronounceButton word="你好" languageCode="zh" />)
    fireEvent.click(screen.getByRole('button', { name: 'Nghe phát âm' }))
    expect(await screen.findByText(/chưa có giọng đọc tiếng Trung/)).toBeInTheDocument()
  })

  it('renders nothing when speech synthesis is unsupported', () => {
    supported.mockReturnValue(false)
    render(<PronounceButton word="achieve" languageCode="en" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
