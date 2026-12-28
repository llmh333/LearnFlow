import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StrokeOrderDiagram } from './StrokeOrderDiagram'

describe('StrokeOrderDiagram', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
  })

  it('renders the locally-vendored SVG when it exists', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve('<svg id="stub" />'),
    })

    render(<StrokeOrderDiagram character="工" languageCode="zh" />)

    await waitFor(() => expect(document.getElementById('stub')).toBeInTheDocument())
    expect(fetchMock).toHaveBeenCalledWith('/stroke-order/24037.svg')
  })

  it.each([
    ['ja', '雨', '/stroke-order/ja/38632.svg'],
    ['zh', '雨', '/stroke-order/38632.svg'],
    ['ja', 'あ', '/stroke-order/12354.svg'],
  ])('looks up the %s form of %s', async (languageCode, character, path) => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve('<svg id="stub" />'),
    })

    render(<StrokeOrderDiagram character={character} languageCode={languageCode} />)

    await waitFor(() => expect(document.getElementById('stub')).toBeInTheDocument())
    expect(fetchMock).toHaveBeenCalledWith(path)
  })

  it('falls back to the remote CDN when the character is not vendored locally', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false }) // local miss
      .mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('<svg id="remote-stub" />') })

    render(<StrokeOrderDiagram character="工" languageCode="zh" />)

    await waitFor(() => expect(document.getElementById('remote-stub')).toBeInTheDocument())
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://cdn.jsdelivr.net/gh/parsimonhi/animCJK@master/svgsZhHans/24037.svg',
    )
  })

  it('ignores the SPA index.html served for a missing local file and uses the CDN', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        text: () =>
          Promise.resolve('<!doctype html><html><body><div id="root"></div></body></html>'),
      })
      .mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('<svg id="kana-stub" />') })

    render(<StrokeOrderDiagram character="あ" languageCode="ja" />)

    await waitFor(() => expect(document.getElementById('kana-stub')).toBeInTheDocument())
    expect(document.getElementById('root')).not.toBeInTheDocument()
  })

  it('shows the raw character as a fallback when no stroke data is found anywhere', async () => {
    fetchMock.mockResolvedValue({ ok: false })

    render(<StrokeOrderDiagram character="工" languageCode="zh" />)

    expect(await screen.findByText('工')).toBeInTheDocument()
  })
})
