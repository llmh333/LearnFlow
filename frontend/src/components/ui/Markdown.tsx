import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { parseMarkdown, type MarkdownBlock } from '@/lib/markdown'

// Emphasis closes on the marker alone, unlike CommonMark, which leaves 「**は**」-style bold next to
// Japanese or Chinese punctuation raw. Markers next to a space ("2 * 3", "I __ go __") stay text.
const INLINE = new RegExp(
  [
    /\\([\\`*_~#|[\]()>-])/, // 1 escaped character
    /`([^`\n]+)`/, // 2 code
    /\*\*\*(?=\S)(.+?)(?<=\S)\*\*\*/, // 3 bold italic
    /\*\*(?=\S)(.+?)(?<=\S)\*\*(?!\*)/, // 4 bold
    /(?<![\w_])__(?=[^\s_])(.+?)(?<=[^\s_])__(?![\w_])/, // 5 bold
    /\*(?=[^\s*])([^*\n]+?)(?<=\S)\*/, // 6 italic
    /(?<![\w_])_(?=[^\s_])([^_\n]+?)(?<=\S)_(?![\w_])/, // 7 italic
    /~~(?=\S)(.+?)(?<=\S)~~/, // 8 struck out
    /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/, // 9 label, 10 address
    /(<br\s*\/?>)/, // 11 line break
  ]
    .map((r) => r.source)
    .join('|'),
  'gi',
)

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    last = m.index + m[0].length
    const key = m.index
    if (m[1]) nodes.push(m[1])
    else if (m[2])
      nodes.push(
        <code
          key={key}
          className="rounded-md bg-slate-500/15 px-1.5 py-0.5 font-mono text-[0.9em] break-words"
        >
          {m[2]}
        </code>,
      )
    else if (m[3])
      nodes.push(
        <strong key={key} className="font-black italic">
          {inline(m[3])}
        </strong>,
      )
    else if (m[4] || m[5])
      nodes.push(
        <strong key={key} className="font-black">
          {inline(m[4] || m[5])}
        </strong>,
      )
    else if (m[6] || m[7]) nodes.push(<em key={key}>{inline(m[6] || m[7])}</em>)
    else if (m[8]) nodes.push(<del key={key}>{inline(m[8])}</del>)
    else if (m[9])
      nodes.push(
        <a
          key={key}
          href={m[10]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          {inline(m[9])}
        </a>,
      )
    else nodes.push(<br key={key} />)
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function Block({ block }: { block: MarkdownBlock }) {
  switch (block.type) {
    case 'heading': {
      const Heading = block.level <= 2 ? 'h3' : 'h4'
      return (
        <Heading className={cn('pt-1 font-black', block.level <= 2 ? 'text-lg' : 'text-base')}>
          {inline(block.text)}
        </Heading>
      )
    }
    case 'paragraph':
      return <p className="whitespace-pre-wrap">{inline(block.text)}</p>
    case 'rule':
      return <hr className="border-current opacity-20" />
    case 'code':
      return (
        <pre className="overflow-x-auto rounded-xl bg-slate-500/15 p-3 font-mono text-[0.9em]">
          {block.text}
        </pre>
      )
    case 'quote':
      return (
        <blockquote className="space-y-2 border-l-4 border-sky-400 pl-3">
          <Blocks blocks={block.blocks} />
        </blockquote>
      )
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul'
      return (
        <List
          start={block.ordered ? block.start : undefined}
          className={cn(
            'space-y-1.5 pl-5 marker:font-bold marker:text-sky-600 dark:marker:text-sky-400',
            block.ordered ? 'list-decimal' : 'list-disc',
          )}
        >
          {block.items.map((item, i) => (
            <li key={i} className="space-y-1.5 pl-0.5">
              <Blocks blocks={item} />
            </li>
          ))}
        </List>
      )
    }
    case 'table':
      return (
        <div className="overflow-x-auto rounded-xl border border-slate-500/30">
          <table className="w-full border-collapse text-left">
            <thead className="bg-slate-500/15">
              <tr>
                {block.head.map((cell, i) => (
                  <th key={i} className="px-3 py-2 font-black">
                    {inline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-500/30">
                  {row.map((cell, j) => (
                    <td key={j} className="min-w-24 px-3 py-2 align-top">
                      {inline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

function Blocks({ blocks }: { blocks: MarkdownBlock[] }) {
  return blocks.map((block, i) => <Block key={i} block={block} />)
}

/**
 * AI text with its Markdown shown as formatting. Builds React elements only, so HTML in an answer
 * stays text. Colour and size come from the parent.
 */
export function Markdown({
  children,
  className,
  lang,
}: {
  children: string
  className?: string
  lang?: string
}) {
  return (
    <div lang={lang} className={cn('min-w-0 space-y-2.5 [overflow-wrap:anywhere]', className)}>
      <Blocks blocks={parseMarkdown(children)} />
    </div>
  )
}
