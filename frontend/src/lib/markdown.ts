export type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'rule' }
  | { type: 'code'; text: string }
  | { type: 'quote'; blocks: MarkdownBlock[] }
  | { type: 'list'; ordered: boolean; start: number; items: MarkdownBlock[][] }
  | { type: 'table'; head: string[]; rows: string[][] }

const HEADING = /^ {0,3}(#{1,6})\s+(.+?)\s*#*$/
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/
const FENCE = /^\s*```/
const QUOTE = /^\s*> ?/
const ITEM = /^(\s*)([-*+•]|\d{1,3}[.)])\s+(.*)$/
const TABLE_DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

const indentOf = (line: string) => line.length - line.trimStart().length
const isBlank = (line: string | undefined) => !line?.trim()
const isOrdered = (marker: string) => /\d/.test(marker)

function isTableStart(lines: string[], i: number): boolean {
  const next = lines[i + 1] ?? ''
  return lines[i].includes('|') && next.includes('|') && TABLE_DIVIDER.test(next)
}

function startsBlock(lines: string[], i: number): boolean {
  return [HEADING, RULE, FENCE, QUOTE, ITEM].some((r) => r.test(lines[i])) || isTableStart(lines, i)
}

function cellsOf(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim())
}

/**
 * The Markdown AI answers use: headings, nested lists, tables, quotes, code, rules and paragraphs.
 * shortcut: not full CommonMark (no HTML, footnotes, images); switch to a library if answers need it.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
  return parseLines(source.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n'))
}

function parseLines(lines: string[]): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (isBlank(line)) {
      i++
      continue
    }

    if (FENCE.test(line)) {
      const code: string[] = []
      i++
      while (i < lines.length && !FENCE.test(lines[i])) code.push(lines[i++])
      i++
      blocks.push({ type: 'code', text: code.join('\n') })
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] })
      i++
      continue
    }

    if (RULE.test(line)) {
      blocks.push({ type: 'rule' })
      i++
      continue
    }

    if (QUOTE.test(line)) {
      const quoted: string[] = []
      while (i < lines.length && QUOTE.test(lines[i])) quoted.push(lines[i++].replace(QUOTE, ''))
      blocks.push({ type: 'quote', blocks: parseLines(quoted) })
      continue
    }

    if (isTableStart(lines, i)) {
      const head = cellsOf(line)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i].includes('|')) rows.push(cellsOf(lines[i++]))
      blocks.push({ type: 'table', head, rows })
      continue
    }

    const first = ITEM.exec(line)
    if (first) {
      const indent = first[1].length
      const ordered = isOrdered(first[2])
      const items: MarkdownBlock[][] = []
      while (i < lines.length) {
        const item = ITEM.exec(lines[i])
        if (!item || item[1].length > indent + 1 || isOrdered(item[2]) !== ordered) break
        if (RULE.test(lines[i])) break
        i++
        // Everything indented deeper belongs to the item, also after a blank line.
        const inner: string[] = []
        while (i < lines.length) {
          const next = isBlank(lines[i]) ? lines[i + 1] : lines[i]
          if (isBlank(next) || indentOf(next) <= indent + 1) break
          inner.push(lines[i++])
        }
        const dedent = Math.min(...inner.filter((l) => !isBlank(l)).map(indentOf))
        items.push(parseLines([item[3], ...inner.map((l) => l.slice(dedent))]))
        if (isBlank(lines[i]) && ITEM.test(lines[i + 1] ?? '')) i++
      }
      blocks.push({ type: 'list', ordered, start: ordered ? parseInt(first[2], 10) : 1, items })
      continue
    }

    const text = [line.trim()]
    i++
    while (i < lines.length && !isBlank(lines[i]) && !startsBlock(lines, i)) {
      text.push(lines[i++].trim())
    }
    blocks.push({ type: 'paragraph', text: text.join('\n') })
  }
  return blocks
}
