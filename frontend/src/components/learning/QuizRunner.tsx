import { useState } from 'react'
import { Flex, Progress } from 'antd'
import { ChoiceQuestion } from './ChoiceQuestion'
import { ClozePrompt, KanaPrompt, SentencePrompt, WordPrompt } from './KanaPrompt'
import { useStudyLanguage } from '@/hooks/useLanguages'
import type { QuizItem, QuizKind } from '@/lib/lessonQuiz'

const INSTRUCTIONS: Record<QuizKind, string> = {
  kana: 'Chọn cách đọc',
  word: 'Chọn nghĩa đúng',
  kanji: 'Chọn nghĩa đúng',
  sentence: 'Chọn bản dịch đúng',
  grammar: 'Chọn phần còn thiếu',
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
    case 'grammar':
      return <ClozePrompt cloze={item.cloze!} translation={item.text} />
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
  const study = useStudyLanguage()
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
        aria-label={`Câu ${index + 1} trên ${items.length}`}
      />
      <ChoiceQuestion
        // A new key per question resets the picked option and the timer.
        key={item.key}
        prompt={<Prompt item={item} />}
        instruction={INSTRUCTIONS[item.kind]}
        options={item.options}
        answer={item.answer}
        optionLang={item.kind === 'grammar' ? study.code || undefined : undefined}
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
