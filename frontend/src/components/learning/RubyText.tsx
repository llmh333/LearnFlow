import { cn } from '@/lib/cn'

/**
 * A Japanese word with its reading as furigana over the whole word (D28; per-kanji alignment comes
 * in R5). Without a reading, or when it equals the text, the text is shown alone.
 */
export function RubyText({
  text,
  reading,
  className,
}: {
  text: string
  reading?: string | null
  className?: string
}) {
  if (!reading || reading === text) {
    return (
      <span lang="ja" className={className}>
        {text}
      </span>
    )
  }
  return (
    <ruby lang="ja" className={cn('[ruby-position:over]', className)}>
      {text}
      <rt className="text-[0.4em] font-semibold text-slate-500 dark:text-slate-400">{reading}</rt>
    </ruby>
  )
}
