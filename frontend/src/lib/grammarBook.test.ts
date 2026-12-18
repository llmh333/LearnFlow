import { describe, expect, it } from 'vitest'
import { groupGrammar } from './grammarBook'
import type { GrammarBookItem } from '@/types/domain'

const item = (
  key: string,
  pattern: string,
  meaningVi: string,
  unitKey: string,
): GrammarBookItem => ({
  key,
  pattern,
  meaningVi,
  level: 'N5',
  courseTitle: 'N5',
  unitKey,
  unitTitle: `Unit ${unitKey}`,
  mastery: 'NOT_STARTED',
  openMistakes: 0,
})

const ITEMS = [
  item('wa', 'N1 は N2 です', 'N1 là N2', 'u1'),
  item('mo', 'N も', 'N cũng', 'u1'),
  item('no', 'N1 の N2', 'N2 của N1', 'u2'),
]

describe('groupGrammar', () => {
  it('groups by level and unit in course order', () => {
    const groups = groupGrammar(ITEMS, '')
    expect(groups.map((g) => [g.unitKey, g.items.map((i) => i.key)])).toEqual([
      ['u1', ['wa', 'mo']],
      ['u2', ['no']],
    ])
  })

  it('searches the pattern and the meaning, ignoring case', () => {
    expect(groupGrammar(ITEMS, 'cũng')[0].items.map((i) => i.key)).toEqual(['mo'])
    expect(groupGrammar(ITEMS, 'の')[0].items.map((i) => i.key)).toEqual(['no'])
    expect(groupGrammar(ITEMS, 'xyz')).toEqual([])
  })
})
