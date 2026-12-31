import { Link, useNavigate } from 'react-router-dom'
import { Alert, Flex, Progress, Spin, Tag } from 'antd'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { useExams } from '@/hooks/useExams'
import { usePracticeOverview } from '@/hooks/usePractice'
import { SKILL_EMOJI, SKILL_LABELS } from '@/lib/skillExercises'
import type { ExamSummary, PracticeOverview, PracticeSkillCard } from '@/types/domain'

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
            Đóng vai hội thoại
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Nhận một vai: nghe người kia nói, rồi nói câu của bạn.
          </p>
        </Flex>
      </Flex>
      {open ? (
        <Button type="button" variant="sky" onClick={() => navigate('/practice/roleplay')}>
          Chọn hội thoại ({dialogues})
        </Button>
      ) : (
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Mở khi bạn học tới bài đầu tiên có hội thoại.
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
          Nói với AI về một chương
        </h2>
      </Flex>
      {open ? (
        <Button type="button" variant="sky" onClick={() => navigate('/ai-tutor?scenario=UNIT')}>
          Chọn chương
        </Button>
      ) : (
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Mở sau bài học đầu tiên.
        </p>
      )}
    </Flex>
  )
}

/** D127: a full mock exam. */
function ExamCard({ exam }: { exam: ExamSummary }) {
  const navigate = useNavigate()
  const { last } = exam
  return (
    <Flex
      vertical
      gap={12}
      role="region"
      aria-label={exam.title}
      className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
    >
      <Flex align="center" gap={12}>
        <span className="text-4xl" aria-hidden>
          📝
        </span>
        <Flex vertical>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
            {exam.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {exam.questions} câu, {exam.minutes} phút.{' '}
            {last
              ? last.listeningScore === null
                ? `Lần gần nhất: ${last.languageScore}/120, chưa thi phần nghe.`
                : `Lần gần nhất: ${last.languageScore + last.listeningScore}/180.`
              : 'Biết điểm ước lượng và dạng bài cần luyện thêm.'}
          </p>
        </Flex>
        {exam.locked && (
          <Tag color="gold" className="ml-auto">
            Gói Pro
          </Tag>
        )}
      </Flex>
      <Button
        type="button"
        variant="secondary"
        onClick={() => navigate(`/exams/${encodeURIComponent(exam.key)}`)}
      >
        {last ? 'Xem kết quả' : 'Vào thi'}
      </Button>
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
      aria-label="Cần luyện lại"
      className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/40"
    >
      <h2 className="text-lg font-extrabold text-amber-900 dark:text-amber-200">
        {total} câu cần luyện lại
      </h2>
      <p className="text-sm text-amber-800 dark:text-amber-300">
        Các câu này dưới 50%. Chúng sẽ quay lại khi bạn ôn tập, luyện ngay bây giờ cũng tốt.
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
        Mở sổ lỗi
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
        {card.suggested && <Tag color="green">Nên luyện</Tag>}
      </Flex>
      {card.score === null ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Chưa luyện</p>
      ) : (
        <Flex vertical gap={2}>
          <Progress
            percent={card.score}
            size="small"
            strokeColor="#58cc02"
            aria-label={`Điểm ${label}`}
          />
          <span className="text-xs text-slate-500">{card.count} bài trong 30 ngày</span>
        </Flex>
      )}
      {card.open ? (
        <Button
          type="button"
          variant={card.suggested ? 'primary' : 'secondary'}
          onClick={() => navigate(`/practice/${card.skill.toLowerCase()}`)}
        >
          Luyện {label.toLowerCase()}
        </Button>
      ) : (
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Mở sau bài học đầu tiên.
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
          title="Chưa có gì để luyện"
          description="Bạn học xong bài đầu tiên thì nội dung của bài hiện ở đây."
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
  const exams = useExams()
  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-2xl px-4 py-6">
      <Flex vertical gap={4}>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">Luyện tập</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Luyện nghe, nói, đọc, viết bằng những gì bạn đã học.
        </p>
      </Flex>
      {overview.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : overview.isError || !overview.data ? (
        <Alert type="error" showIcon title="Chưa tải được phần luyện tập." />
      ) : (
        <Hub overview={overview.data} />
      )}
      {exams.data?.map((exam) => (
        <ExamCard key={exam.key} exam={exam} />
      ))}
    </Flex>
  )
}
