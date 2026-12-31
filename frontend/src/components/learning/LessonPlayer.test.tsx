import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LessonPlayer } from './LessonPlayer'
import type { Kana, LessonDetail, WordItem } from '@/types/domain'

vi.mock('@/hooks/useDictionary', () => ({
  useLookup: () => ({ data: undefined, isLoading: false, isError: false }),
}))
vi.mock('@/hooks/useReviews', () => ({
  useAddWordToReview: () => ({ mutate: vi.fn(), isPending: false }),
}))

let playedAll = 0
let canSpeak = true
vi.mock('@/lib/speech', async (original) => ({
  ...(await original<typeof import('@/lib/speech')>()),
  isSpeechSupported: () => canSpeak,
  speak: () => Promise.resolve('no-voice'),
  speakAll: (_: string[], __: string, handlers: { onEnd: (result: string) => void }) => {
    playedAll++
    handlers.onEnd('no-voice')
    return () => {}
  },
}))

vi.mock('@/components/review/WordStrokeOrder', () => ({
  WordStrokeOrder: ({ word }: { word: string }) => <div>strokes of {word}</div>,
}))

function kana(id: number, character: string, romaji: string): Kana {
  return {
    id,
    key: `ja.kana.hira.${romaji}`,
    character,
    romaji,
    script: 'HIRAGANA',
    group: 'BASIC',
    row: 'ya',
    position: id,
  }
}

const KANA = [kana(1, 'や', 'ya'), kana(2, 'ゆ', 'yu'), kana(3, 'よ', 'yo')]

function lesson(partial: Partial<LessonDetail>): LessonDetail {
  return {
    key: 'l',
    title: 'Lesson',
    unitKey: 'u',
    courseKey: 'c',
    state: 'AVAILABLE',
    kana: [],
    words: [],
    characters: [],
    grammar: [],
    sentences: [],
    passage: null,
    grammarQuestions: [],
    ...partial,
  }
}

function word(id: number, written: string | null, reading: string, meaning: string): WordItem {
  return {
    id,
    key: `ja.word.${id}`,
    language: 'ja',
    written,
    reading,
    meaningsVi: [meaning],
    partOfSpeech: ['noun'],
    level: 'n5',
    note: id === 1 ? 'A pronunciation note.' : null,
  }
}

