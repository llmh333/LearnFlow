import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DictationExercise } from './DictationExercise'
import { StudyLanguageContext, studyLanguageOf } from '@/hooks/useLanguages'
import type { SentenceItem } from '@/types/domain'
import type { ReactElement } from 'react'

function renderIn(code: string, ui: ReactElement) {
  return render(
    <StudyLanguageContext.Provider value={studyLanguageOf(code)}>
      {ui}
    </StudyLanguageContext.Provider>,
  )
}

const speak = vi.fn().mockResolvedValue('ended')
vi.mock('@/lib/speech', () => ({
  speak: (...args: unknown[]) => speak(...args),
  isSpeechSupported: () => true,
}))

const SENTENCE: SentenceItem = {
  id: 1,
  key: 's1',
  text: 'これは何ですか。',
  reading: 'これはなんですか。',
  furigana: 'これは何[なん]ですか。',
  translationVi: 'Cái này là cái gì?',
}

describe('DictationExercise', () => {
  it('speaks once on show, then only when tapped', async () => {
    speak.mockClear()
    renderIn('ja', <DictationExercise sentence={SENTENCE} onDone={vi.fn()} />)
    expect(speak).toHaveBeenCalledExactlyOnceWith('これは何ですか。', 'ja')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Nghe câu' }))
    })
    expect(speak).toHaveBeenCalledTimes(2)
  })

  it('plays the sentence at the chosen speed', async () => {
    renderIn('ja', <DictationExercise sentence={SENTENCE} onDone={vi.fn()} />)
    fireEvent.click(screen.getByText('Chậm'))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Nghe câu' }))
    })
    expect(speak).toHaveBeenCalledWith(
      'これは何ですか。',
      'ja',
      expect.objectContaining({ pace: 'slow' }),
    )
  })

  it('accepts romaji typed by ear', () => {
    const onDone = vi.fn()
    render(<DictationExercise sentence={SENTENCE} onDone={onDone} />)
    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), {
      target: { value: 'korewa nandesuka' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi!')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(onDone).toHaveBeenCalledWith(true)
  })

  it('shows the sentence and its reading when wrong', () => {
    render(<DictationExercise sentence={SENTENCE} onDone={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: 'sore' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    expect(screen.getByRole('status')).toHaveTextContent('これは何ですか。 (これはなんですか。)')
  })

  it('in English, takes the words typed by ear whatever the case or punctuation', async () => {
    const onDone = vi.fn()
    const english: SentenceItem = {
      id: 2,
      key: 'en.s2',
      text: "I don't know.",
      reading: null,
      furigana: null,
      translationVi: 'Tôi không biết.',
    }
    renderIn('en', <DictationExercise sentence={english} onDone={onDone} />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Nghe câu' }))
    })
    expect(speak).toHaveBeenLastCalledWith(
      "I don't know.",
      'en',
      expect.objectContaining({ pace: 'normal' }),
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Câu trả lời của bạn' }), {
      target: { value: 'i do not know' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(onDone).toHaveBeenCalledWith(true)
  })

  it('in Chinese, takes the Pinyin with tone numbers', () => {
    const onDone = vi.fn()
    const chinese: SentenceItem = {
      id: 3,
      key: 'zh.s3',
      text: '你好！',
      reading: 'Nǐ hǎo!',
      furigana: null,
      translationVi: 'Xin chào!',
    }
    renderIn('zh', <DictationExercise sentence={chinese} onDone={onDone} />)

    fireEvent.change(screen.getByRole('textbox', { name: 'Câu trả lời của bạn' }), {
      target: { value: 'ni3 hao3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(onDone).toHaveBeenCalledWith(true)
  })
})
