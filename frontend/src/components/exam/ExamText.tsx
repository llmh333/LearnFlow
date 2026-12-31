import { RubyText } from '@/components/learning/RubyText'
import { cn } from '@/lib/cn'

/**
 * Text of an exam: furigana in brackets, the tested word in braces, line breaks kept. The words are
 * spaced, so lines break between them and not inside a blank or a price.
 */
export function ExamText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('break-keep whitespace-pre-line wrap-anywhere', className)}>
      {/[\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Han}]/u.test(text)
        ? text
            .split(/[{}]/)
            .map((part, i) => (
              <RubyText
                key={i}
                text={part.replace(/\[[^\]]*\]/g, '')}
                furigana={part}
                className={i % 2 === 1 ? 'underline underline-offset-4' : undefined}
              />
            ))
        : text}
    </span>
  )
}
