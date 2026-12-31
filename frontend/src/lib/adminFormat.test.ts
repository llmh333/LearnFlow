import { describe, expect, it } from 'vitest'
import { axisTicks, daysAgo, revenueTrend, runningTotal, shortVnd } from './adminFormat'

describe('adminFormat', () => {
  it('marks an axis with whole, round numbers that cover the highest value', () => {
    expect(axisTicks(0)).toEqual([0, 1])
    expect(axisTicks(1)).toEqual([0, 1])
    expect(axisTicks(3)).toEqual([0, 1, 2, 3])
    expect(axisTicks(22)).toEqual([0, 10, 20, 30])
    expect(axisTicks(354_000)).toEqual([0, 100_000, 200_000, 300_000, 400_000])
    for (let max = 1; max < 3000; max += 7) {
      const ticks = axisTicks(max)
      expect(ticks.length).toBeLessThanOrEqual(5)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max)
    }
  })

  it('shortens amounts the way they are said', () => {
    expect([0, 59_000, 1_200_000].map(shortVnd)).toEqual(['0', '59k', '1,2tr'])
  })

  it('says recent days in words', () => {
    const now = new Date(2026, 11, 31, 0, 30)
    expect(daysAgo('2026-12-31', now)).toBe('Hôm nay')
    expect(daysAgo('2026-12-30', now)).toBe('Hôm qua')
    expect(daysAgo('2026-12-26', now)).toBe('5 ngày trước')
    expect(daysAgo('2026-10-01', now)).toBe('01/10/2026')
  })

  it('works back from today to the total of each day', () => {
    expect(runningTotal(3, [0, 1, 0, 2])).toEqual([0, 1, 1, 3])
    expect(runningTotal(51, [4, 6])).toEqual([45, 51])
  })

  it('compares a month with the one before', () => {
    const trend = (...values: number[]) =>
      revenueTrend(values.map((revenueVnd) => ({ revenueVnd })))
    expect(trend(100_000, 150_000)).toEqual({ note: 'Tăng 50% so với tháng trước', trend: 'up' })
    expect(trend(100_000, 0)).toEqual({ note: 'Giảm 100% so với tháng trước', trend: 'down' })
    expect(trend(0, 59_000)).toEqual({ note: 'Tháng trước 0đ' })
  })
})
