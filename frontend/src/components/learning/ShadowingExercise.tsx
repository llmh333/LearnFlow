import { useEffect, useRef, useState } from 'react'
import { Flex } from 'antd'
import { AudioOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { PronounceButton } from '@/components/ui/PronounceButton'
import { cn } from '@/lib/cn'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { scoreBand, type ScoreBand } from '@/lib/japaneseText'
import { speechScore, type SpeechIssue, type SpeechScore } from '@/lib/speechScore'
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
  good: 'Rất tốt!',
  close: 'Gần đúng rồi',
  retry: 'Thử lại nhé',
}

/** Why a transcript that matches most of the sentence is still not "very good". */
const ISSUE_TEXT: Record<SpeechIssue, string> = {
  negation: 'Phần phủ định khác câu mẫu nên nghĩa đã đổi. Nghe lại mẫu rồi nói lại nhé.',
  number: 'Con số khác câu mẫu.',
  grammar: 'Trợ từ, thì hoặc dạng từ khác câu mẫu.',
}
const MAX_CHANGES = 3

function changeText({ expected, heard }: SpeechScore['changes'][number]): string {
  if (!heard) return `Thiếu “${expected}”`
  if (!expected) return `Thừa “${heard}”`
  return `Câu mẫu là “${expected}”, máy nghe được “${heard}”`
}

const FAILURE_TEXT: Record<RecognitionFailure, string> = {
  'no-speech': 'Chưa nghe thấy gì. Bấm micro rồi nói lại câu này.',
  'not-allowed': 'Micro đang bị chặn. Hãy cho phép trong trình duyệt, hoặc tự chấm ở dưới.',
  error: 'Chưa nhận được giọng nói. Thử lại, hoặc tự chấm ở dưới.',
}

/** How a learner rates themself where recognition is missing (D50). */
const SELF_RATINGS = [
  { label: 'Tôi nói tốt', score: 100 },
  { label: 'Gần được', score: 65 },
  { label: 'Chưa được', score: 30 },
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
    <Dialog open={open} onClose={onClose} title="Trước khi dùng micro">
      <Flex vertical gap={16}>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          Trình duyệt đổi giọng nói của bạn thành chữ để chấm phát âm. Với Chrome, âm thanh được gửi
          tới Google để nhận dạng. LearnFlow không ghi âm và không lưu giọng nói của bạn.
        </p>
        <Flex gap={8} justify="end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Để sau
          </Button>
          <Button type="button" variant="primary" onClick={onAccept}>
            Tôi hiểu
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
  instruction = 'Nghe rồi nói lại thành tiếng',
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
  const [heard, setHeard] = useState<SpeechScore | null>(null)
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
        const scored = alternatives.map((text) => speechScore(text, sentence, study))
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
            <PronounceButton word={sentence.text} languageCode={study.code} />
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
            Hiện câu
          </Button>
        )}
      </Flex>

      {supported && (
        <Button
          type="button"
          variant={listening ? 'coral' : 'sky'}
          className="h-16 w-16 rounded-full p-0 text-2xl"
          aria-label={listening ? 'Đang nghe' : 'Nói'}
          disabled={listening}
          onClick={listen}
        >
          <AudioOutlined className={cn(listening && 'animate-pulse')} />
        </Button>
      )}
      {listening && <p className="text-sm text-slate-500">Đang nghe…</p>}
      {failure && (
        <p role="alert" className="max-w-md text-center text-sm text-red-600">
          {FAILURE_TEXT[failure]}
        </p>
      )}

      {heard && (
        <Flex vertical gap={4} align="center" role="status">
          <span className="text-lg font-extrabold">
            {BAND_TEXT[scoreBand(heard.score)]} · khớp {heard.score}%
          </span>
          <span className="text-sm text-slate-500">
            Nghe được: <span lang={study.code || undefined}>{heard.text}</span>
          </span>
          {heard.issue && (
            <Flex
              vertical
              gap={2}
              align="center"
              className="max-w-md text-center text-sm font-semibold text-red-600"
            >
              <span>{ISSUE_TEXT[heard.issue]}</span>
              {heard.changes.slice(0, MAX_CHANGES).map((c, i) => (
                <span key={i}>{changeText(c)}</span>
              ))}
            </Flex>
          )}
          <span className="text-xs text-slate-500">
            Điểm so lời máy nghe được với câu mẫu, không chấm giọng hay thanh điệu.
          </span>
        </Flex>
      )}

      {selfRate ? (
        <Flex vertical gap={8} className="w-full max-w-md">
          <p className="text-center text-sm text-slate-500">Nói thành tiếng rồi tự chấm.</p>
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
            Tiếp tục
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
