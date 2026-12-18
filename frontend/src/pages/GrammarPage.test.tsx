import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { GrammarPage } from './GrammarPage'
import type { GrammarBookItem } from '@/types/domain'

const BOOK: GrammarBookItem[] = [
  {
    key: 'ja.grammar.wa-desu',
    pattern: 'N1 は N2 です',
    meaningVi: 'N1 là N2',
    level: 'N5',
    courseTitle: 'N5',
    unitKey: 'ja.n5.u01',
    unitTitle: 'Chào hỏi',
    mastery: 'FAMILIAR',
    openMistakes: 2,
  },
  {
    key: 'ja.grammar.mo',
    pattern: 'N も',
    meaningVi: 'N cũng',
    level: 'N5',
    courseTitle: 'N5',
    unitKey: 'ja.n5.u01',
    unitTitle: 'Chào hỏi',
    mastery: 'NOT_STARTED',
    openMistakes: 0,
  },
]

vi.mock('@/api/learning', () => ({ fetchGrammarBook: () => Promise.resolve(BOOK) }))

describe('GrammarPage', () => {
  it('lists grammar by unit with mastery and open mistakes, and searches', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <GrammarPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('N5 · Chào hỏi')).toBeInTheDocument()
    expect(screen.getByText('Familiar')).toBeInTheDocument()
    expect(screen.getByText('Not learned yet')).toBeInTheDocument()
    expect(screen.getByText('2 open mistakes')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /N1 は N2 です/ })).toHaveAttribute(
      'href',
      '/grammar/ja.grammar.wa-desu',
    )

    fireEvent.change(screen.getByLabelText('Search grammar'), { target: { value: 'cũng' } })
    expect(screen.queryByText('N1 は N2 です')).not.toBeInTheDocument()
    expect(screen.getByText('N も')).toBeInTheDocument()
  })
})
