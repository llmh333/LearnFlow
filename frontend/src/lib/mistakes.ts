import type { Mistake } from '@/types/domain'

/** What a mistake is about, as one line. */
export function mistakeText(m: Mistake): string {
  return m.sentence?.text ?? m.kana?.character ?? m.original ?? ''
}
