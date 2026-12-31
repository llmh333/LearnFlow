import { CalendarOutlined, ReadOutlined, RobotOutlined, TeamOutlined } from '@ant-design/icons'
import { Panel } from '@/components/admin/Panel'
import { Shares } from '@/components/admin/Shares'
import { StatCards } from '@/components/admin/StatCards'
import { StatsPage } from '@/components/admin/StatsPage'
import { TrendChart } from '@/components/admin/TrendChart'
import { count, day, percent } from '@/lib/adminFormat'

export function AdminLearningPage() {
  return (
    <StatsPage title="Học tập">
      {({ totals, days, retention }) => {
        const label = (date: string) => day(date).slice(0, 5)
        const share = (n: number) => `${percent(n, totals.users)}% người dùng`
        return (
          <>
            <StatCards
              stats={[
                {
                  label: 'Học hôm nay',
                  value: count(totals.activeToday),
                  icon: <ReadOutlined />,
                  tone: 'study',
                  note: share(totals.activeToday),
                },
                {
                  label: 'Học trong 7 ngày',
                  value: count(totals.activeLast7Days),
                  icon: <CalendarOutlined />,
                  tone: 'study',
                  note: share(totals.activeLast7Days),
                },
                {
                  label: 'Học trong 30 ngày',
                  value: count(totals.activeLast30Days),
                  icon: <TeamOutlined />,
                  tone: 'study',
                  note: share(totals.activeLast30Days),
                },
                {
                  label: 'Lượt hỏi AI',
                  value: count(days.reduce((sum, d) => sum + d.aiCalls, 0)),
                  icon: <RobotOutlined />,
                  tone: 'users',
                  note: 'Trong 30 ngày',
                },
              ]}
            />
            <div className="grid gap-5 xl:grid-cols-2">
              <Panel title="Người học mỗi ngày" note="30 ngày qua">
                <TrendChart
                  kind="bar"
                  tone="study"
                  points={days.map((d) => ({ label: label(d.date), value: d.activeLearners }))}
                  format={count}
                  empty="Chưa ai học trong 30 ngày qua."
                />
              </Panel>
              <Panel title="Lượt hỏi AI mỗi ngày" note="30 ngày qua">
                <TrendChart
                  kind="bar"
                  tone="users"
                  points={days.map((d) => ({ label: label(d.date), value: d.aiCalls }))}
                  format={count}
                  empty="Chưa ai hỏi AI trong 30 ngày qua."
                />
              </Panel>
            </div>
            <Panel title="Quay lại học sau khi đăng ký" note="Trong số người đăng ký đủ lâu">
              <Shares
                tone="study"
                className="md:grid-cols-3"
                rows={retention.map((r) => ({
                  label: r.day === 1 ? 'Ngày hôm sau' : `Sau ${r.day} ngày`,
                  part: r.cameBack,
                  whole: r.learners,
                }))}
              />
            </Panel>
          </>
        )
      }}
    </StatsPage>
  )
}
