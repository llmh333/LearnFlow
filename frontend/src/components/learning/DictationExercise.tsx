import { useState } from 'react'
import { Flex, message, Segmented } from 'antd'
import { SoundOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { sameWords } from '@/lib/englishText'
import { soundsTheSame } from '@/lib/japaneseText'
import { matchesSpokenPinyin } from '@/lib/pinyin'
import { usePronunciation } from '@/hooks/usePronunciation'
import type { SpeechPace } from '@/lib/speech'
import { TypingAnswer } from './TypingAnswer'
import type { SentenceItem } from '@/types/domain'

/** Normal and slow playback for dictation (D48). */
const PACES: { label: string; value: SpeechPace }[] = [
  { label: 'Bình thường', value: 'normal' },
  { label: 'Chậm', value: 'slow' },
]

export function PlayPrompt({ text }: { text: string }) {
  const study = useStudyLanguage()
  const [pace, setPace] = useState<SpeechPace>('normal')
  const { play } = usePronunciation(text, study.code)
  return (
    <Flex vertical gap={12} align="center">
      <Button
        type="button"
        variant="sky"
        className="h-20 w-20 rounded-full p-0 text-3xl"
        aria-label="Nghe câu"
        onClick={() =>
          void play(pace).then((problem) => {
            if (problem) message.warning({ key: 'pronunciation', content: problem })
          })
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
