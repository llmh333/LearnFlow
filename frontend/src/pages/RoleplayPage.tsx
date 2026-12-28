import { useEffect, useRef, useState } from 'react'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Radio, Segmented, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import type { ExerciseResult } from '@/components/learning/SkillPartRunner'
import { PracticeResults } from '@/components/practice/PracticeResults'
import { RoleplayChat } from '@/components/practice/RoleplayChat'
import { useDialogues, useFinishPractice } from '@/hooks/usePractice'
import { isSpeechSupported, speakAll } from '@/lib/speech'
import type { Dialogue } from '@/types/domain'

type Level = 'TEXT' | 'CHALLENGE'

function speakersOf(d: Dialogue): string[] {
  return [...new Set(d.passage.lines.map((l) => l.speaker).filter((s): s is string => !!s))]
}

function Setup({
  dialogue,
  initialRole,
  onStart,
}: {
  dialogue: Dialogue
  initialRole: string
  onStart: (role: string, level: Level) => void
}) {
  const roles = speakersOf(dialogue)
  const [role, setRole] = useState(initialRole)
  const [level, setLevel] = useState<Level>('TEXT')
  const lines = dialogue.passage.lines.filter((l) => l.speaker === role).length

  return (
    <Flex vertical gap={20}>
      <Flex vertical gap={8}>
        <span id="roleplay-role" className="text-sm font-bold text-slate-600 dark:text-slate-300">
          Vai của bạn
        </span>
        <Radio.Group
          aria-labelledby="roleplay-role"
          value={role}
          onChange={(e) => setRole(e.target.value as string)}
        >
          <Flex vertical gap={8}>
            {roles.map((r) => (
              <Radio key={r} value={r}>
                {r}
              </Radio>
            ))}
          </Flex>
        </Radio.Group>
        <span className="text-xs text-slate-500">
          Bạn nói {lines} câu, ứng dụng đọc phần còn lại.
        </span>
      </Flex>
      <Flex vertical gap={8}>
        <span id="roleplay-level" className="text-sm font-bold text-slate-600 dark:text-slate-300">
          Mức độ
        </span>
        <Segmented
          aria-label="Mức độ"
          block
          value={level}
          onChange={(v) => setLevel(v as Level)}
          options={[
            { label: 'Có chữ', value: 'TEXT' },
            { label: 'Thử thách', value: 'CHALLENGE' },
          ]}
        />
        <span className="text-xs text-slate-500">
          {level === 'TEXT'
            ? 'Câu của bạn hiện bằng chữ.'
            : 'Chỉ hiện nghĩa: bạn nói câu của mình theo trí nhớ.'}
        </span>
      </Flex>
      <Button type="button" variant="primary" onClick={() => onStart(role, level)}>
        Bắt đầu hội thoại
      </Button>
    </Flex>
  )
}

type Phase =
  | { kind: 'setup'; role: string }
  | { kind: 'playing'; role: string; level: Level; startedAt: number }
  | { kind: 'done'; role: string; level: Level; results: ExerciseResult[]; seconds: number }

function Roleplay({ dialogue }: { dialogue: Dialogue }) {
  const study = useStudyLanguage()
  const navigate = useNavigate()
  const finish = useFinishPractice()
  const roles = speakersOf(dialogue)
  const [phase, setPhase] = useState<Phase>({ kind: 'setup', role: roles[0] ?? '' })
  const [replaying, setReplaying] = useState(false)
  const stopReplay = useRef<(() => void) | null>(null)

  useEffect(() => () => stopReplay.current?.(), [])

  if (phase.kind === 'setup') {
    return (
      <Setup
        dialogue={dialogue}
        initialRole={phase.role}
        onStart={(role, level) => setPhase({ kind: 'playing', role, level, startedAt: Date.now() })}
      />
    )
  }

  if (phase.kind === 'playing') {
    return (
      <RoleplayChat
        key={phase.startedAt}
        passage={dialogue.passage}
        role={phase.role}
        challenge={phase.level === 'CHALLENGE'}
        onFinish={(results) => {
          const seconds = Math.round((Date.now() - phase.startedAt) / 1000)
          setPhase({ kind: 'done', role: phase.role, level: phase.level, results, seconds })
          if (results.length > 0) {
            finish.mutate({
              durationSeconds: seconds,
              attempts: results.map((r) => ({
                skill: 'SPEAKING',
                sentenceId: r.sentenceId,
                score: r.score,
              })),
            })
          }
        }}
      />
    )
  }

  const other = roles.find((r) => r !== phase.role)
  return (
    <PracticeResults
      title="Xong hội thoại!"
      results={phase.results}
      seconds={phase.seconds}
      saving={finish.isPending}
      saveFailed={finish.isError}
      backLabel="Về danh sách hội thoại"
      onBack={() => navigate('/practice/roleplay')}
    >
      {isSpeechSupported() && (
        <Button
          type="button"
          variant="sky"
          onClick={() => {
            if (replaying) {
              stopReplay.current?.()
              setReplaying(false)
              return
            }
            setReplaying(true)
            stopReplay.current = speakAll(
              dialogue.passage.lines.map((l) => l.sentence.text),
              study.code,
              { onEnd: () => setReplaying(false) },
            )
          }}
        >
          {replaying ? 'Dừng' : 'Nghe cả hội thoại'}
        </Button>
      )}
      <Button
        type="button"
        variant="secondary"
        onClick={() =>
          setPhase({ kind: 'playing', role: phase.role, level: phase.level, startedAt: Date.now() })
        }
      >
        Đóng vai lại
      </Button>
      {other && (
        <Button
          type="button"
          variant="secondary"
          onClick={() => setPhase({ kind: 'setup', role: other })}
        >
          Đổi sang vai {other}
        </Button>
      )}
    </PracticeResults>
  )
}

/** Role-play one dialogue (D57). */
export function RoleplayPage() {
  const key = useParams().passageKey ?? ''
  const dialogues = useDialogues()
  const dialogue = dialogues.data?.find((d) => d.passage.key === key)

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <Link
        to="/practice/roleplay"
        className="flex items-center gap-2 text-sm font-semibold text-slate-500"
      >
        <ArrowLeftOutlined /> Về danh sách hội thoại
      </Link>
      {dialogues.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : dialogues.isError ? (
        <Alert type="error" showIcon title="Chưa tải được hội thoại." />
      ) : !dialogue ? (
        <Alert
          type="info"
          showIcon
          title="Hội thoại này chưa mở"
          description="Bạn học xong bài chứa hội thoại này trước nhé."
        />
      ) : (
        <>
          <Flex vertical gap={4}>
            <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
              🎭 {dialogue.passage.title}
            </h1>
            <span className="text-sm text-slate-500">{dialogue.lessonTitle}</span>
          </Flex>
          <Roleplay dialogue={dialogue} />
        </>
      )}
    </Flex>
  )
}
