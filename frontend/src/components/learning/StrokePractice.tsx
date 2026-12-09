import { useState } from 'react'
import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'
import { WordStrokeOrder } from '@/components/review/WordStrokeOrder'
import type { Kana, Rating } from '@/types/domain'

const RATINGS: {
  rating: Rating
  label: string
  variant: 'danger' | 'yellow' | 'primary' | 'sky'
}[] = [
  { rating: 'AGAIN', label: 'Again', variant: 'danger' },
  { rating: 'HARD', label: 'Hard', variant: 'yellow' },
  { rating: 'GOOD', label: 'Good', variant: 'primary' },
  { rating: 'EASY', label: 'Easy', variant: 'sky' },
]

/**
 * Writing practice (D21): the learner writes the kana on paper from its romaji, then checks the
 * stroke order and grades themself. No drawing canvas and no automatic stroke checking.
 */
export function StrokePractice({ kana, onRate }: { kana: Kana; onRate: (rating: Rating) => void }) {
  const [revealed, setRevealed] = useState(false)

  return (
    <Flex vertical gap={20} align="center" className="w-full">
      <Flex
        vertical
        align="center"
        justify="center"
        className="h-36 w-36 rounded-3xl border-2 border-b-4 border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950"
      >
        <span className="text-5xl font-extrabold text-amber-800 dark:text-amber-200">
          {kana.romaji}
        </span>
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
          {kana.script === 'HIRAGANA' ? 'Hiragana' : 'Katakana'}
        </span>
      </Flex>
      <p className="text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
        Write this kana on paper, then check the strokes.
      </p>
      {revealed ? (
        <Flex vertical gap={16} align="center" className="w-full">
          <WordStrokeOrder word={kana.character} languageCode="ja" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            How did you do?
          </p>
          <div className="grid w-full max-w-md grid-cols-2 gap-3 sm:grid-cols-4">
            {RATINGS.map(({ rating, label, variant }) => (
              <Button key={rating} type="button" variant={variant} onClick={() => onRate(rating)}>
                {label}
              </Button>
            ))}
          </div>
        </Flex>
      ) : (
        <Button
          type="button"
          variant="secondary"
          className="w-full max-w-md"
          onClick={() => setRevealed(true)}
        >
          Show stroke order
        </Button>
      )}
    </Flex>
  )
}
