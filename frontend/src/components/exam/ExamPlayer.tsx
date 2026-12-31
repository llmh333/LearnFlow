import { useEffect, useRef, useState } from 'react'
import { Alert, Flex, Radio } from 'antd'
import { SoundOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { useConfirm } from '@/hooks/useConfirm'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { speechProblem } from '@/hooks/usePronunciation'
import { cn } from '@/lib/cn'
import { clock, firstQuestion, type ExamRun } from '@/lib/exam'
import { speakAll } from '@/lib/speech'
import type { ExamGroup, ExamPaper, ExamQuestion, ExamSection } from '@/types/domain'
import { ExamText } from './ExamText'

const PITCH = { narrator: 1, man: 0.7, woman: 1.3 }
const SPOKEN_NUMBERS = ['いち', 'に', 'さん', 'よん']

/** Time left in the section; `onEnd` runs once it is up. */
function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= endsAt) onEnd()
    }, 1000)
    return () => clearInterval(timer)
  }, [endsAt, onEnd])
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return (
    <span
      role="timer"
      aria-label="Thời gian còn lại"
      className={cn(
        'text-lg font-extrabold tabular-nums',
        left <= 60 ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100',
      )}
    >
      {clock(left)}
    </span>
  )
}

/** Before a section: what is in it, and a sound check before the listening part. */
function SectionIntro({
  section,
  onStart,
  onSkip,
}: {
  section: ExamSection
  onStart: () => void
  onSkip: () => void
}) {
  const study = useStudyLanguage()
  const [problem, setProblem] = useState<string | null>(null)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  return (
    <Flex vertical gap={16} className="text-slate-600 dark:text-slate-300">
      <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
        Phần tiếp theo: {section.name}
      </h2>
      <p>
        {section.minutes} phút, {section.groups.reduce((n, g) => n + g.questions.length, 0)} câu.
        Bạn nghỉ một chút cũng được, đồng hồ chỉ chạy khi bạn bấm bắt đầu.
      </p>
      {section.listening && (
        <>
          <p>Mỗi câu chỉ nghe được một lần. Hãy đeo tai nghe hoặc bật loa rồi nghe thử trước.</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setProblem(null)
              stop.current = speakAll(['これから、はじめます。'], study.code, {
                onEnd: (result) => setProblem(speechProblem(result, study.code)),
              })
            }}
          >
            <SoundOutlined /> Nghe thử
          </Button>
          {problem && <Alert type="warning" showIcon message={problem} />}
        </>
      )}
      <Button type="button" variant="primary" onClick={onStart}>
        Bắt đầu phần này
      </Button>
      {section.listening && (
        <Button type="button" variant="ghost" onClick={onSkip}>
          Bỏ phần nghe và nộp bài
        </Button>
      )}
    </Flex>
  )
}

/** The recording of a question, then its options when they are only heard. */
function recording(question: ExamQuestion, spoken: boolean) {
  return [
    ...question.script.map((line) => ({ text: line.text, pitch: PITCH[line.who] })),
    ...(spoken
      ? question.options.map((o, i) => ({ text: `${SPOKEN_NUMBERS[i]}。${o}`, pitch: 1 }))
      : []),
  ].map((line) => ({ ...line, text: line.text.replace(/\[[^\]]*\]/g, '') }))
}