describe('LessonPlayer', () => {
  it('introduces each kana, quizzes all of them and reports the score', () => {
    const onComplete = vi.fn()
    render(<LessonPlayer lesson={lesson({ kana: KANA })} onComplete={onComplete} />)

    expect(screen.getByText('strokes of や')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu luyện' }))

    // Answer every question correctly: the shown kana tells which romaji is right.
    for (let i = 0; i < KANA.length; i++) {
      const shown = KANA.find((k) => screen.queryAllByText(k.character).length > 0)!
      fireEvent.click(screen.getByRole('button', { name: shown.romaji }))
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    }

    expect(screen.getByText('Điểm: 100%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu và học tiếp' }))
    expect(onComplete).toHaveBeenCalledWith(100)
  })

  it('suggests a second go instead of celebrating a low score', () => {
    const onComplete = vi.fn()
    render(<LessonPlayer lesson={lesson({ kana: KANA })} onComplete={onComplete} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu luyện' }))
    for (let i = 0; i < KANA.length; i++) {
      const shown = KANA.find((k) => screen.queryAllByText(k.character).length > 0)!
      const wrong = KANA.find((k) => k !== shown)!
      fireEvent.click(screen.getByRole('button', { name: wrong.romaji }))
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    }

    expect(screen.getByText('Bài này còn khó với bạn')).toBeInTheDocument()
    expect(screen.queryByText('Xong bài học!')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Học lại bài này' }))
    expect(screen.getByText('strokes of や')).toBeInTheDocument()
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('teaches words with furigana and notes, then quizzes their meanings', () => {
    const words = [
      word(1, '切手', 'きって', 'tem'),
      word(2, '切符', 'きっぷ', 'vé'),
      word(3, null, 'ちょっと', 'một chút'),
    ]
    const onComplete = vi.fn()
    render(<LessonPlayer lesson={lesson({ words })} onComplete={onComplete} />)

    expect(screen.getByText('Từ mới 1 / 3')).toBeInTheDocument()
    expect(screen.getByText('きって')).toBeInTheDocument()
    expect(screen.getByText('A pronunciation note.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu luyện' }))

    for (let i = 0; i < words.length; i++) {
      expect(screen.getByText('Chọn nghĩa đúng')).toBeInTheDocument()
      const shown = words.find((w) => screen.queryAllByText(w.written ?? w.reading).length > 0)!
      fireEvent.click(screen.getByRole('button', { name: shown.meaningsVi[0] }))
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    }

    fireEvent.click(screen.getByRole('button', { name: 'Lưu và học tiếp' }))
    expect(onComplete).toHaveBeenCalledWith(100)
  })

  it('scores an assessment by its skill parts and reports each part, skipped or not', () => {
    const sentence = (id: number, text: string, reading: string, translationVi: string) => ({
      id,
      key: `s${id}`,
      text,
      reading,
      furigana: null,
      translationVi,
    })
    const onSkillAttempts = vi.fn()
    const onComplete = vi.fn()
    render(
      <LessonPlayer
        lesson={lesson({
          key: 'ja.n5.u01.l01',
          passage: {
            key: 'p',
            kind: 'DIALOGUE',
            title: 'Chào nhau',
            gist: ['Chào hỏi', 'Mua sắm'],
            question: null,
            answers: [],
            lines: [
              {
                speaker: 'Mai',
                sentence: sentence(1, 'こんにちは。', 'こんにちは。', 'Xin chào.'),
              },
              {
                speaker: 'Tanaka',
                sentence: sentence(2, 'さようなら。', 'さようなら。', 'Tạm biệt.'),
              },
            ],
          },
        })}
        onComplete={onComplete}
        onSkillAttempts={onSkillAttempts}
      />,
    )

    expect(screen.getByText('1/3 · Nghe')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }))
    expect(screen.getByText('2/3 · Đọc')).toBeInTheDocument()
    expect(screen.getByText('Chào nhau')).toBeInTheDocument()
    // Its questions ask what it means, so the translation is not there to read from.
    expect(screen.queryByText('Xin chào.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }))
    expect(screen.getByText('3/3 · Nói')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }))

    expect(onSkillAttempts).toHaveBeenCalledTimes(3)
    expect(onSkillAttempts.mock.calls[0][0]).toEqual([
      expect.objectContaining({ skill: 'LISTENING', lessonKey: 'ja.n5.u01.l01', score: null }),
      expect.objectContaining({ skill: 'LISTENING', score: null }),
    ])
    // Only its lines have an id to report: not the passage, nor the questions about all of it.
    expect(onSkillAttempts.mock.calls[1][0]).toHaveLength(2)
    // Every skill has its own line in the result.
    expect(screen.getAllByText('Đã bỏ qua')).toHaveLength(3)
    expect(screen.queryByText(/Nên luyện thêm/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu và học tiếp' }))
    expect(onComplete).toHaveBeenCalledWith(0)
  })

  /** An assessment with one passage to hear, two questions about it. */
  const heardAssessment = () =>
    lesson({
      passage: {
        key: 'p',
        kind: 'LISTENING',
        title: 'Thông báo',
        gist: ['Báo giờ tàu', 'Báo giá vé'],
        question: 'Tàu chạy lúc nào?',
        answers: ['Buổi sáng', 'Buổi tối'],
        lines: [
          {
            speaker: null,
            sentence: {
              id: 1,
              key: 's1',
              text: 'でんしゃがきます。',
              reading: 'でんしゃがきます。',
              furigana: null,
              translationVi: 'Tàu đến.',
            },
          },
        ],
      },
    })
  const skipRest = () => {
    for (let skip = screen.queryByText('Bỏ qua'); skip; skip = screen.queryByText('Bỏ qua')) {
      fireEvent.click(skip)
    }
  }

  it('counts what is skipped halfway through an assessment part as zero', () => {
    render(<LessonPlayer lesson={heardAssessment()} onComplete={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Báo giờ tàu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    skipRest()
    const listening = screen.getByText(/^Nghe/).closest('li')!
    expect(listening).not.toHaveTextContent('100%')
    expect(listening).not.toHaveTextContent('Đã bỏ qua')
  })

  it('plays a passage once, not again for its second question', () => {
    playedAll = 0
    render(<LessonPlayer lesson={heardAssessment()} onComplete={vi.fn()} />)
    expect(playedAll).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Báo giờ tàu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(screen.getByText(/Tàu chạy lúc nào/)).toBeInTheDocument()
    expect(playedAll).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Nghe cả đoạn' }))
    expect(playedAll).toBe(2)
  })

  it('says why a passage makes no sound', () => {
    render(<LessonPlayer lesson={heardAssessment()} onComplete={vi.fn()} />)
    expect(screen.getByText(/chưa có giọng đọc/)).toBeInTheDocument()
  })

  it('leaves listening out of the score when the browser cannot speak', () => {
    canSpeak = false
    try {
      render(<LessonPlayer lesson={heardAssessment()} onComplete={vi.fn()} />)
      expect(screen.getByText(/không tính điểm nghe/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Báo giờ tàu' }))
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
      skipRest()
      expect(screen.getByText(/^Nghe/).closest('li')).toHaveTextContent('Chưa đo được')
    } finally {
      canSpeak = true
    }
  })
})
