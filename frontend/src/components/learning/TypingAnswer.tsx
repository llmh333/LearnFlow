import { useState, type ReactNode } from 'react'
import { Flex, Input } from 'antd'
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { matchesSpelling } from '@/lib/englishText'
import { matchesSpokenPinyin, numberedToMarked } from '@/lib/pinyin'
import { matchesReading, romajiToKana } from '@/lib/romajiToKana'

/**
 * Type the reading (D26): romaji is turned into kana as you type, kana and katakana are accepted
 * as they are. With `spelling` (languages written in latin letters, D73) the word is typed as it is
 * spelled instead. Check, see right/wrong, then continue.
 */
export function TypingAnswer({
  prompt,
  instruction,
  answer,
  spelling = false,
  pinyin = false,
  matches = pinyin ? matchesSpokenPinyin : spelling ? matchesSpelling : matchesReading,
  shownAnswer,
  onAnswer,
}: {
  prompt: ReactNode
  instruction: string
  /** The reading in kana, or the spelling when `spelling` is set. */
  answer: string
  /** Type the spelling: no romaji to kana, case and outer spaces ignored. */
  spelling?: boolean
  /** Type Pinyin with tone marks or tone numbers (Chinese, D84). */
  pinyin?: boolean
  /** How a typed answer is compared with `answer`; the reading must match by default. */
  matches?: (typed: string, answer: string) => boolean
  /** What to show as the answer when it is wrong; `answer` by default. */
  shownAnswer?: string
  onAnswer: (correct: boolean, responseMs: number) => void
}) {
  const [startedAt] = useState(() => Date.now())
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<{ correct: boolean; ms: number } | null>(null)

  const check = () => {
    if (result || typed.trim() === '') return
    setResult({ correct: matches(typed, answer), ms: Date.now() - startedAt })
  }

  return (
    <Flex vertical gap={20} align="center" className="w-full">
      {prompt}
      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{instruction}</p>
      <Flex vertical gap={8} className="w-full max-w-md">
        <Input
          size="large"
          value={typed}
          disabled={result !== null}
          onChange={(e) => setTyped(e.target.value)}
          onPressEnter={check}
          placeholder={
            pinyin ? 'Gõ Pinyin: nǐ hoặc ni3' : spelling ? 'Gõ từ này' : 'Gõ romaji hoặc kana'
          }
          aria-label="Câu trả lời của bạn"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        {pinyin && (
          <span
            lang="zh-Latn"
            className="min-h-6 text-center text-xl text-slate-600 dark:text-slate-300"
          >
            {numberedToMarked(typed)}
          </span>
        )}
        {!spelling && !pinyin && (
          <span
            lang="ja"
            className="min-h-6 text-center text-xl text-slate-600 dark:text-slate-300"
          >
            {romajiToKana(typed)}
          </span>
        )}
      </Flex>
      {result === null ? (
        <Button
          type="button"
          variant="primary"
          className="w-full max-w-md"
          disabled={typed.trim() === ''}
          onClick={check}
        >
          Kiểm tra
        </Button>
      ) : (
        <Flex
          vertical
          gap={12}
          align="center"
          role="status"
          className={cn(
            'w-full max-w-md rounded-2xl p-4',
            result.correct
              ? 'bg-lime-50 text-lime-700 dark:bg-lime-950 dark:text-lime-300'
              : 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300',
          )}
        >
          <Flex align="center" gap={8} className="text-lg font-extrabold">
            {result.correct ? <CheckCircleFilled /> : <CloseCircleFilled />}
            {result.correct ? (
              <span>Đúng rồi!</span>
            ) : (
              <span>
                Đáp án: {/* `shownAnswer` starts with the sentence itself, in characters. */}
                <span lang={spelling ? undefined : !pinyin ? 'ja' : shownAnswer ? 'zh' : 'zh-Latn'}>
                  {shownAnswer ?? answer}
                </span>
              </span>
            )}
          </Flex>
          <Button
            type="button"
            variant={result.correct ? 'primary' : 'danger'}
            className="w-full"
            onClick={() => onAnswer(result.correct, result.ms)}
          >
            Tiếp tục
          </Button>
        </Flex>
      )}
    </Flex>
  )
}
