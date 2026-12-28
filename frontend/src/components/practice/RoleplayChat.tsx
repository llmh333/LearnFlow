import { useEffect, useRef, useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Flex } from 'antd'
import { SoundOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { RubyText } from '@/components/learning/RubyText'
import { ShadowingExercise } from '@/components/learning/ShadowingExercise'
import type { ExerciseResult } from '@/components/learning/SkillPartRunner'
import { cn } from '@/lib/cn'
import { isSpeechSupported, speak } from '@/lib/speech'
import type { Passage, SentenceItem } from '@/types/domain'

function Bubble({
  speaker,
  sentence,
  mine,
  active = false,
}: {
  speaker: string | null
  sentence: SentenceItem
  mine: boolean
  active?: boolean
}) {
  return (
    <Flex justify={mine ? 'flex-end' : 'flex-start'}>
      <Flex
        vertical
        gap={2}
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-2',
          mine
            ? 'rounded-br-sm bg-[#58cc02]/15 dark:bg-[#58cc02]/20'
            : 'rounded-bl-sm bg-slate-100 dark:bg-slate-800',
          active && 'ring-2 ring-sky-400',
        )}
      >
        <span className="text-xs font-bold text-slate-500">
          {speaker ?? ''}
          {mine && '(bạn)'}
        </span>
        <RubyText
          text={sentence.text}
          reading={sentence.reading}
          furigana={sentence.furigana}
          className="text-lg font-bold leading-loose text-slate-800 dark:text-slate-100"
        />
        <span lang="vi" className="text-sm text-slate-600 dark:text-slate-300">
          {sentence.translationVi}
        </span>
      </Flex>
    </Flex>
  )
}

/** The other person's line: read aloud, then the dialogue moves on. */
function PartnerTurn({
  speaker,
  sentence,
  onNext,
}: {
  speaker: string | null
  sentence: SentenceItem
  onNext: () => void
}) {
  const study = useStudyLanguage()
  const next = useRef(onNext)
  next.current = onNext
  useEffect(() => {
    // Move on by itself once the line is spoken; "Continue" covers browsers without a voice.
    // An end that arrives after this turn is gone (cancelled, or "Continue" pressed) is ignored.
    let active = true
    speak(sentence.text, study.code, {
      onEnd: () => {
        if (active) next.current()
      },
    })
    return () => {
      active = false
      if (isSpeechSupported()) window.speechSynthesis.cancel()
    }
  }, [sentence.text, study.code])

  return (
    <Flex vertical gap={12}>
      <Bubble speaker={speaker} sentence={sentence} mine={false} active />
      <Flex gap={8} justify="center">
        <Button
          type="button"
          variant="sky"
          size="icon"
          className="text-xl"
          aria-label="Nghe lại"
          onClick={() => speak(sentence.text, study.code)}
        >
          <SoundOutlined />
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onNext}>
          Tiếp tục
        </Button>
      </Flex>
    </Flex>
  )
}

/**
 * Role-play of a dialogue (D57): the other lines are read aloud, the learner says theirs and gets
 * a score (D50). `challenge` shows only the meaning of the learner's lines.
 */
export function RoleplayChat({
  passage,
  role,
  challenge,
  onFinish,
}: {
  passage: Passage
  role: string
  challenge: boolean
  onFinish: (results: ExerciseResult[]) => void
}) {
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<ExerciseResult[]>([])
  // The line being played, read by late callbacks: each line moves the dialogue on only once.
  const current = useRef(0)
  const lines = passage.lines
  const line = lines[index]

  const advance = (from: number, all: ExerciseResult[]) => {
    if (from !== current.current) return
    if (from + 1 >= lines.length) {
      current.current = -1
      onFinish(all)
      return
    }
    current.current = from + 1
    setResults(all)
    setIndex(from + 1)
  }

  /** The learner's line, scored or skipped (null), then the dialogue goes on. */
  const say = (score: number | null) =>
    advance(index, [
      ...results,
      { index, sentenceId: line!.sentence.id, text: line!.sentence.text, score },
    ])

  return (
    <Flex vertical gap={12} className="w-full">
      {lines.slice(0, index).map((l, i) => (
        <Bubble key={i} speaker={l.speaker} sentence={l.sentence} mine={l.speaker === role} />
      ))}
      {line &&
        (line.speaker === role ? (
          <Flex
            vertical
            className="rounded-2xl border-2 border-dashed border-[#58cc02] p-4"
            aria-label="Lượt của bạn"
            role="group"
          >
            <ShadowingExercise
              key={index}
              sentence={line.sentence}
              challenge={challenge}
              instruction={
                challenge ? 'Lượt của bạn: nói câu này' : 'Lượt của bạn: nói câu này theo trí nhớ'
              }
              onDone={(score) => say(score)}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 self-center"
              onClick={() => say(null)}
            >
              Bỏ qua câu này
            </Button>
          </Flex>
        ) : (
          <PartnerTurn
            key={index}
            speaker={line.speaker}
            sentence={line.sentence}
            onNext={() => advance(index, results)}
          />
        ))}
    </Flex>
  )
}
