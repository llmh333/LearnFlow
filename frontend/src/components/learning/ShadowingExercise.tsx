import { useEffect, useRef, useState } from 'react'
import { Flex } from 'antd'
import { AudioOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { cn } from '@/lib/cn'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { wordOverlapScore } from '@/lib/englishText'
import { pronunciationScore, scoreBand, type ScoreBand } from '@/lib/japaneseText'
import {
  giveMicConsent,
  hasMicConsent,
  isRecognitionSupported,
  listenOnce,
  type RecognitionFailure,
  type RecognitionSession,
} from '@/lib/speechRecognition'
import { RubyText } from './RubyText'
import type { SentenceItem } from '@/types/domain'

const BAND_TEXT: Record<ScoreBand, string> = {
  good: 'Great!',
  close: 'Almost there',
  retry: 'Try again',
}

const FAILURE_TEXT: Record<RecognitionFailure, string> = {
  'no-speech': 'Nothing was heard. Tap the mic and say the sentence.',
  'not-allowed': 'The microphone is blocked. Allow it in the browser, or rate yourself below.',
  error: 'Speech recognition failed. Try again, or rate yourself below.',
}

/** How a learner rates themself where recognition is missing (D50). */
const SELF_RATINGS = [
  { label: 'I said it well', score: 100 },
  { label: 'Almost', score: 65 },
  { label: 'Not yet', score: 30 },
] as const

/** D51: what happens to the learner's voice, shown before the mic is first used. */
export function MicNotice({
  open,
  onAccept,
  onClose,
}: {
  open: boolean
  onAccept: () => void
  onClose: () => void
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Before you use the microphone">
      <Flex vertical gap={16}>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          Your browser turns your voice into text to score your pronunciation. In Chrome this sends
          the audio to Google for recognition. LearnFlow does not record or store your voice.
        </p>
        <Flex gap={8} justify="end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Not now
          </Button>
          <Button type="button" variant="primary" onClick={onAccept}>
            I understand
          </Button>
        </Flex>
      </Flex>
    </Dialog>
  )
}

/**
 * Shadowing (D48): listen, say the sentence, see a soft score (D50). Without speech recognition,
 * or when the mic fails, the learner rates themself. Reports the best score of their tries.
 */
export function ShadowingExercise({
  sentence,
  onDone,
  challenge = false,
  instruction = 'Listen, then say it aloud',
}: {
  sentence: SentenceItem
  onDone: (score: number) => void
  /** Show only the meaning: the learner says the sentence from memory (role-play, D57). */
  challenge?: boolean
  instruction?: string
}) {
  const study = useStudyLanguage()
  const supported = isRecognitionSupported()
  const [hint, setHint] = useState(false)
  const showText = !challenge || hint
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState<{ text: string; score: number } | null>(null)
  const [best, setBest] = useState<number | null>(null)
  const [failure, setFailure] = useState<RecognitionFailure | null>(null)
  const session = useRef<RecognitionSession | null>(null)

  useEffect(() => () => session.current?.cancel(), [])

  const listen = () => {
    if (!hasMicConsent()) {
      setNoticeOpen(true)
      return
    }
    setFailure(null)
    setListening(true)
    const s = listenOnce(study.speechLocale || undefined)
    session.current = s
    s.result
      .then((alternatives) => {
        const scored = alternatives.map((text) => ({
          text,
          // D74: words heard in order where words are spaced; sound similarity for Japanese (D50).
          score: study.separatesWords
            ? wordOverlapScore(text, sentence.text)
            : pronunciationScore(text, sentence.text, sentence.reading),
        }))
        const top = scored.reduce((a, b) => (b.score > a.score ? b : a))
        setHeard(top)
        setBest((prev) => Math.max(prev ?? 0, top.score))
      })
      .catch((reason: RecognitionFailure) => setFailure(reason))
      .finally(() => setListening(false))
  }

  const selfRate = !supported || failure === 'not-allowed' || failure === 'error'

  return (
    <Flex vertical gap={20} align="center" className="w-full">
      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{instruction}</p>
      <Flex vertical gap={4} align="center">
        {showText && (
          <Flex align="center" gap={8}>
            <RubyText
              text={sentence.text}
              reading={sentence.reading}
              furigana={sentence.furigana}
              className="text-2xl font-bold leading-loose text-slate-800 dark:text-slate-100"
            />
            <PronounceButton word={sentence.text} languageCode={study.code} size={18} />
          </Flex>
        )}
        <span
          lang="vi"
          className={
            showText
              ? 'text-sm text-slate-600 dark:text-slate-300'
              : 'text-xl font-bold text-slate-800 dark:text-slate-100'
          }
        >
          {sentence.translationVi}
        </span>
        {!showText && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setHint(true)}>
            Show the sentence
          </Button>
        )}
      </Flex>

      {supported && (
        <Button
          type="button"
          variant={listening ? 'coral' : 'sky'}
          className="h-16 w-16 rounded-full p-0 text-2xl"
          aria-label={listening ? 'Listening' : 'Speak'}
          disabled={listening}
          onClick={listen}
        >
          <AudioOutlined className={cn(listening && 'animate-pulse')} />
        </Button>
      )}
      {listening && <p className="text-sm text-slate-500">Listening…</p>}
      {failure && (
        <p role="alert" className="max-w-md text-center text-sm text-red-600">
          {FAILURE_TEXT[failure]}
        </p>
      )}

      {heard && (
        <Flex vertical gap={4} align="center" role="status">
          <span className="text-lg font-extrabold">
            {BAND_TEXT[scoreBand(heard.score)]} · {heard.score}%
          </span>
          <span className="text-sm text-slate-500">
            Heard: <span lang={study.code || undefined}>{heard.text}</span>
          </span>
        </Flex>
      )}

      {selfRate ? (
        <Flex vertical gap={8} className="w-full max-w-md">
          <p className="text-center text-sm text-slate-500">Say it aloud, then rate yourself.</p>
          {SELF_RATINGS.map((r) => (
            <Button key={r.label} type="button" variant="outline" onClick={() => onDone(r.score)}>
              {r.label}
            </Button>
          ))}
        </Flex>
      ) : (
        best !== null && (
          <Button
            type="button"
            variant="primary"
            className="w-full max-w-md"
            onClick={() => onDone(best)}
          >
            Continue
          </Button>
        )
      )}

      <MicNotice
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        onAccept={() => {
          giveMicConsent()
          setNoticeOpen(false)
          listen()
        }}
      />
    </Flex>
  )
}
