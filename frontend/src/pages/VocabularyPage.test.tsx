import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VocabularyPage } from './VocabularyPage'
import { fetchWordDetail } from '@/api/dictionary'
import { StudyLanguageProvider } from '@/hooks/useLanguages'

const MOCK_LEVELS = [
  { level: 'N5', name: 'JLPT N5', wordCount: 718 },
  { level: 'N4', name: 'JLPT N4', wordCount: 667 },
  { level: 'N3', name: 'JLPT N3', wordCount: 0 },
  { level: null, name: null, wordCount: 15 },
]

const MOCK_WORDS_PAGE = {
  content: [
    {
      id: 1,
      written: '学生',
      reading: 'がくせい',
      meaningsVi: ['học sinh', 'sinh viên'],
      partOfSpeech: ['n'],
      level: 'N5',
    },
    {
      id: 2,
      written: '先生',
      reading: 'せんせい',
      meaningsVi: ['thầy giáo', 'cô giáo'],
      partOfSpeech: ['n'],
      level: 'N5',
    },
    {
      id: 3,
      written: '案内する',
      reading: 'あんないする',
      meaningsVi: ['hướng dẫn', 'dẫn đường'],
      partOfSpeech: ['vs'],
      level: 'N4',
    },
  ],
  page: 0,
  size: 20,
  totalElements: 3,
  totalPages: 1,
}

const MOCK_WORD_DETAIL = {
  id: 1,
  written: '学生',
  reading: 'がくせい',
  meaningsVi: ['học sinh', 'sinh viên'],
  meaningsEn: ['student'],
  partOfSpeech: ['n'],
  level: 'N5',
  note: 'Thường dùng cho học sinh cấp 3 và sinh viên đại học.',
  examples: [
    {
      text: '私は大学の学生です。',
      reading: 'わたしはだいがくのがくせいです。',
      translationVi: 'Tôi là sinh viên đại học.',
    },
  ],
}

vi.mock('@/components/review/WordStrokeOrder', () => ({
  WordStrokeOrder: () => <div data-testid="word-stroke-order">Stroke Order Mock</div>,
}))

vi.mock('@/api/languages', () => ({
  fetchLanguages: vi.fn(() =>
    Promise.resolve([{ id: 1, code: 'ja', name: 'Tiếng Nhật', speechLocale: 'ja-JP' }]),
  ),
}))

let studyLanguage = 'ja'
vi.mock('@/api/account', () => ({
  fetchProfile: vi.fn(() => Promise.resolve({ studyLanguage })),
}))

vi.mock('@/api/dictionary', () => ({
  fetchLevelCounts: vi.fn(() => Promise.resolve(MOCK_LEVELS)),
  fetchWords: vi.fn(() => Promise.resolve(MOCK_WORDS_PAGE)),
  fetchWordDetail: vi.fn((id: number) => Promise.resolve({ ...MOCK_WORD_DETAIL, id })),
}))

function renderVocabularyPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/vocabulary']}>
        <Routes>
          <Route
            path="/vocabulary"
            element={
              <StudyLanguageProvider>
                <VocabularyPage />
              </StudyLanguageProvider>
            }
          />
          <Route path="/ai-tutor" element={<div>AI Tutor Playground</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('VocabularyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    studyLanguage = 'ja'
  })

  it('renders vocabulary studio header, level tabs from API and word cards', async () => {
    renderVocabularyPage()

    expect(await screen.findByText('Thư viện Từ vựng Tiếng Nhật')).toBeInTheDocument()
    expect(await screen.findByText('JLPT N5')).toBeInTheDocument()
    expect(screen.getByText('JLPT N4')).toBeInTheDocument()
    expect(screen.getByText('JLPT N3')).toBeInTheDocument()
    // null level is not rendered as tab
    expect(screen.queryByRole('radio', { name: /null/i })).not.toBeInTheDocument()

    expect(await screen.findByText('学生')).toBeInTheDocument()
    expect(screen.getByText('先生')).toBeInTheDocument()
    expect(screen.getByText('học sinh, sinh viên')).toBeInTheDocument()
    expect(screen.getAllByText('N5').length).toBeGreaterThan(0)
  })

  it('says the Japanese levels are our estimate and names parts of speech in Vietnamese', async () => {
    vi.mocked(fetchWordDetail).mockResolvedValueOnce({
      ...MOCK_WORD_DETAIL,
      partOfSpeech: ['noun'],
    })
    renderVocabularyPage()

    expect(await screen.findByText(/Cấp độ do LearnFlow ước lượng/)).toBeInTheDocument()
    fireEvent.click((await screen.findAllByText('学生'))[0])
    expect((await screen.findAllByText('Danh từ')).length).toBeGreaterThan(0)
    expect(screen.queryByText('noun')).not.toBeInTheDocument()
  })

  it('allows toggling between card view and table view', async () => {
    renderVocabularyPage()

    expect(await screen.findByText('学生')).toBeInTheDocument()

    // Click "Bảng tra"
    const tableViewBtn = screen.getByText('Bảng tra')
    fireEvent.click(tableViewBtn)

    // Table headers should appear
    expect(screen.getByText('Từ vựng (Chữ viết / Cách đọc)')).toBeInTheDocument()
    expect(screen.getByText('Ý nghĩa tiếng Việt')).toBeInTheDocument()
  })

  it('opens word detail modal when clicking a word card', async () => {
    renderVocabularyPage()

    const wordCard = await screen.findByText('学生')
    fireEvent.click(wordCard)

    // Modal opens and shows detail
    expect(await screen.findByText(/^Phiên âm:/)).toHaveTextContent('Phiên âm: がくせい')
    expect(
      screen.getByText('Thường dùng cho học sinh cấp 3 và sinh viên đại học.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Tôi là sinh viên đại học.')).toBeInTheDocument()
    expect(screen.queryByText(/Nguồn dữ liệu:/)).not.toBeInTheDocument()
  })

  it('triggers search and level filter with lang and level params', async () => {
    const { fetchWords } = await import('@/api/dictionary')
    renderVocabularyPage()

    const searchInput = await screen.findByPlaceholderText(/nhập chữ hán/i)
    fireEvent.change(searchInput, { target: { value: 'ngủ' } })
    fireEvent.keyDown(searchInput, { key: 'Enter', code: 'Enter' })

    await waitFor(() => {
      expect(fetchWords).toHaveBeenCalledWith(
        expect.objectContaining({
          lang: 'ja',
          q: 'ngủ',
        }),
      )
    })

    // Click N4 filter radio
    const n4Button = screen.getByRole('radio', { name: /JLPT N4/i })
    fireEvent.click(n4Button)

    await waitFor(() => {
      expect(fetchWords).toHaveBeenCalledWith(
        expect.objectContaining({
          lang: 'ja',
          level: 'N4',
        }),
      )
    })
  })

  it('shows empty state and does not call dictionary API when language is unsupported', async () => {
    const { fetchWords, fetchLevelCounts } = await import('@/api/dictionary')
    // A study language that was turned off again after the learner picked it.
    studyLanguage = 'en'

    renderVocabularyPage()

    expect(await screen.findByText('Từ điển cho ngôn ngữ này sắp có')).toBeInTheDocument()
    expect(fetchWords).not.toHaveBeenCalled()
    expect(fetchLevelCounts).not.toHaveBeenCalled()
  })
})
