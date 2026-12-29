import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PassageReader } from './PassageReader'
import type { LookupResult, Passage } from '@/types/domain'

const lookups: [string, number][] = []
let result: LookupResult | undefined
vi.mock('@/hooks/useDictionary', () => ({
  useLookup: (_lang: string, text: string, offset: number | null) => {
    if (offset !== null) lookups.push([text, offset])
    return { data: offset === null ? undefined : result, isLoading: false, isError: false }
  },
}))
let studyCode = 'ja'
vi.mock('@/hooks/useLanguages', () => ({ useStudyLanguage: () => ({ code: studyCode }) }))
const addWord = vi.fn()
vi.mock('@/hooks/useReviews', () => ({
  useAddWordToReview: () => ({
    mutate: addWord,
    isPending: false,
    isError: false,
    data: undefined,
  }),
}))

const PASSAGE: Passage = {
  key: 'p',
  kind: 'DIALOGUE',
  title: 'Trong lớp học',
  gist: [],
  question: null,
  answers: [],
  lines: [
    {
      speaker: 'Mai',
      sentence: {
        id: 1,
        key: 's1',
        text: 'それは辞書です。',
        reading: 'それはじしょです。',
        furigana: 'それは辞書[じしょ]です。',
        translationVi: 'Đó là từ điển.',
      },
    },
    {
      speaker: 'Tanaka',
      sentence: {
        id: 2,
        key: 's2',
        text: 'はい、そうです。',
        reading: 'はい、そうです。',
        furigana: null,
        translationVi: 'Vâng, đúng vậy.',
      },
    },
  ],
}

describe('PassageReader', () => {
  it('shows speakers, furigana and translations, each switchable', () => {
    const { container } = render(<PassageReader passage={PASSAGE} />)
    expect(screen.getByText('Mai')).toBeInTheDocument()
    expect(container.querySelector('rt')?.textContent).toBe('じしょ')
    expect(screen.getByText('Đó là từ điển.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('switch', { name: 'Furigana' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Bản dịch' }))
    expect(container.querySelector('rt')).toBeNull()
    expect(screen.queryByText('Đó là từ điển.')).not.toBeInTheDocument()
  })

  it('starts without furigana for a review lesson, until asked for', () => {
    const { container } = render(<PassageReader passage={PASSAGE} startPlain />)
    expect(container.querySelector('rt')).toBeNull()
    fireEvent.click(screen.getByRole('switch', { name: 'Furigana' }))
    expect(container.querySelector('rt')?.textContent).toBe('じしょ')
  })

  it('labels the reading switch Pinyin for Chinese and hides the Pinyin with it', () => {
    studyCode = 'zh'
    try {
      const zh: Passage = {
        ...PASSAGE,
        lines: [
          {
            speaker: null,
            sentence: {
              ...PASSAGE.lines[0].sentence,
              text: '你好！',
              reading: 'Nǐ hǎo!',
              furigana: null,
            },
          },
        ],
      }
      const { container } = render(<PassageReader passage={zh} />)
      expect(container.querySelector('rt')?.textContent).toBe('Nǐ hǎo!')

      fireEvent.click(screen.getByRole('switch', { name: 'Pinyin' }))
      expect(container.querySelector('rt')).toBeNull()
    } finally {
      studyCode = 'ja'
    }
  })

  it('looks up the tapped word and adds it to the reviews', async () => {
    result = {
      start: 3,
      end: 5,
      word: {
        id: 42,
        written: '辞書',
        reading: 'じしょ',
        meaningsVi: ['từ điển'],
        partOfSpeech: [],
        level: 'N5',
      },
    }
    render(<PassageReader passage={PASSAGE} />)

    fireEvent.click(screen.getByText('書'))
    expect(lookups).toContainEqual(['それは辞書です。', 4])
    expect(await screen.findByText('từ điển')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Thêm vào ôn tập' }))
    await waitFor(() => expect(addWord).toHaveBeenCalledWith(42))
  })

  it('says when a tapped character is not in the dictionary', async () => {
    result = { start: 0, end: 1, word: null }
    render(<PassageReader passage={PASSAGE} />)
    fireEvent.click(screen.getAllByText('そ')[0])
    expect(await screen.findByText(/chưa có trong từ điển/)).toBeInTheDocument()
  })
})
