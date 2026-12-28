import { Fragment } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { cn } from '@/lib/cn'
import { readingLang } from '@/lib/languages'
import { sentenceSegments, type Segment } from '@/lib/furigana'

const RT_CLASS = 'text-[0.45em] font-semibold text-slate-500 dark:text-slate-400'

/**
 * Japanese text with furigana. With `furigana` (D45) each kanji run gets its own reading; otherwise
 * `reading` sits over the whole text (words), or the text is shown alone. `onCharClick` makes every
 * character tappable and reports its UTF-16 offset, for tap-to-look-up (D46); `highlight` marks a
 * looked-up range.
 */
export function RubyText({
  text,
  reading,
  furigana,
  showFurigana = true,
  onCharClick,
  highlight,
  className,
}: {
  text: string
  reading?: string | null
  furigana?: string | null
  showFurigana?: boolean
  onCharClick?: (offset: number) => void
  highlight?: { start: number; end: number } | null
  className?: string
}) {
  const study = useStudyLanguage()
  const segments: Segment[] = furigana
    ? sentenceSegments(text, furigana)
    : [{ text, reading: reading && reading !== text ? reading : null }]

  let offset = 0
  const chars = (segmentText: string) =>
    Array.from(segmentText).map((ch) => {
      const at = offset
      offset += ch.length
      if (!onCharClick) return <Fragment key={at}>{ch}</Fragment>
      const marked = highlight && at >= highlight.start && at < highlight.end
      return (
        <span
          key={at}
          data-offset={at}
          onClick={() => onCharClick(at)}
          className={cn('cursor-pointer rounded-sm', marked && 'bg-amber-200 dark:bg-amber-700/60')}
        >
          {ch}
        </span>
      )
    })

  return (
    <span lang={study.code || undefined} className={cn('[ruby-position:over]', className)}>
      {segments.map((seg, i) =>
        seg.reading && showFurigana ? (
          <ruby key={i}>
            {chars(seg.text)}
            <rt lang={readingLang(study.code)} className={RT_CLASS}>
              {seg.reading}
            </rt>
          </ruby>
        ) : (
          <Fragment key={i}>{chars(seg.text)}</Fragment>
        ),
      )}
    </span>
  )
}
