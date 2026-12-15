import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Flex, Radio, Segmented, Select, Spin } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/Button'
import { SkillPartRunner, type ExerciseResult } from '@/components/learning/SkillPartRunner'
import { PracticeResults } from '@/components/practice/PracticeResults'
import { useFinishPractice, usePracticeOverview, usePracticeSession } from '@/hooks/usePractice'
import {
  buildKanaExercises,
  buildPracticeExercises,
  SKILL_EMOJI,
  SKILL_LABELS,
  type Exercise,
} from '@/lib/skillExercises'
import type {
  PracticeOptions,
  PracticeSession,
  PracticeSize,
  PracticeSource,
  Skill,
} from '@/types/domain'

const SKILLS: Skill[] = ['SPEAKING', 'LISTENING', 'READING', 'WRITING']
const SIZES: PracticeSize[] = [5, 10, 20]
const SOURCES: PracticeSource[] = ['MIXED', 'UNIT', 'MISTAKES']

const SOURCE_LABELS: Record<PracticeSource, string> = {
  MIXED: 'What I need most',
  UNIT: 'One unit',
  MISTAKES: 'My mistakes',
}

function BackLink() {
  return (
    <Link to="/practice" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
      <ArrowLeftOutlined /> Back to practice
    </Link>
  )
}

function exercisesOf(session: PracticeSession): Exercise[] {
  return session.kana.length > 0
    ? buildKanaExercises(session.skill, session.kana)
    : buildPracticeExercises(session.skill, session.sentences)
}

/** Length and source of the session (D55), prefilled from `?source=` and `?unit=`. */
function SessionSetup({
  skill,
  initial,
  onStart,
}: {
  skill: Skill
  initial: PracticeOptions
  onStart: (options: PracticeOptions) => void
}) {
  const overview = usePracticeOverview()
  const [options, setOptions] = useState(initial)
  const units = overview.data?.units ?? []
  const mistakes = overview.data?.skills.find((s) => s.skill === skill)?.mistakes ?? 0
  const ready = options.source !== 'UNIT' || Boolean(options.unit)

  return (
    <Flex vertical gap={20} className="w-full">
      <Flex vertical gap={8}>
        <span id="practice-size" className="text-sm font-bold text-slate-600 dark:text-slate-300">
          How many
        </span>
        <Segmented
          aria-label="How many"
          block
          value={options.size}
          options={SIZES.map((size) => ({ label: `${size}`, value: size }))}
          onChange={(size) => setOptions({ ...options, size: size as PracticeSize })}
        />
      </Flex>
      <Flex vertical gap={8}>
        <span id="practice-source" className="text-sm font-bold text-slate-600 dark:text-slate-300">
          What to practise
        </span>
        <Radio.Group
          aria-labelledby="practice-source"
          value={options.source}
          onChange={(e) => setOptions({ ...options, source: e.target.value as PracticeSource })}
        >
          <Flex vertical gap={8}>
            {SOURCES.map((source) => (
              <Radio key={source} value={source}>
                {SOURCE_LABELS[source]}
                {source === 'MISTAKES' && ` (${mistakes})`}
              </Radio>
            ))}
          </Flex>
        </Radio.Group>
        {options.source === 'UNIT' && (
          <Select
            aria-label="Unit"
            placeholder="Choose a unit"
            value={options.unit}
            onChange={(unit) => setOptions({ ...options, unit })}
            options={units.map((u) => ({ value: u.key, label: `${u.courseTitle} · ${u.title}` }))}
          />
        )}
      </Flex>
      <Button type="button" variant="primary" disabled={!ready} onClick={() => onStart(options)}>
        Start
      </Button>
    </Flex>
  )
}

type Round = { exercises: Exercise[]; startedAt: number }

/** Runs the session, then the results (D59); "practise again" runs the weak ones as a new round. */
function Session({ session }: { session: PracticeSession }) {
  const navigate = useNavigate()
  const finish = useFinishPractice()
  const all = useMemo(() => exercisesOf(session), [session])
  const [round, setRound] = useState<Round>(() => ({ exercises: all, startedAt: Date.now() }))
  const [done, setDone] = useState<{ results: ExerciseResult[]; seconds: number } | null>(null)

  if (all.length === 0) {
    return (
      <Alert
        type="info"
        showIcon
        title={
          session.source === 'MISTAKES'
            ? 'No mistakes to practise again'
            : 'Nothing to practise yet'
        }
        description={
          session.source === 'MISTAKES'
            ? 'Everything you practised lately scored 50% or more.'
            : 'Finish a lesson first, then come back.'
        }
      />
    )
  }

  if (done) {
    return (
      <PracticeResults
        title="Practice done!"
        results={done.results}
        seconds={done.seconds}
        saving={finish.isPending}
        saveFailed={finish.isError}
        onRetry={(weak) => {
          setDone(null)
          setRound({
            exercises: weak.map((r) => round.exercises[r.index]),
            startedAt: Date.now(),
          })
        }}
        backLabel="Back to practice"
        onBack={() => navigate('/practice')}
      />
    )
  }

  return (
    <SkillPartRunner
      key={round.startedAt}
      skill={session.skill}
      exercises={round.exercises}
      onFinish={(results) => {
        const seconds = Math.round((Date.now() - round.startedAt) / 1000)
        setDone({ results, seconds })
        if (results.length > 0) {
          finish.mutate({
            durationSeconds: seconds,
            attempts: results.map((r) => ({
              skill: session.skill,
              sentenceId: r.sentenceId,
              kanaId: r.kanaId,
              score: r.score,
            })),
          })
        }
      }}
    />
  )
}

function LoadedSession({ skill, options }: { skill: Skill; options: PracticeOptions }) {
  const session = usePracticeSession(skill, options)
  if (session.isLoading) {
    return (
      <Flex justify="center" className="py-16">
        <Spin />
      </Flex>
    )
  }
  if (session.isError || !session.data) {
    return <Alert type="error" showIcon title="Could not load the practice." />
  }
  return <Session session={session.data} />
}

/** A practice session of one skill (D55, D59), reached from the practice page or Today. */
export function PracticePage() {
  const param = (useParams().skill ?? '').toUpperCase() as Skill
  const [search] = useSearchParams()
  const known = SKILLS.includes(param)
  const [options, setOptions] = useState<PracticeOptions | null>(null)
  const sourceParam = (search.get('source') ?? '').toUpperCase() as PracticeSource
  const initial: PracticeOptions = {
    size: 10,
    source: SOURCES.includes(sourceParam) ? sourceParam : 'MIXED',
    unit: search.get('unit') ?? undefined,
  }

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <BackLink />
      <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
        {known ? `${SKILL_EMOJI[param]} Practise ${SKILL_LABELS[param].toLowerCase()}` : 'Practice'}
      </h1>
      {!known ? (
        <Alert type="error" showIcon title="Unknown skill." />
      ) : options === null ? (
        <SessionSetup skill={param} initial={initial} onStart={setOptions} />
      ) : (
        <LoadedSession skill={param} options={options} />
      )}
    </Flex>
  )
}
