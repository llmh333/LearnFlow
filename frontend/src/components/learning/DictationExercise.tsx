import { useEffect, useState } from 'react'
import { Flex, message, Segmented } from 'antd'
import { SoundOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { sameWords } from '@/lib/englishText'
import { soundsTheSame } from '@/lib/japaneseText'
import { matchesSpokenPinyin } from '@/lib/pinyin'
import { speechProblem } from '@/hooks/usePronunciation'
import { speak, type SpeechPace, type SpeechResult } from '@/lib/speech'
import { TypingAnswer } from './TypingAnswer'
import type { SentenceItem } from '@/types/domain'

/** Normal and slow playback for dictation (D48). */
const PACES: { label: string; value: SpeechPace }[] = [
  { label: 'Bình thường', value: 'normal' },
  { label: 'Chậm', value: 'slow' },
]

function warnNoSound(result: SpeechResult, languageCode: string) {
  const problem = speechProblem(result, languageCode)
  if (problem) message.warning({ key: 'pronunciation', content: problem })
}

/** Speaks the text once on show; the button replays it at the chosen pace. */
export function PlayPrompt({ text }: { text: string }) {
  const study = useStudyLanguage()
  const [pace, setPace] = useState<SpeechPace>('normal')
  useEffect(() => {
    let shown = true
    void speak(text, study.code).then((result) => {
      if (shown) warnNoSound(result, study.code)
    })
    return () => {
      shown = false
    }
  }, [text, study.code])
  return (
    <Flex vertical gap={12} align="center">
      <Button
        type="button"
        variant="sky"
        className="h-20 w-20 rounded-full p-0 text-3xl"
        aria-label="Nghe câu"
        onClick={() =>
          void speak(text, study.code, { pace }).then((result) => warnNoSound(result, study.code))
        }
      >
        <SoundOutlined />
      </Button>
      <Segmented
        size="small"
        options={PACES}
        value={pace}
        onChange={setPace}
        aria-label="Tốc độ đọc"
      />
    </Flex>
  )
}

/**
 * Dictation (D48): hear a sentence, type it in romaji or kana, or in Pinyin for Chinese; in a
 * language with spaces, type its words (D74).
 */
export function DictationExercise({
  sentence,
  onDone,
}: {
  sentence: SentenceItem
  onDone: (correct: boolean) => void
}) {
  const study = useStudyLanguage()
  const reading = sentence.reading ?? sentence.text
  if (study.separatesWords) {
    return (
      <TypingAnswer
        spelling
        prompt={<PlayPrompt text={sentence.text} />}
        instruction="Gõ lại câu bạn nghe được"
        answer={sentence.text}
        matches={sameWords}
        onAnswer={(correct) => onDone(correct)}
      />
    )
  }
  const pinyin = study.code === 'zh'
  return (
    <TypingAnswer
      pinyin={pinyin}
      prompt={<PlayPrompt text={sentence.text} />}
      instruction="Gõ lại câu bạn nghe được"
      answer={reading}
      matches={
        pinyin
          ? matchesSpokenPinyin
          : (typed, answer) => soundsTheSame(typed, answer, sentence.furigana)
      }
      shownAnswer={`${sentence.text} (${reading})`}
      onAnswer={(correct) => onDone(correct)}
    />
  )
}
