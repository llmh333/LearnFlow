import { useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Flex } from 'antd'
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { SentenceItem } from '@/types/domain'

/**
 * Build the sentence back from shuffled pieces (D48): tap pieces to place them, tap a placed piece
 * to take it back, then check.
 */
export function SentenceBuilder({
  sentence,
  pieces,
  answer,
  onDone,
}: {
  sentence: SentenceItem
  pieces: string[]
  answer: string[]
  onDone: (correct: boolean) => void
}) {
  const study = useStudyLanguage()
  // Indexes into `pieces`, so two equal pieces stay distinct.
  const [placed, setPlaced] = useState<number[]>([])
  const [result, setResult] = useState<boolean | null>(null)
  const complete = placed.length === pieces.length

  const check = () => setResult(placed.map((i) => pieces[i]).join('') === answer.join(''))

  return (
    <Flex vertical gap={20} align="center" className="w-full">
      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
        Xếp các mảnh thành câu
      </p>
      <span
        lang="vi"
        className="text-center text-lg font-semibold text-slate-700 dark:text-slate-200"
      >
        {sentence.translationVi}
      </span>
      <Flex
        wrap
        gap={8}
        aria-label="Câu của bạn"
        className="min-h-14 w-full max-w-md rounded-2xl border-2 border-dashed border-slate-300 p-2 dark:border-slate-600"
      >
        {placed.map((i) => (
          <Button
            key={i}
            type="button"
            variant="outline"
            size="sm"
            lang={study.code || undefined}
            disabled={result !== null}
            onClick={() => setPlaced(placed.filter((p) => p !== i))}
          >
            {pieces[i]}
          </Button>
        ))}
      </Flex>
      <Flex wrap gap={8} justify="center" className="w-full max-w-md" aria-label="Các mảnh">
        {pieces.map((piece, i) => (
          <Button
            key={i}
            type="button"
            variant="secondary"
            size="sm"
            lang={study.code || undefined}
            className={cn(placed.includes(i) && 'invisible')}
            disabled={result !== null || placed.includes(i)}
            onClick={() => setPlaced([...placed, i])}
          >
            {piece}
          </Button>
        ))}
      </Flex>
      {result === null ? (
        <Button
          type="button"
          variant="primary"
          className="w-full max-w-md"
          disabled={!complete}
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
            result
              ? 'bg-lime-50 text-lime-700 dark:bg-lime-950 dark:text-lime-300'
              : 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300',
          )}
        >
          <Flex align="center" gap={8} className="text-lg font-extrabold">
            {result ? <CheckCircleFilled /> : <CloseCircleFilled />}
            <span lang={study.code || undefined}>{result ? 'Đúng rồi!' : sentence.text}</span>
          </Flex>
          <Button
            type="button"
            variant={result ? 'primary' : 'danger'}
            className="w-full"
            onClick={() => onDone(result)}
          >
            Tiếp tục
          </Button>
        </Flex>
      )}
    </Flex>
  )
}