function GroupQuestions({
  group,
  first,
  run,
  onChange,
}: {
  group: ExamGroup
  first: number
  run: ExamRun
  onChange: (change: (run: ExamRun) => ExamRun) => void
}) {
  const study = useStudyLanguage()
  const [playing, setPlaying] = useState<number | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  function play(at: number, question: ExamQuestion) {
    // Playing another question ends this one, so a voice that hangs cannot block the rest.
    stop.current?.()
    const lines = recording(question, group.spoken)
    setProblem(null)
    setPlaying(at)
    onChange((r) => ({ ...r, heard: [...r.heard, at] }))
    stop.current = speakAll(
      lines.map((l) => l.text),
      study.code,
      {
        pitch: (i) => lines[i].pitch,
        onEnd: (result) => {
          setPlaying(null)
          const why = speechProblem(result, study.code)
          setProblem(why)
          // Nothing was heard through no fault of the learner: let them play it again.
          if (why) onChange((r) => ({ ...r, heard: r.heard.filter((q) => q !== at) }))
        },
      },
    )
  }

  return (
    <Flex vertical gap={20}>
      <Flex vertical gap={4}>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{group.name}</h2>
        <p className="text-slate-600 dark:text-slate-300">{group.ask}</p>
      </Flex>
      {group.text && (
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 text-lg leading-loose text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <ExamText text={group.text} />
        </div>
      )}
      {problem && <Alert type="warning" showIcon message={problem} />}
      <ol className="flex flex-col gap-6">
        {group.questions.map((question, i) => {
          const at = first + i
          return (
            <li key={at}>
              <Flex vertical gap={12}>
                <p className="text-lg leading-loose text-slate-800 dark:text-slate-100">
                  <b className="mr-2">Câu {at + 1}</b>
                  {question.text && <ExamText text={question.text} />}
                </p>
                {question.script.length > 0 && (
                  <Button
                    type="button"
                    variant="sky"
                    className="self-start"
                    aria-label={`Nghe câu ${at + 1}`}
                    disabled={run.heard.includes(at)}
                    onClick={() => play(at, question)}
                  >
                    <SoundOutlined />
                    {playing === at ? 'Đang phát' : run.heard.includes(at) ? 'Đã nghe' : 'Nghe'}
                  </Button>
                )}
                <Radio.Group
                  aria-label={`Câu ${at + 1}`}
                  value={run.answers[at] || undefined}
                  onChange={(e) =>
                    onChange((r) => ({
                      ...r,
                      answers: r.answers.map((a, q) => (q === at ? e.target.value : a)),
                    }))
                  }
                >
                  <Flex vertical gap={4}>
                    {question.options.map((option, o) => (
                      <Radio key={o} value={o + 1} className="py-1.5 text-lg">
                        {group.spoken ? o + 1 : <ExamText text={option} />}
                      </Radio>
                    ))}
                  </Flex>
                </Radio.Group>
              </Flex>
            </li>
          )
        })}
      </ol>
    </Flex>
  )
}

/** One exam in progress (D127): sections against the clock, nothing marked until the end. */
export function ExamPlayer({
  paper,
  run,
  onChange,
  onStart,
  onSkip,
  onClose,
  onQuit,
}: {
  paper: ExamPaper
  run: ExamRun
  onChange: (change: (run: ExamRun) => ExamRun) => void
  onStart: () => void
  onSkip: () => void
  /** The section is over. */
  onClose: () => void
  onQuit: () => void
}) {
  const { confirm, ConfirmModal } = useConfirm()
  const [group, setGroup] = useState(0)
  const top = useRef<HTMLDivElement>(null)
  const section = paper.sections[run.section]

  if (run.endsAt === null) {
    return <SectionIntro section={section} onStart={onStart} onSkip={onSkip} />
  }

  const start = firstQuestion(paper, run.section, 0)
  const count = section.groups.reduce((n, g) => n + g.questions.length, 0)
  const blank = run.answers.slice(start, start + count).filter((a) => a === 0).length
  const last = group === section.groups.length - 1
  const go = (to: number) => {
    setGroup(to)
    top.current?.scrollIntoView()
  }
  return (
    <Flex vertical gap={20} ref={top} className="scroll-mt-16">
      {ConfirmModal}
      <Flex
        align="center"
        justify="space-between"
        gap={12}
        className="sticky top-16 z-10 -mx-4 border-b-2 border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
      >
        <Flex vertical>
          <b className="text-slate-800 dark:text-slate-100">{section.name}</b>
          <span className="text-sm text-slate-600 dark:text-slate-300">
            Đã trả lời {count - blank}/{count}
          </span>
        </Flex>
        <Countdown endsAt={run.endsAt} onEnd={onClose} />
      </Flex>
      <GroupQuestions
        key={`${run.section}.${group}`}
        group={section.groups[group]}
        first={firstQuestion(paper, run.section, group)}
        run={run}
        onChange={onChange}
      />
      <Flex justify="space-between" gap={12}>
        <Button
          type="button"
          variant="secondary"
          disabled={group === 0}
          onClick={() => go(group - 1)}
        >
          Dạng trước
        </Button>
        {last ? (
          <Button
            type="button"
            variant="primary"
            onClick={async () => {
              const sure = await confirm({
                title: 'Nộp phần này?',
                description:
                  blank > 0
                    ? `Còn ${blank} câu chưa trả lời. Nộp rồi thì không quay lại được.`
                    : 'Nộp rồi thì không quay lại được.',
                confirmText: 'Nộp',
                cancelText: 'Làm tiếp',
              })
              if (sure) onClose()
            }}
          >
            Nộp phần này
          </Button>
        ) : (
          <Button type="button" variant="primary" onClick={() => go(group + 1)}>
            Dạng tiếp
          </Button>
        )}
      </Flex>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="self-center"
        onClick={async () => {
          const sure = await confirm({
            title: 'Bỏ lượt thi này?',
            variant: 'danger',
            description: 'Các câu bạn đã làm sẽ mất.',
            confirmText: 'Bỏ lượt thi',
            cancelText: 'Làm tiếp',
          })
          if (sure) onQuit()
        }}
      >
        Bỏ lượt thi
      </Button>
    </Flex>
  )
}
