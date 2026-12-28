import { useState, type ReactNode } from 'react'
import { Flex } from 'antd'
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

interface ChoiceQuestionProps {
  /** What is asked: a big kana, a listen button… */
  prompt: ReactNode
  /** Short instruction under the prompt. */
  instruction: string
  options: string[]
  answer: string
  /** Bigger option text for kana characters. */
  largeOptions?: boolean
  /** `lang` of the options, when they are not in the interface's language. */
  optionLang?: string
  /** Called when the user moves on, with whether the first pick was right and how long it took. */
  onAnswer: (correct: boolean, responseMs: number) => void
}

/** One multiple-choice question: pick, see right/wrong at once, then continue. */
export function ChoiceQuestion({
  prompt,
  instruction,
  options,
  answer,
  largeOptions = false,
  optionLang,
  onAnswer,
}: ChoiceQuestionProps) {
  // Lazy initial state: read the clock once, when the question first shows.
  const [startedAt] = useState(() => Date.now())
  const [picked, setPicked] = useState<string | null>(null)
  const [responseMs, setResponseMs] = useState(0)
  const correct = picked === answer

  return (
    <Flex vertical gap={20} align="center" className="w-full">
      {prompt}
      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{instruction}</p>
      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        {options.map((option) => {
          const isAnswer = option === answer
          const isPicked = option === picked
          // Colour through the Button variant: cn() does not merge Tailwind classes, so overriding
          // the secondary variant's (dark-mode) background with extra classes is unreliable.
          const variant =
            picked === null ? 'secondary' : isAnswer ? 'primary' : isPicked ? 'danger' : 'secondary'
          return (
            <Button
              key={option}
              lang={optionLang}
              type="button"
              variant={variant}
              disabled={picked !== null}
              aria-pressed={isPicked}
              onClick={() => {
                setPicked(option)
                setResponseMs(Date.now() - startedAt)
              }}
              className={cn(
                'min-h-16 w-full disabled:opacity-100',
                largeOptions ? 'text-3xl' : 'text-xl',
              )}
            >
              {option}
            </Button>
          )
        })}
      </div>
      {picked !== null && (
        <Flex
          vertical
          gap={12}
          align="center"
          role="status"
          className={cn(
            'w-full max-w-md rounded-2xl p-4',
            correct
              ? 'bg-lime-50 text-lime-700 dark:bg-lime-950 dark:text-lime-300'
              : 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300',
          )}
        >
          <Flex align="center" gap={8} className="text-lg font-extrabold">
            {correct ? <CheckCircleFilled /> : <CloseCircleFilled />}
            <span>{correct ? 'Đúng rồi!' : `Đáp án: ${answer}`}</span>
          </Flex>
          <Button
            type="button"
            variant={correct ? 'primary' : 'danger'}
            className="w-full"
            onClick={() => onAnswer(correct, responseMs)}
          >
            Tiếp tục
          </Button>
        </Flex>
      )}
    </Flex>
  )
}
