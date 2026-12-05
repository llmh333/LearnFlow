import { useState } from 'react'
import { Flex, Progress } from 'antd'
import { ChoiceQuestion } from './ChoiceQuestion'
import { KanaPrompt } from './KanaPrompt'
import type { QuizQuestion } from '@/lib/kanaQuiz'

/** Runs "see the kana, pick its romaji" questions one at a time, then reports the result. */
export function KanaQuiz({
  questions,
  onFinish,
}: {
  questions: QuizQuestion[]
  onFinish: (correct: number, total: number) => void
}) {
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const question = questions[index]
  if (!question) return null

  return (
    <Flex vertical gap={24} className="w-full">
      <Progress
        percent={Math.round((index / questions.length) * 100)}
        showInfo={false}
        strokeColor="#58cc02"
        aria-label={`Question ${index + 1} of ${questions.length}`}
      />
      <ChoiceQuestion
        // A new key per question resets the picked option and the timer.
        key={question.kana.key}
        prompt={<KanaPrompt character={question.kana.character} />}
        instruction="Pick the romaji"
        options={question.options}
        answer={question.kana.romaji}
        onAnswer={(isCorrect) => {
          const nextCorrect = correct + (isCorrect ? 1 : 0)
          if (index + 1 >= questions.length) {
            onFinish(nextCorrect, questions.length)
            return
          }
          setCorrect(nextCorrect)
          setIndex(index + 1)
        }}
      />
    </Flex>
  )
}
