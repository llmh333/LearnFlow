import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { IconVolume2 } from '@/assets'
import { isSpeechSupported, speak } from '@/lib/speech'
import { cn } from '@/lib/cn'

interface PronounceButtonProps {
  word: string
  languageCode: string
  size?: number
  className?: string
}

/** Plays `word` aloud via the browser's built-in text-to-speech (see lib/speech.ts) — a "listen"
 * button for the word/meaning views on the Review and Vocabulary pages. Renders nothing if the
 * browser has no speech synthesis support. */
export function PronounceButton({
  word,
  languageCode,
  size = 20,
  className,
}: PronounceButtonProps) {
  const [speaking, setSpeaking] = useState(false)

  if (!isSpeechSupported()) return null

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={(event) => {
        event.stopPropagation()
        speak(word, languageCode, {
          onStart: () => setSpeaking(true),
          onEnd: () => setSpeaking(false),
        })
      }}
      className={cn(
        // `!`: cn() does not merge classes, so these must win over the ghost variant's colours.
        'shrink-0 !bg-sky-100 !text-sky-700 hover:!bg-sky-200 dark:!bg-sky-950 dark:!text-sky-300 dark:hover:!bg-sky-900',
        speaking && 'animate-pulse-subtle',
        className,
      )}
      title="Listen"
      aria-label="Listen to pronunciation"
    >
      <IconVolume2 size={size} />
    </Button>
  )
}
