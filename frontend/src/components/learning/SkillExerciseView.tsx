import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'
import { ChoiceQuestion } from './ChoiceQuestion'
import { DictationExercise, PlayPrompt } from './DictationExercise'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { sameWords } from '@/lib/englishText'
import { soundsTheSame } from '@/lib/japaneseText'
import { MeaningPrompt } from './KanaPrompt'
import { PassageReader } from './PassageReader'
import { SentenceBuilder } from './SentenceBuilder'
import { ShadowingExercise } from './ShadowingExercise'
import { TypingAnswer } from './TypingAnswer'
import { WordLookupPopover } from './WordLookupPopover'
import type { Exercise } from '@/lib/skillExercises'

/** One four-skill exercise (D48); reports a score 0–100, or null for the unscored passage. */
export function SkillExerciseView({
  exercise,
  onDone,
}: {
  exercise: Exercise
  onDone: (score: number | null) => void
}) {
  const study = useStudyLanguage()
  const scored = (correct: boolean) => onDone(correct ? 100 : 0)
  switch (exercise.kind) {
    case 'dictation':
      return <DictationExercise sentence={exercise.sentence} onDone={scored} />
    case 'listenChoice':
      return (
        <ChoiceQuestion
          prompt={<PlayPrompt text={exercise.sentence.text} />}
          instruction="Pick what you heard"
          options={exercise.options}
          answer={exercise.answer}
          onAnswer={scored}
        />
      )
    case 'shadowing':
      return <ShadowingExercise sentence={exercise.sentence} onDone={onDone} />
    case 'passage':
      return (
        <Flex vertical gap={20} className="w-full">
          <PassageReader passage={exercise.passage} />
          <Button type="button" variant="primary" onClick={() => onDone(null)}>
            Continue
          </Button>
        </Flex>
      )
    case 'readChoice':
      return (
        <ChoiceQuestion
          prompt={
            <WordLookupPopover
              sentence={exercise.sentence}
              className="text-2xl font-bold leading-loose text-slate-800 dark:text-slate-100"
            />
          }
          instruction="Pick the meaning (tap a word to look it up)"
          options={exercise.options}
          answer={exercise.answer}
          onAnswer={scored}
        />
      )
    case 'build':
      return (
        <SentenceBuilder
          sentence={exercise.sentence}
          pieces={exercise.pieces}
          answer={exercise.answer}
          onDone={scored}
        />
      )
    case 'kanaListen':
      return (
        <ChoiceQuestion
          prompt={<PlayPrompt text={exercise.kana.character} />}
          instruction="Pick the kana you heard"
          options={exercise.options}
          answer={exercise.answer}
          largeOptions
          onAnswer={scored}
        />
      )
    case 'kanaRead':
      return (
        <ChoiceQuestion
          prompt={
            <span lang="ja" className="text-7xl font-bold text-slate-800 dark:text-slate-100">
              {exercise.kana.character}
            </span>
          }
          instruction="Pick how it is read"
          options={exercise.options}
          answer={exercise.answer}
          onAnswer={scored}
        />
      )
    case 'kanaWrite':
      return (
        <TypingAnswer
          prompt={
            <span className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">
              {exercise.kana.romaji}
            </span>
          }
          instruction={
            exercise.kana.script === 'KATAKANA' ? 'Type it in katakana' : 'Type it in hiragana'
          }
          answer={exercise.kana.character}
          onAnswer={scored}
        />
      )
    case 'typeReading':
      // D74: in a language with spaces, write the short sentence from its meaning.
      if (study.separatesWords) {
        return (
          <TypingAnswer
            spelling
            prompt={<MeaningPrompt meaning={exercise.sentence.translationVi} />}
            instruction="Write it in the language you study"
            answer={exercise.sentence.text}
            matches={sameWords}
            onAnswer={scored}
          />
        )
      }
      return (
        <TypingAnswer
          pinyin={study.code === 'zh'}
          prompt={
            <Flex vertical gap={4} align="center">
              <span
                lang={study.code || undefined}
                className="text-3xl font-bold text-slate-800 dark:text-slate-100"
              >
                {exercise.sentence.text}
              </span>
              <span lang="vi" className="text-sm text-slate-600 dark:text-slate-300">
                {exercise.sentence.translationVi}
              </span>
            </Flex>
          }
          instruction="Type how it is read"
          answer={exercise.sentence.reading ?? exercise.sentence.text}
          matches={study.code === 'zh' ? undefined : soundsTheSame}
          onAnswer={scored}
        />
      )
  }
}
