import type { GrammarBookItem, Mastery } from '@/types/domain'

/** How mastery reads in the grammar book (D64). */
export const GRAMMAR_MASTERY: Record<Mastery, { label: string; color: string }> = {
  NOT_STARTED: { label: 'Not learned yet', color: 'default' },
  LEARNING: { label: 'Learning', color: 'processing' },
  FAMILIAR: { label: 'Familiar', color: 'warning' },
  MASTERED: { label: 'Mastered', color: 'success' },
}

export interface GrammarUnitGroup {
  level: string
  unitKey: string
  unitTitle: string
  items: GrammarBookItem[]
}

/**
 * Points matching `query` (pattern or Vietnamese meaning, case-insensitive), grouped by level then
 * unit, keeping course order.
 */
export function groupGrammar(items: GrammarBookItem[], query: string): GrammarUnitGroup[] {
  const q = query.trim().toLowerCase()
  const groups: GrammarUnitGroup[] = []
  for (const item of items) {
    const match =
      !q ||
      item.pattern.toLowerCase().includes(q) ||
      (item.meaningVi ?? '').toLowerCase().includes(q)
    if (!match) continue
    const level = item.level ?? item.courseTitle
    let group = groups.find((g) => g.level === level && g.unitKey === item.unitKey)
    if (!group) {
      group = { level, unitKey: item.unitKey, unitTitle: item.unitTitle, items: [] }
      groups.push(group)
    }
    group.items.push(item)
  }
  return groups
}
