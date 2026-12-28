import { message } from 'antd'
import { Button } from '@/components/ui/Button'
import { IconVolume2 } from '@/assets'
import { usePronunciation } from '@/hooks/usePronunciation'
import { isSpeechSupported } from '@/lib/speech'
import { cn } from '@/lib/cn'

interface PronounceButtonProps {
  word: string
  languageCode: string
  size?: number
  className?: string
}

/** Plays `word` aloud via the browser's built-in text-to-speech (see lib/speech.ts) — a "listen"
 * button for words and sentences. Tapping again plays it slower. Renders nothing if the browser has
 * no speech synthesis support. */
export function PronounceButton({
  word,
  languageCode,
  size = 20,
  className,
}: PronounceButtonProps) {
  const { play, speaking, nextPace } = usePronunciation(word, languageCode)

  if (!isSpeechSupported()) return null

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={(event) => {
        event.stopPropagation()
        void play().then((problem) => {
          if (problem) message.warning({ key: 'pronunciation', content: problem })
        })
      }}
      className={cn(
        // `!`: cn() does not merge classes, so these must win over the ghost variant's colours.
        'shrink-0 !bg-sky-100 !text-sky-700 hover:!bg-sky-200 dark:!bg-sky-950 dark:!text-sky-300 dark:hover:!bg-sky-900',
        speaking && 'animate-pulse-subtle',
        className,
      )}
      title={nextPace === 'slow' ? 'Nghe chậm' : 'Nghe'}
      aria-label={nextPace === 'slow' ? 'Nghe phát âm chậm' : 'Nghe phát âm'}
    >
      <IconVolume2 size={size} />
    </Button>
  )
}
