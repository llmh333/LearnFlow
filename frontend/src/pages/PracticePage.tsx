import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Flex, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { SkillPartRunner } from '@/components/learning/SkillPartRunner'
import { useCreateSkillAttempts } from '@/hooks/useLearning'
import { usePracticeSession } from '@/hooks/usePractice'
import { buildPracticeExercises, SKILL_LABELS } from '@/lib/skillExercises'
import type { PracticeSession, Skill } from '@/types/domain'

const SKILLS: Skill[] = ['SPEAKING', 'LISTENING', 'READING', 'WRITING']

function BackLink() {
  return (
    <Link to="/today" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
      <ArrowLeftOutlined /> Back to today
    </Link>
  )
}

function Session({ session }: { session: PracticeSession }) {
  const navigate = useNavigate()
  const save = useCreateSkillAttempts()
  const [finished, setFinished] = useState(false)
  const exercises = useMemo(
    () => buildPracticeExercises(session.skill, session.sentences),
    [session],
  )

  if (exercises.length === 0) {
    return (
      <Alert
        type="info"
        showIcon
        message="Nothing to practise yet"
        description="Finish a lesson with sentences first, then come back."
      />
    )
  }
  if (finished) {
    return (
      <Flex vertical gap={16} align="center" role="status">
        <span className="text-6xl" aria-hidden>
          💪
        </span>
        <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
          Practice done!
        </h2>
        {save.isError && (
          <Alert type="error" showIcon message="Could not save your practice. Please try again." />
        )}
        <Button
          type="button"
          variant="primary"
          className="w-full max-w-md"
          disabled={save.isPending}
          onClick={() => navigate('/today')}
        >
          {save.isPending ? 'Saving…' : 'Back to today'}
        </Button>
      </Flex>
    )
  }
  return (
    <SkillPartRunner
      skill={session.skill}
      exercises={exercises}
      onFinish={(results) => {
        setFinished(true)
        // No lesson key: this is how the practice step of today knows it was done (D52).
        save.mutate(
          results.map((r) => ({ skill: session.skill, sentenceId: r.sentenceId, score: r.score })),
        )
      }}
    />
  )
}

/** Five sentences from done lessons to practise one skill (D52), reached from Today. */
export function PracticePage() {
  const param = (useParams().skill ?? '').toUpperCase() as Skill
  const known = SKILLS.includes(param)
  const session = usePracticeSession(known ? param : 'SPEAKING')

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <BackLink />
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        Practice {known ? SKILL_LABELS[param].toLowerCase() : ''}
      </h1>
      {!known ? (
        <Alert type="error" showIcon message="Unknown skill." />
      ) : session.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : session.isError || !session.data ? (
        <Alert type="error" showIcon message="Could not load the practice." />
      ) : (
        <Session session={session.data} />
      )}
    </Flex>
  )
}
