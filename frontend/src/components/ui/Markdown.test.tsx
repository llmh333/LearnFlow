import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from './Markdown'

const html = (source: string) => {
  const { container } = render(<Markdown>{source}</Markdown>)
  return container
}

describe('Markdown', () => {
  it('formats emphasis, also right next to Japanese and Chinese text and punctuation', () => {
    const c = html('**「は」**は topic, 我是去年**来**这里的, *since* and `が`')
    expect([...c.querySelectorAll('strong')].map((e) => e.textContent)).toEqual(['「は」', '来'])
    expect(c.querySelector('em')).toHaveTextContent('since')
    expect(c.querySelector('code')).toHaveTextContent('が')
    expect(c.textContent).toBe('「は」は topic, 我是去年来这里的, since and が')
  })

  it.each(['I ___ to school', 'I __ go __ now', '2 * 3 * 4', '*He go is wrong', 'snake_case_name'])(
    'leaves %s as it is',
    (text) => {
      expect(html(text).textContent).toBe(text)
    },
  )

  it('nests lists and keeps the numbering across blank lines', () => {
    const c = html('1. **One:**\n   - a\n   - b\n\n2. Two\n\nText\n\n3. Three')
    const lists = c.querySelectorAll('ol')
    expect(lists).toHaveLength(2)
    expect(lists[0].children).toHaveLength(2)
    expect(lists[0].children[0].querySelectorAll('ul > li')).toHaveLength(2)
    expect(lists[1]).toHaveAttribute('start', '3')
  })

  it('shows headings, quotes, rules, code blocks and line breaks', () => {
    const c = html('### Title\nline 1\nline 2\n\n> note\n\n---\n\n```\n**raw**\n```')
    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument()
    expect(c.querySelector('p')?.textContent).toBe('line 1\nline 2')
    expect(c.querySelector('blockquote')).toHaveTextContent('note')
    expect(c.querySelector('hr')).toBeInTheDocument()
    expect(c.querySelector('pre')).toHaveTextContent('**raw**')
  })

  it('shows a table', () => {
    html('| Trợ từ | Dùng |\n|---|:--:|\n| **は** | chủ đề<br>đã biết |')
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2)
    expect(within(table).getByText('は').tagName).toBe('STRONG')
    expect(table).not.toHaveTextContent('<br>')
  })

  it('never turns HTML or script links into markup', () => {
    const c = html('<img src=x onerror=alert(1)> [x](javascript:alert(1)) [ok](https://a.vn)')
    expect(c.querySelector('img')).toBeNull()
    expect(c.querySelectorAll('a')).toHaveLength(1)
  })

  it('does not hang or drop text on an unfinished streamed reply', () => {
    expect(html('1. **Từ m').textContent).toBe('**Từ m')
    expect(html('```\ncode').textContent).toBe('code')
  })
})
