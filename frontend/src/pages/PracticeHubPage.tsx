import { Link, useNavigate } from 'react-router-dom'
import { Alert, Flex, Progress, Spin, Tag } from 'antd'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { usePracticeOverview } from '@/hooks/usePractice'
import { SKILL_EMOJI, SKILL_LABELS } from '@/lib/skillExercises'
import type { PracticeOverview, PracticeSkillCard } from '@/types/domain'

function RoleplayCard({ dialogues }: { dialogues: number }) {
  const navigate = useNavigate()
  const open = dialogues > 0
  return (
    <Flex
      vertical
      gap={12}
      className="rounded-2xl border-2 border-b-4 border-sky-300 bg-gradient-to-br from-sky-50 to-emerald-50 p-5 dark:border-sky-800 dark:from-sky-950/60 dark:to-emerald-950/40"
    >
      <Flex align="center" gap={12}>
        <span className="text-4xl" aria-hidden>
          🎭
        </span>
        <Flex vertical>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
            Role-play a conversation
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Take a part in a dialogue: hear the other person, then say your line.
          </p>
        </Flex>
      </Flex>
      {open ? (
        <Button type="button" variant="sky" onClick={() => navigate('/practice/roleplay')}>
          Choose a dialogue ({dialogues})
        </Button>
      ) : (
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Unlocks with the first N5 lesson that has a dialogue.
        </p>
      )}
    </Flex>
  )
}

/** D67: role-play with the AI about a unit the learner finished. */
function TalkUnitCard({ open }: { open: boolean }) {
  const navigate = useNavigate()
  return (
    <Flex
      vertical
      gap={12}
      className="rounded-2xl border-2 border-b-4 border-violet-300 bg-violet-50 p-5 dark:border-violet-800 dark:bg-violet-950/40"
    >
      <Flex align="center" gap={12}>
        <span className="text-4xl" aria-hidden>
          🤖
        </span>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
          Talk with AI about a unit
        </h2>
      </Flex>
      {open ? (
        <Button type="button" variant="sky" onClick={() => navigate('/ai-tutor?scenario=UNIT')}>
          Choose a unit
        </Button>
      ) : (
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Unlocks after your first lesson.
        </p>
      )}
    </Flex>
  )
}

function MistakesCard({ skills }: { skills: PracticeSkillCard[] }) {
  const navigate = useNavigate()
  const withMistakes = skills.filter((s) => s.open && s.mistakes > 0)
  if (withMistakes.length === 0) return null
  const total = withMistakes.reduce((sum, s) => sum + s.mistakes, 0)
  return (
    <Flex
      vertical
      gap={12}
      role="region"
      aria-label="To practise again"
      className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/40"
    >
      <h2 className="text-lg font-extrabold text-amber-900 dark:text-amber-200">
        {total} to practise again
      </h2>
      <p className="text-sm text-amber-800 dark:text-amber-300">
        These scored under 50%. They come back in Review; a quick round now helps too.
      </p>
      <Flex wrap gap={8}>
        {withMistakes.map((s) => (
          <Button
            key={s.skill}
            type="button"
            variant="yellow"
            size="sm"
            onClick={() => navigate(`/practice/${s.skill.toLowerCase()}?source=mistakes`)}
          >
            {SKILL_LABELS[s.skill]} · {s.mistakes}
          </Button>
        ))}
      </Flex>
      <Link
        to="/mistakes"
        className="text-sm font-bold text-amber-900 underline dark:text-amber-200"
      >
        Open my mistake book
      </Link>
    </Flex>
  )
}

function SkillCard({ card }: { card: PracticeSkillCard }) {
  const navigate = useNavigate()
  const label = SKILL_LABELS[card.skill]
  return (
    <Flex
      vertical
      gap={12}
      role="region"
      aria-label={label}
      className={cn(
        'rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900',
        card.suggested && 'border-[#58cc02] dark:border-[#58cc02]',
        !card.open && 'opacity-70',
      )}
    >
      <Flex align="center" justify="space-between" gap={8}>
        <Flex align="center" gap={8}>
          <span className="text-2xl" aria-hidden>
            {SKILL_EMOJI[card.skill]}
          </span>
          <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">{label}</h3>
        </Flex>
        {card.suggested && <Tag color="green">Suggested</Tag>}
      </Flex>
      {card.score === null ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Not practised yet</p>
      ) : (
        <Flex vertical gap={2}>
          <Progress
            percent={card.score}
            size="small"
            strokeColor="#58cc02"
            aria-label={`${label} score`}
          />
          <span className="text-xs text-slate-500">
            {card.count} {card.count === 1 ? 'exercise' : 'exercises'} in 30 days
          </span>
        </Flex>
      )}
      {card.open ? (
        <Button
          type="button"
          variant={card.suggested ? 'primary' : 'secondary'}
          onClick={() => navigate(`/practice/${card.skill.toLowerCase()}`)}
        >
          Practise {label.toLowerCase()}
        </Button>
      ) : (
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Unlocks after your first N5 lesson.
        </p>
      )}
    </Flex>
  )
}

function Hub({ overview }: { overview: PracticeOverview }) {
  const anyOpen = overview.skills.some((s) => s.open)
  return (
    <Flex vertical gap={16}>
      {!anyOpen && (
        <Alert
          type="info"
          showIcon
          title="Nothing to practise yet"
          description="Finish your first lesson: everything it teaches shows up here."
        />
      )}
      <RoleplayCard dialogues={overview.dialogues} />
      <TalkUnitCard open={overview.units.length > 0} />
      <MistakesCard skills={overview.skills} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {overview.skills.map((card) => (
          <SkillCard key={card.skill} card={card} />
        ))}
      </div>
    </Flex>
  )
}

/** The practice page (D53): role-play, mistakes to fix, and one card per skill. */
export function PracticeHubPage() {
  const overview = usePracticeOverview()
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-2xl px-4 py-6">
      <Flex vertical gap={4}>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">Practice</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Train listening, speaking, reading and writing with what you have learned.
        </p>
      </Flex>
      {overview.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : overview.isError || !overview.data ? (
        <Alert type="error" showIcon title="Could not load your practice." />
      ) : (
        <Hub overview={overview.data} />
      )}
    </Flex>
  )
}
