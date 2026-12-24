import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import { SentenceBuilder } from '@/components/learning/SentenceBuilder'
import { SkillPartRunner, type ExerciseResult } from '@/components/learning/SkillPartRunner'
import { StrokePractice } from '@/components/learning/StrokePractice'
import { TypingAnswer } from '@/components/learning/TypingAnswer'
import { PracticeResults } from '@/components/practice/PracticeResults'
import { useDueMistakes } from '@/hooks/useMistakes'
import { useFinishPractice } from '@/hooks/usePractice'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { useDueCards, useSubmitReview } from '@/hooks/useReviews'
import { mistakeParts, sentenceBuild } from '@/lib/skillExercises'
import type { Mistake, ReviewAnswer, ReviewCard, Skill } from '@/types/domain'

/** A grammar card that rebuilds its example sentence (D63). */
function GrammarBuild({
  card,
  onAnswer,
}: {
  card: ReviewCard
  onAnswer: (answer: ReviewAnswer) => void
}) {
  const sentence = card.sentence!
  const study = useStudyLanguage()
  const [startedAt] = useState(() => Date.now())
  const built = useMemo(() => sentenceBuild(sentence), [sentence])
  // A sentence too short to cut is asked as a pick of its own text, always right: rare by design.
  const pieces = built ?? { pieces: [sentence.text], answer: [sentence.text] }
  return (
    <Flex vertical gap={8} align="center" className="w-full">
      <span
        lang={study.code || undefined}
        className="text-sm font-bold text-sky-700 dark:text-sky-300"
      >
        {card.grammar!.pattern}
      </span>
      <SentenceBuilder
        sentence={sentence}
        pieces={pieces.pieces}
        answer={pieces.answer}
        onDone={(correct) =>
          onAnswer({
            questionType: card.questionType,
            correct,
            responseMs: Date.now() - startedAt,
          })
        }
      />
    </Flex>
  )
}

/** What to speak for a word: its kana reading, or its spelling when the reading is IPA. */
function spoken(word: { written: string | null; reading: string }, usesKana = true): string {
  return usesKana ? word.reading : (word.written ?? word.reading)
}

/** Asks one due card in the way its question type says (D25). */
function CardQuestion({
  card,
  onAnswer,
}: {
  card: ReviewCard
  onAnswer: (answer: ReviewAnswer) => void
}) {
  const study = useStudyLanguage()
  const lang = study.code || undefined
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
      return choice(
        <ListenPrompt text={kana!.character} languageCode="ja" />,
        'Pick the kana you hear',
        true,
      )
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
      // Spoken from the spelling where the reading is a transcription (IPA, D71), not kana.
      return choice(
        <ListenPrompt text={spoken(word!, study.usesKana)} />,
        'Pick the meaning of what you hear',
      )
    case 'WORD_TO_READING':
      return choice(<WordPrompt text={word!.written ?? word!.reading} />, 'Pick the reading', true)
    case 'MEANING_TO_KANA':
      return (
        <TypingAnswer
          prompt={<MeaningPrompt meaning={word!.meaningsVi.join(', ')} />}
          pinyin={study.code === 'zh'}
          instruction={study.code === 'zh' ? 'Type the Pinyin' : 'Type the word in kana or romaji'}
          answer={card.answer}
          onAnswer={(correct, responseMs) =>
            onAnswer({ questionType: card.questionType, correct, responseMs })
          }
        />
      )
    case 'MEANING_TO_SPELLING':
    case 'AUDIO_TO_SPELLING':
      return (
        <TypingAnswer
          spelling
          prompt={
            card.questionType === 'AUDIO_TO_SPELLING' ? (
              <ListenPrompt text={card.answer} />
            ) : (
              <MeaningPrompt meaning={word!.meaningsVi.join(', ')} />
            )
          }
          instruction={
            card.questionType === 'AUDIO_TO_SPELLING' ? 'Type the word you hear' : 'Type the word'
          }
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
    case 'GRAMMAR_CLOZE':
      return choice(
        <Flex vertical gap={8} align="center">
          <span lang={lang} className="text-sm font-bold text-sky-700 dark:text-sky-300">
            {card.grammar!.pattern}
          </span>
          <span
            lang={lang}
            className="text-center text-2xl font-bold text-slate-800 dark:text-slate-100"
          >
            {card.cloze!.before}
            <span
              className="mx-1 inline-block min-w-12 border-b-4 border-sky-400"
              aria-label="blank"
            >
              {'\u00a0'}
            </span>
            {card.cloze!.after}
          </span>
          <span lang="vi" className="text-center text-sm text-slate-500 dark:text-slate-400">
            {card.sentence!.translationVi}
          </span>
        </Flex>,
        'Pick the missing part',
      )
    case 'GRAMMAR_BUILD':
      return <GrammarBuild card={card} onAnswer={onAnswer} />
  }
}

