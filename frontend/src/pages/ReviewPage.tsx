import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Flex, Progress, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { ChoiceQuestion } from '@/components/learning/ChoiceQuestion'
import {
  KanaPrompt,
  ListenPrompt,
  MeaningPrompt,
  WordPrompt,
} from '@/components/learning/KanaPrompt'
import { StrokePractice } from '@/components/learning/StrokePractice'
import { TypingAnswer } from '@/components/learning/TypingAnswer'
import { useDueCards, useSubmitReview } from '@/hooks/useReviews'
import type { ReviewAnswer, ReviewCard } from '@/types/domain'

/** Asks one due card in the way its question type says (D25). */
function CardQuestion({
  card,
  onAnswer,
}: {
  card: ReviewCard
  onAnswer: (answer: ReviewAnswer) => void
}) {
  const choice = (prompt: ReactNode, instruction: string, largeOptions = false) => (
    <ChoiceQuestion
      prompt={prompt}
      instruction={instruction}
      options={card.options}
      answer={card.answer}
      largeOptions={largeOptions}
      onAnswer={(correct, responseMs) =>
        onAnswer({ questionType: card.questionType, correct, responseMs })
      }
    />
  )
  const { kana, word, character } = card
  switch (card.questionType) {
    case 'KANA_TO_ROMAJI':
      return choice(<KanaPrompt character={kana!.character} />, 'Pick the romaji')
    case 'AUDIO_TO_KANA':
      return choice(<ListenPrompt text={kana!.character} />, 'Pick the kana you hear', true)
    case 'WRITE_KANA':
      return (
        <StrokePractice
          kana={kana!}
          onRate={(rating) => onAnswer({ questionType: card.questionType, rating })}
        />
      )
    case 'WORD_TO_MEANING':
      return choice(
        <WordPrompt
          text={word!.written ?? word!.reading}
          reading={word!.written ? word!.reading : null}
        />,
        'Pick the meaning',
      )
    case 'AUDIO_TO_MEANING':
      return choice(<ListenPrompt text={word!.reading} />, 'Pick the meaning of what you hear')
    case 'WORD_TO_READING':
      return choice(<WordPrompt text={word!.written ?? word!.reading} />, 'Pick the reading', true)
    case 'MEANING_TO_KANA':
      return (
        <TypingAnswer
          prompt={<MeaningPrompt meaning={word!.meaningsVi.join(', ')} />}
          instruction="Type the word in kana or romaji"
          answer={card.answer}
          onAnswer={(correct, responseMs) =>
            onAnswer({ questionType: card.questionType, correct, responseMs })
          }
        />
      )
    case 'KANJI_TO_MEANING':
      return choice(<KanaPrompt character={character!.character} />, 'Pick the meaning')
    case 'KANJI_TO_READING':
      return choice(
        <KanaPrompt character={character!.character} />,
        'Pick one reading of this kanji',
        true,
      )
  }
}

/** Today's review session: due cards one at a time, each answer sent as soon as it is given. */
export function ReviewPage() {
  const due = useDueCards()
  const submit = useSubmitReview()
  const [index, setIndex] = useState(0)

  const back = (
    <Link to="/courses" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
      <ArrowLeftOutlined /> Back to courses
    </Link>
  )

  if (due.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (due.isError || !due.data) {
    return (
      <Flex vertical gap={16} className="mx-auto w-full max-w-xl px-4 py-6">
        {back}
        <Alert type="error" showIcon message="Could not load your reviews." />
      </Flex>
    )
  }

  const { cards, totalDue } = due.data
  const card = cards[index]

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      {back}
      {card ? (
        <>
          <Progress
            percent={Math.round((index / cards.length) * 100)}
            showInfo={false}
            strokeColor="#1cb0f6"
            aria-label={`Card ${index + 1} of ${cards.length}`}
          />
          <CardQuestion
            key={card.cardId}
            card={card}
            onAnswer={(answer) => {
              submit.mutate({ cardId: card.cardId, answer })
              setIndex(index + 1)
            }}
          />
        </>
      ) : (
        <Flex vertical gap={16} align="center" role="status">
          <span className="text-6xl" aria-hidden>
            {cards.length > 0 ? '✅' : '🌤️'}
          </span>
          <p className="text-center text-lg font-bold text-slate-700 dark:text-slate-200">
            {cards.length > 0
              ? `Done: ${cards.length} cards reviewed.`
              : 'Nothing to review right now.'}
          </p>
          <Link to="/today" className="w-full">
            <Button type="button" variant="primary" className="w-full">
              Back to Today
            </Button>
          </Link>
          {totalDue > cards.length && (
            <Button
              type="button"
              variant="sky"
              className="w-full"
              onClick={() => {
                setIndex(0)
                void due.refetch()
              }}
            >
              Review more ({totalDue - cards.length} left)
            </Button>
          )}
        </Flex>
      )}
      {submit.isError && (
        <Alert
          type="warning"
          showIcon
          message="An answer could not be saved; it will come back later."
        />
      )}
    </Flex>
  )
}
