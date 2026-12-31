/** When a weekly AI window ends, in the browser's time zone, e.g. "09:30 07/01". */
export function resetTime(iso: string): string {
  const at = new Date(iso)
  const time = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const day = at.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' })
  return `${time} ${day}`
}
