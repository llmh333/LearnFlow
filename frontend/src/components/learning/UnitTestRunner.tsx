import { useState } from 'react'
import { Flex, Progress } from 'antd'
import { ChoiceQuestion } from './ChoiceQuestion'
import { ClozePrompt, KanaPrompt, ListenPrompt, MeaningPrompt, WordPrompt } from './KanaPrompt'
import { RubyText } from './RubyText'
import { SkillExerciseView } from './SkillExerciseView'
import { TypingAnswer } from './TypingAnswer'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { readingLang } from '@/lib/languages'
import type { TestQuestion, TestSection } from '@/lib/unitTest'

export interface PartResult {
  label: string
  correct: number
  total: number
}

const ASK = {
  meaning: 'Chọn nghĩa đúng',
  reading: 'Chọn cách đọc',
  word: 'Chọn từ đúng',
} as const

type ChoiceItem = Extract<TestQuestion, { kind: 'choice' }>

function ChoicePrompt({ question: { show, text } }: { question: ChoiceItem }) {
  switch (show) {
    case 'word':
      return <WordPrompt text={text} />
    case 'character':
      return <KanaPrompt character={text} />
    case 'meaning':
      return <MeaningPrompt meaning={text} />
    case 'audio':
      return <ListenPrompt text={text} />
  }
}

/** One question of the test: no word lookup and no translation of what is to be understood. */
function Question({
  question,
  onAnswer,
}: {
  question: TestQuestion
  onAnswer: (correct: boolean) => void
}) {
  const study = useStudyLanguage()
  const lang = study.code || undefined
  switch (question.kind) {
    case 'exercise':
      return (
        <SkillExerciseView
          exercise={question.exercise}
          onDone={(score) => onAnswer(score === 100)}
        />
      )
    case 'choice':
      return (
        <ChoiceQuestion
          prompt={<ChoicePrompt question={question} />}
          instruction={question.show === 'audio' ? 'Chọn nghĩa của từ bạn nghe' : ASK[question.ask]}
          options={question.options}
          answer={question.answer}
          optionLang={
            question.ask === 'reading'
              ? readingLang(study.code)
              : question.ask === 'word'
                ? lang
                : undefined
          }
          onAnswer={onAnswer}
        />
      )
    case 'type':
      return (
        <TypingAnswer
          prompt={<MeaningPrompt meaning={question.meaning} />}
          instruction={`Viết từ này. ${question.hint}.`}
          answer={question.answer}
          spelling={question.as === 'spelling'}
          pinyin={question.as === 'pinyin'}
          onAnswer={onAnswer}
        />
      )
    case 'cloze':
      return (
        <ChoiceQuestion
          prompt={
            <ClozePrompt
              cloze={question.question.cloze}
              translation={question.question.sentence.translationVi}
            />
          }
          instruction="Chọn phần còn thiếu"
          options={question.question.options}
          answer={question.question.answer}
          optionLang={lang}
          onAnswer={onAnswer}
        />
      )
    case 'read':
      return (
        <ChoiceQuestion
          prompt={
            <RubyText
              text={question.sentence.text}
              furigana={question.sentence.furigana}
              className="text-center text-2xl font-bold leading-loose text-slate-800 dark:text-slate-100"
            />
          }
          instruction="Chọn nghĩa đúng của câu"
          options={question.options}
          answer={question.answer}
          onAnswer={onAnswer}
        />
      )
    case 'gap':
      return (
        <ChoiceQuestion
          prompt={
            <Flex
              vertical
              gap={6}
              className="w-full rounded-2xl bg-slate-100 p-4 dark:bg-slate-800"
            >
              {question.passage.lines.map(({ speaker, sentence }, i) => (
                <p key={i} className="text-lg leading-loose text-slate-800 dark:text-slate-100">
                  {speaker && <b className="mr-2 text-sm text-slate-500">{speaker}</b>}
                  {i === question.line ? (
                    <span className="border-b-4 border-sky-400 text-base italic">
                      ({sentence.translationVi})
                    </span>
                  ) : (
                    <RubyText text={sentence.text} furigana={sentence.furigana} />
                  )}
                </p>
              ))}
            </Flex>
          }
          instruction="Chọn câu còn thiếu trong bài"
          options={question.options}
          answer={question.answer}
          optionLang={lang}
          onAnswer={onAnswer}
        />
      )
  }
}

/** Runs a unit's placement test part by part (D113) and reports how each part went. */
export function UnitTestRunner({
  sections,
  onFinish,
}: {
  sections: TestSection[]
  onFinish: (parts: PartResult[]) => void
}) {
  const [index, setIndex] = useState(0)
  const [parts, setParts] = useState<PartResult[]>(() =>
    sections.map((s) => ({ label: s.label, correct: 0, total: s.questions.length })),
  )
  const all = sections.flatMap((s, part) => s.questions.map((question) => ({ part, question })))
  const current = all[index]
  if (!current) return null

  const answer = (correct: boolean) => {
    const next = parts.map((p, i) =>
      i === current.part && correct ? { ...p, correct: p.correct + 1 } : p,
    )
    setParts(next)
    if (index + 1 >= all.length) onFinish(next)
    else setIndex(index + 1)
  }

  return (
    <Flex vertical gap={20} className="w-full">
      <Flex justify="space-between" className="text-sm font-extrabold">
        <span className="text-sky-700 dark:text-sky-300">
          Phần {current.part + 1}/{sections.length}: {sections[current.part].label}
        </span>
        <span className="text-slate-500 dark:text-slate-400">
          Câu {index + 1}/{all.length}
        </span>
      </Flex>
      <Progress
        percent={Math.round((index / all.length) * 100)}
        showInfo={false}
        strokeColor="#58cc02"
        aria-label={`Câu ${index + 1} trên ${all.length}`}
      />
      {/* A new key per question resets the picked option or the typed text. */}
      <Question key={index} question={current.question} onAnswer={answer} />
    </Flex>
  )
}
