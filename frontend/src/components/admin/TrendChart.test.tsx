import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TrendChart } from './TrendChart'

const points = [1, 2, 3, 4].map((value) => ({ label: `0${value}/12`, value }))

describe('TrendChart', () => {
  it('shows one value at a time, the one under the pointer', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 0, 400, 256),
    )
    const { container } = render(
      <TrendChart
        points={points}
        tone="users"
        kind="area"
        format={(n) => `${n} người`}
        formatTick={String}
        empty=""
      />,
    )
    const plot = container.querySelector('svg')!.parentElement!
    // The table for screen readers always holds each value once.
    fireEvent.pointerMove(plot, { clientX: 250 })
    expect(screen.getAllByText('2 người')).toHaveLength(2)

    fireEvent.pointerMove(plot, { clientX: 500 })
    expect(screen.getAllByText('2 người')).toHaveLength(1)
    expect(screen.getAllByText('4 người')).toHaveLength(2)

    fireEvent.pointerLeave(plot)
    expect(screen.getAllByText('4 người')).toHaveLength(1)
  })
})
