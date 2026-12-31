import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'
import { ChoiceQuestion } from './ChoiceQuestion'
import { DictationExercise, PlayPrompt } from './DictationExercise'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { sameWords } from '@/lib/englishText'
import { soundsTheSame } from '@/lib/japaneseText'
import { readingLang } from '@/lib/languages'
import { isSpeechSupported, spokenText } from '@/lib/speech'
import { MeaningPrompt } from './KanaPrompt'
import { PassageLines } from './PassageLines'
import { PassageReader } from './PassageReader'
import { PlayAllButton } from './PlayAllButton'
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
          instruction="Chọn nghĩa của câu bạn vừa nghe"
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
          <PassageReader passage={exercise.passage} startPlain={exercise.review} />
          <Button type="button" variant="primary" onClick={() => onDone(null)}>
            Tiếp tục
          </Button>
        </Flex>
      )
    case 'passageChoice': {
      const listening = exercise.skill === 'LISTENING'
      // Without a voice the text is shown instead: worth answering, but not a listening score.
      const heard = listening && isSpeechSupported()
      return (
        <ChoiceQuestion
          prompt={
            heard ? (
              <PlayAllButton
                passage={exercise.passage}
                label="Nghe cả đoạn"
                // The second question is about the passage just heard: replaying is up to the learner.
                autoPlay={exercise.instruction !== exercise.passage.question}
              />
            ) : (
              <PassageLines passage={exercise.passage} />
            )
          }
          instruction={
            heard
              ? `Nghe rồi trả lời. ${exercise.instruction}`
              : listening
                ? `Trình duyệt này không đọc được thành tiếng, nên bạn đọc đoạn này; câu này không tính điểm nghe. ${exercise.instruction}`
                : exercise.instruction
          }
          options={exercise.options}
          answer={exercise.answer}
          onAnswer={listening && !heard ? () => onDone(null) : scored}
        />
      )
    }
    case 'wordListen':
      return (
        <ChoiceQuestion
          prompt={<PlayPrompt text={spokenText(exercise.word, study.code)} />}
          instruction={study.code === 'zh' ? 'Chọn Pinyin bạn vừa nghe' : 'Chọn từ bạn vừa nghe'}
          options={exercise.options}
          answer={exercise.answer}
          optionLang={readingLang(study.code)}
          onAnswer={scored}
        />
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
          instruction="Chọn nghĩa đúng (chạm vào từ để tra)"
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
          instruction="Chọn chữ bạn vừa nghe"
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
          instruction="Chọn cách đọc"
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
            exercise.kana.script === 'KATAKANA' ? 'Gõ bằng Katakana' : 'Gõ bằng Hiragana'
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
            instruction="Viết câu này bằng ngôn ngữ bạn đang học"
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
          instruction="Gõ cách đọc"
          answer={exercise.sentence.reading ?? exercise.sentence.text}
          matches={
            study.code === 'zh'
              ? undefined
              : (typed, answer) => soundsTheSame(typed, answer, exercise.sentence.furigana)
          }
          onAnswer={scored}
        />
      )
  }
}
