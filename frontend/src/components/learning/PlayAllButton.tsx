import { useEffect, useRef, useState } from 'react'
import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { speechProblem } from '@/hooks/usePronunciation'
import { isSpeechSupported, speakAll } from '@/lib/speech'
import type { Passage } from '@/types/domain'

/**
 * Plays a whole passage, line by line, and stops it on a second tap. One voice reads every line, so
 * who is speaking is shown. `autoPlay` also plays it once on show. Renders nothing if the browser
 * cannot speak.
 */
export function PlayAllButton({
  passage,
  label,
  autoPlay = false,
}: {
  passage: Passage
  label: string
  autoPlay?: boolean
}) {
  const study = useStudyLanguage()
  const [line, setLine] = useState<number | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const stop = useRef<(() => void) | null>(null)

  const start = () => {
    setLine(0)
    setProblem(null)
    stop.current = speakAll(
      passage.lines.map((l) => l.sentence.text),
      study.code,
      {
        onLine: setLine,
        onEnd: (result) => {
          setLine(null)
          setProblem(speechProblem(result, study.code))
        },
      },
    )
  }

  useEffect(() => {
    if (autoPlay && isSpeechSupported()) start()
    return () => stop.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the button appears
  }, [])

  if (!isSpeechSupported()) return null
  const speaker = line === null ? null : passage.lines[line]?.speaker
  return (
    <Flex vertical gap={6} align="center">
      <Button
        type="button"
        variant="sky"
        onClick={() => {
          if (line !== null) {
            stop.current?.()
            setLine(null)
            return
          }
          start()
        }}
      >
        {line === null ? label : 'Dừng'}
      </Button>
      {speaker && <span className="text-sm font-bold text-slate-500">{speaker} đang nói</span>}
      {problem && (
        <p
          role="status"
          className="max-w-xs text-center text-sm text-amber-700 dark:text-amber-300"
        >
          {problem}
        </p>
      )}
    </Flex>
  )
}
