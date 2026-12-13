import { useState } from 'react'
import { Flex, Segmented } from 'antd'
import { SoundOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { soundsTheSame } from '@/lib/japaneseText'
import { speak } from '@/lib/speech'
import { TypingAnswer } from './TypingAnswer'
import type { SentenceItem } from '@/types/domain'

/** Normal and slow playback for dictation (D48). */
const RATES = [
  { label: '1×', value: 1 },
  { label: '0.7×', value: 0.7 },
]

export function PlayPrompt({ text }: { text: string }) {
  const [rate, setRate] = useState(1)
  return (
    <Flex vertical gap={12} align="center">
      <Button
        type="button"
        variant="sky"
        className="h-20 w-20 rounded-full p-0 text-3xl"
        aria-label="Play the sentence"
        onClick={() => speak(text, 'ja', { rate })}
      >
        <SoundOutlined />
      </Button>
      <Segmented
        size="small"
        options={RATES}
        value={rate}
        onChange={(v) => setRate(Number(v))}
        aria-label="Playback speed"
      />
    </Flex>
  )
}

/** Dictation (D48): hear a sentence, type it in romaji or kana. */
export function DictationExercise({
  sentence,
  onDone,
}: {
  sentence: SentenceItem
  onDone: (correct: boolean) => void
}) {
  const reading = sentence.reading ?? sentence.text
  return (
    <TypingAnswer
      prompt={<PlayPrompt text={sentence.text} />}
      instruction="Type what you hear"
      answer={reading}
      matches={soundsTheSame}
      shownAnswer={`${sentence.text} (${reading})`}
      onAnswer={(correct) => onDone(correct)}
    />
  )
}
