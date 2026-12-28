import { Flex, Progress, Tag } from 'antd'
import { FireFilled } from '@ant-design/icons'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { cn } from '@/lib/cn'
import { SKILL_LABELS } from '@/lib/skillExercises'
import type { CardTarget, LearnerProgress } from '@/types/domain'

const TARGET_LABELS: Record<CardTarget, string> = {
  KANA: 'Kana',
  WORD: 'Words',
  HAN_CHARACTER: 'Characters',
  GRAMMAR_POINT: 'Grammar',
}

const WEEKDAY = new Intl.DateTimeFormat('en', { weekday: 'narrow' })

/** The progress screen (§4.9): streak and week, courses, what is known, and can-do statements. */
export function ProgressPanel({ progress }: { progress: LearnerProgress }) {
  const study = useStudyLanguage()
  // Kana only in Japanese, characters in Japanese and Chinese (D76).
  const items = progress.items.filter(
    (i) =>
      (i.target !== 'KANA' || study.usesKana) &&
      (i.target !== 'HAN_CHARACTER' || !study.separatesWords),
  )
  const maxMinutes = Math.max(progress.goalMinutes, ...progress.lastWeek.map((d) => d.minutes))
  return (
    <Flex vertical gap={20}>
      <section aria-label="This week">
        <Flex align="center" justify="space-between" className="mb-3">
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">This week</h2>
          <Flex align="center" gap={4} className="font-black text-[#A16800] dark:text-amber-300">
            <FireFilled />
            <span>{progress.streak.current} day streak</span>
          </Flex>
        </Flex>
        <div className="grid grid-cols-7 items-end gap-2">
          {progress.lastWeek.map((day) => (
            <Flex key={day.date} vertical align="center" gap={4}>
              <div className="flex h-20 w-full items-end">
                <div
                  className={cn(
                    'w-full rounded-t-md',
                    day.studied ? 'bg-[#58cc02]' : 'bg-slate-200 dark:bg-slate-700',
                  )}
                  style={{ height: `${Math.max(6, (day.minutes / maxMinutes) * 100)}%` }}
                  title={`${day.minutes} min`}
                />
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {WEEKDAY.format(new Date(`${day.date}T00:00:00`))}
              </span>
            </Flex>
          ))}
        </div>
      </section>

      <section aria-label="Courses">
        <h2 className="mb-3 text-lg font-extrabold text-slate-800 dark:text-slate-100">Courses</h2>
        <Flex vertical gap={10}>
          {progress.courses.map((c) => (
            <Flex key={c.key} vertical gap={2}>
              <Flex justify="space-between" className="text-sm font-semibold">
                <span>{c.title}</span>
                <span className="text-slate-500">
                  {c.lessonsDone}/{c.lessonsTotal} lessons
                </span>
              </Flex>
              <Progress
                percent={
                  c.lessonsTotal === 0 ? 0 : Math.round((c.lessonsDone / c.lessonsTotal) * 100)
                }
                strokeColor="#1cb0f6"
                size="small"
              />
            </Flex>
          ))}
        </Flex>
      </section>

      <section aria-label="What you know">
        <h2 className="mb-3 text-lg font-extrabold text-slate-800 dark:text-slate-100">
          What you know
        </h2>
        <div className="grid grid-flow-col auto-cols-fr gap-2">
          {items.map((item) => (
            <Flex
              key={item.target}
              vertical
              align="center"
              className="rounded-2xl border-2 border-slate-200 bg-white py-3 dark:border-slate-700 dark:bg-slate-900"
            >
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {(item.byMastery.FAMILIAR ?? 0) + (item.byMastery.MASTERED ?? 0)}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {TARGET_LABELS[item.target]} known
              </span>
              <span className="text-[11px] text-slate-400">
                {item.byMastery.LEARNING ?? 0} learning
              </span>
            </Flex>
          ))}
        </div>
      </section>

      <section aria-label="Skills">
        <h2 className="mb-1 text-lg font-extrabold text-slate-800 dark:text-slate-100">Skills</h2>
        <p className="mb-3 text-xs text-slate-500">
          Average of your lesson and practice exercises over the last 30 days.
        </p>
        <Flex vertical gap={10}>
          {progress.skills.map((s) => (
            <Flex key={s.skill} vertical gap={2}>
              <Flex justify="space-between" className="text-sm font-semibold">
                <span>{SKILL_LABELS[s.skill]}</span>
                <span className="text-slate-500">
                  {s.score === null ? 'Not practised yet' : `${s.score}%`}
                </span>
              </Flex>
              <Progress
                percent={s.score ?? 0}
                showInfo={false}
                strokeColor="#ce82ff"
                size="small"
                aria-label={`${SKILL_LABELS[s.skill]} score`}
              />
            </Flex>
          ))}
        </Flex>
      </section>

      <section aria-label="Memory">
        <h2 className="mb-1 text-lg font-extrabold text-slate-800 dark:text-slate-100">Memory</h2>
        <p className="mb-3 text-xs text-slate-500">
          How often you remembered in review, last 30 days.
        </p>
        {progress.memory.rate === null ? (
          <p className="text-sm text-slate-500">No reviews yet.</p>
        ) : (
          <Flex vertical gap={2}>
            <Flex justify="space-between" className="text-sm font-semibold">
              <span>
                {progress.memory.correct} of {progress.memory.answers} remembered
              </span>
              <span className="text-slate-500">{progress.memory.rate}%</span>
            </Flex>
            <Progress
              percent={progress.memory.rate}
              showInfo={false}
              strokeColor="#1cb0f6"
              size="small"
              aria-label="Memory rate"
            />
          </Flex>
        )}
      </section>

      <section aria-label="You can now">
        <h2 className="mb-3 text-lg font-extrabold text-slate-800 dark:text-slate-100">
          You can now…
        </h2>
        {progress.canDo.length === 0 ? (
          <p className="text-sm text-slate-500">Finish a unit to see what you can do with it.</p>
        ) : (
          <Flex vertical gap={10}>
            {progress.canDo.map((c) => (
              <Flex
                key={c.unitKey}
                vertical
                gap={4}
                className="rounded-2xl border-2 border-lime-200 bg-lime-50 px-4 py-3 dark:border-lime-900 dark:bg-lime-950/30"
              >
                <Flex align="center" gap={6}>
                  <Tag className="m-0">{c.courseTitle}</Tag>
                  <span className="text-sm font-bold">{c.unitTitle}</span>
                </Flex>
                <ul className="list-disc pl-5 text-sm text-slate-700 dark:text-slate-200">
                  {c.statements.map((s) => (
                    <li key={s} lang="vi">
                      {s}
                    </li>
                  ))}
                </ul>
              </Flex>
            ))}
          </Flex>
        )}
      </section>
    </Flex>
  )
}
