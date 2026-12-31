import { useEffect, useRef, useState } from 'react'
import { Flex } from 'antd'
import { Button } from '@/components/ui/Button'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { isSpeechSupported, speakAll } from '@/lib/speech'
import type { Passage } from '@/types/domain'

/**
 * Plays a whole passage, line by line, and stops it on a second tap. One voice reads every line, so
 * who is speaking is shown. Renders nothing if the browser cannot speak.
 */
export function PlayAllButton({ passage, label }: { passage: Passage; label: string }) {
  const study = useStudyLanguage()
  const [line, setLine] = useState<number | null>(null)
  const stop = useRef<(() => void) | null>(null)

  useEffect(() => () => stop.current?.(), [])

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
          setLine(0)
          stop.current = speakAll(
            passage.lines.map((l) => l.sentence.text),
            study.code,
            { onLine: setLine, onEnd: () => setLine(null) },
          )
        }}
      >
        {line === null ? label : 'Dừng'}
      </Button>
      {speaker && <span className="text-sm font-bold text-slate-500">{speaker} đang nói</span>}
    </Flex>
  )
}
