import { useState } from 'react'
import { Flex, Progress } from 'antd'
import { ChoiceQuestion } from './ChoiceQuestion'
import { KanaPrompt, SentencePrompt, WordPrompt } from './KanaPrompt'
import type { QuizItem, QuizKind } from '@/lib/lessonQuiz'

const INSTRUCTIONS: Record<QuizKind, string> = {
  kana: 'Pick the romaji',
  word: 'Pick the meaning',
  kanji: 'Pick the meaning',
  sentence: 'Pick the translation',
}

function Prompt({ item }: { item: QuizItem }) {
  switch (item.kind) {
    case 'kana':
    case 'kanji':
      return <KanaPrompt character={item.text} />
    case 'word':
      return <WordPrompt text={item.text} reading={item.reading} />
    case 'sentence':
      return <SentencePrompt text={item.text} reading={item.reading} />
  }
}

/** Runs multiple-choice questions one at a time, then reports how many were right. */
export function QuizRunner({
  items,
  onFinish,
}: {
  items: QuizItem[]
  onFinish: (correct: number, total: number) => void
}) {
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const item = items[index]
  if (!item) return null

  return (
    <Flex vertical gap={24} className="w-full">
      <Progress
        percent={Math.round((index / items.length) * 100)}
        showInfo={false}
        strokeColor="#58cc02"
        aria-label={`Question ${index + 1} of ${items.length}`}
      />
      <ChoiceQuestion
        // A new key per question resets the picked option and the timer.
        key={item.key}
        prompt={<Prompt item={item} />}
        instruction={INSTRUCTIONS[item.kind]}
        options={item.options}
        answer={item.answer}
        onAnswer={(isCorrect) => {
          const nextCorrect = correct + (isCorrect ? 1 : 0)
          if (index + 1 >= items.length) {
            onFinish(nextCorrect, items.length)
            return
          }
          setCorrect(nextCorrect)
          setIndex(index + 1)
        }}
      />
    </Flex>
  )
}
