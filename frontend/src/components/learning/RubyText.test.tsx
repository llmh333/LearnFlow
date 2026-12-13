import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { RubyText } from './RubyText'

describe('RubyText', () => {
  it('puts each reading over its own kanji run', () => {
    const { container } = render(
      <RubyText text="私は学生です。" furigana="私[わたし]は学生[がくせい]です。" />,
    )
    expect([...container.querySelectorAll('rt')].map((rt) => rt.textContent)).toEqual([
      'わたし',
      'がくせい',
    ])
    expect(container.textContent).toContain('は')
  })

  it('hides the readings when furigana is switched off', () => {
    const { container } = render(
      <RubyText text="学生です。" furigana="学生[がくせい]です。" showFurigana={false} />,
    )
    expect(container.querySelector('rt')).toBeNull()
    expect(container.textContent).toBe('学生です。')
  })

  it('keeps a word reading over the whole word', () => {
    const { container } = render(<RubyText text="学生" reading="がくせい" />)
    expect(container.querySelector('rt')?.textContent).toBe('がくせい')
  })

  it('reports the offset of a tapped character', () => {
    const onCharClick = vi.fn()
    render(
      <RubyText
        text="私は学生です。"
        furigana="私[わたし]は学生[がくせい]です。"
        onCharClick={onCharClick}
      />,
    )
    fireEvent.click(screen.getByText('生'))
    expect(onCharClick).toHaveBeenCalledWith(3)
  })
})