type FixRound = { results: ExerciseResult[]; skills: Skill[]; seconds: number }

/**
 * "Fix your mistakes" (D62): due exercise mistakes rebuilt per skill and run after the cards; the
 * results are saved as a practice session, which also updates the mistake book (D61).
 */
function FixMistakes({ mistakes, onBack }: { mistakes: Mistake[]; onBack: () => void }) {
  const finish = useFinishPractice()
  const parts = useMemo(() => mistakeParts(mistakes), [mistakes])
  const [startedAt] = useState(() => Date.now())
  const [partIndex, setPartIndex] = useState(0)
  const [done, setDone] = useState<FixRound>({ results: [], skills: [], seconds: 0 })
  const part = parts[partIndex]

  if (!part) {
    return (
      <PracticeResults
        title="Mistakes practised!"
        results={done.results}
        seconds={done.seconds}
        saving={finish.isPending}
        saveFailed={finish.isError}
        backLabel="Back to Today"
        onBack={onBack}
      />
    )
  }

  return (
    <SkillPartRunner
      key={part.skill}
      skill={part.skill}
      heading={`Fix your mistakes · ${part.skill.toLowerCase()}`}
      exercises={part.exercises}
      onFinish={(results) => {
        const all: FixRound = {
          results: [...done.results, ...results],
          skills: [...done.skills, ...results.map(() => part.skill)],
          seconds: Math.round((Date.now() - startedAt) / 1000),
        }
        setDone(all)
        setPartIndex(partIndex + 1)
        if (partIndex + 1 >= parts.length && all.results.length > 0) {
          finish.mutate({
            durationSeconds: all.seconds,
            attempts: all.results.map((r, i) => ({
              skill: all.skills[i],
              sentenceId: r.sentenceId,
              kanaId: r.kanaId,
              score: r.score,
            })),
          })
        }
      }}
    />
  )
}

/** Today's review session: due cards one at a time, each answer sent as soon as it is given. */
export function ReviewPage() {
  const navigate = useNavigate()
  const due = useDueCards()
  const dueMistakes = useDueMistakes()
  const submit = useSubmitReview()
  const [index, setIndex] = useState(0)
  const [fixing, setFixing] = useState<Mistake[] | null>(null)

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
  const mistakesDue = dueMistakes.data?.mistakes ?? []
  const fixable = mistakeParts(mistakesDue).length > 0

  if (fixing) {
    return (
      <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
        {back}
        <FixMistakes mistakes={fixing} onBack={() => navigate('/today')} />
      </Flex>
    )
  }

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
              : fixable
                ? 'No cards due. Some mistakes are waiting.'
                : 'Nothing to review right now.'}
          </p>
          {fixable && (
            <Button
              type="button"
              variant="coral"
              className="w-full"
              onClick={() => setFixing(mistakesDue)}
            >
              Fix your mistakes ({dueMistakes.data!.totalDue})
            </Button>
          )}
          <Link to="/today" className="w-full">
            <Button type="button" variant={fixable ? 'secondary' : 'primary'} className="w-full">
              Back to Today
            </Button>
          </Link>
          <Link to="/mistakes" className="text-sm font-semibold text-slate-500">
            Open my mistake book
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
