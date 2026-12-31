const NUMBER = new Intl.NumberFormat('vi-VN')

export const count = (n: number) => NUMBER.format(n)
export const vnd = (n: number) => `${NUMBER.format(n)}đ`

/** An amount as short as an axis needs: 59k, 1,2tr. */
export const shortVnd = (n: number) =>
  n >= 1_000_000
    ? `${NUMBER.format(n / 1_000_000)}tr`
    : n >= 1000
      ? `${NUMBER.format(n / 1000)}k`
      : NUMBER.format(n)

/** A plain date is that day here, not midnight in UTC. */
const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00` : iso)

/** A date or an instant as 31/12/2026, in the browser's time zone. */
export const day = (iso: string) => parse(iso).toLocaleDateString('en-GB')

/** "Hôm nay", "Hôm qua", "5 ngày trước", then the date. */
export function daysAgo(iso: string, now = new Date()): string {
  const days = Math.round((parse(day2iso(now)).getTime() - parse(iso).setHours(0, 0, 0, 0)) / 864e5)
  if (days <= 0) return 'Hôm nay'
  if (days === 1) return 'Hôm qua'
  return days <= 30 ? `${days} ngày trước` : day(iso)
}

const day2iso = (date: Date) => date.toLocaleDateString('sv-SE')

/** Axis marks from 0 to at least `max`: whole, round numbers, five at most. */
export function axisTicks(max: number): number[] {
  const top = Math.max(max, 1)
  const power = 10 ** Math.floor(Math.log10(top / 4))
  const step = Math.max([1, 2, 5, 10].find((n) => n * power * 4 >= top)! * power, 1)
  return Array.from({ length: Math.ceil(top / step) + 1 }, (_, i) => i * step)
}

export const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0

/** The total at the end of each day, from today's total and the sign-ups per day. */
export function runningTotal(today: number, added: number[]): number[] {
  const totals = [today]
  for (const n of added.slice(1).reverse()) totals.unshift(totals[0] - n)
  return totals
}

/** This month against the last one, for a stat card. */
export function revenueTrend(months: { revenueVnd: number }[]): {
  note: string
  trend?: 'up' | 'down'
} {
  const [last, current] = months.slice(-2).map((m) => m.revenueVnd)
  if (last === 0 || current === last) return { note: `Tháng trước ${vnd(last)}` }
  const change = Math.round((Math.abs(current - last) / last) * 100)
  return current > last
    ? { note: `Tăng ${change}% so với tháng trước`, trend: 'up' }
    : { note: `Giảm ${change}% so với tháng trước`, trend: 'down' }
}
