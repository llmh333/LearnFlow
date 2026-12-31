import { CrownOutlined, ReadOutlined, TeamOutlined, WalletOutlined } from '@ant-design/icons'
import { Button, Flex } from 'antd'
import { useNavigate } from 'react-router-dom'
import { Panel, SURFACE } from '@/components/admin/Panel'
import { Shares } from '@/components/admin/Shares'
import { StatCards } from '@/components/admin/StatCards'
import { StatsPage } from '@/components/admin/StatsPage'
import { TrendChart } from '@/components/admin/TrendChart'
import { UserTable } from '@/components/admin/UserTable'
import { useAdminUsers } from '@/hooks/useAdmin'
import { count, day, percent, revenueTrend, runningTotal, vnd } from '@/lib/adminFormat'
import { cn } from '@/lib/cn'
import { COURSES_BY_CODE } from '@/lib/courses'

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const newest = useAdminUsers({ query: '', filter: 'ALL', page: 0 })

  return (
    <StatsPage title="Tổng quan">
      {({ totals, days, months, languages }) => {
        const learners = languages.reduce((sum, l) => sum + l.learners, 0)
        const totalByDay = runningTotal(
          totals.users,
          days.map((d) => d.signUps),
        )
        return (
          <>
            <StatCards
              stats={[
                {
                  label: 'Doanh thu tháng này',
                  value: vnd(months.at(-1)!.revenueVnd),
                  icon: <WalletOutlined />,
                  tone: 'revenue',
                  ...revenueTrend(months),
                },
                {
                  label: 'Đang dùng Pro',
                  value: count(totals.pro),
                  icon: <CrownOutlined />,
                  tone: 'pro',
                  note: `${percent(totals.pro, totals.users)}% người dùng`,
                },
                {
                  label: 'Người dùng',
                  value: count(totals.users),
                  icon: <TeamOutlined />,
                  tone: 'users',
                  note: `${count(totals.newLast7Days)} người mới trong 7 ngày`,
                  trend: totals.newLast7Days > 0 ? 'up' : undefined,
                },
                {
                  label: 'Học hôm nay',
                  value: count(totals.activeToday),
                  icon: <ReadOutlined />,
                  tone: 'study',
                  note: `${count(totals.activeLast7Days)} người trong 7 ngày`,
                },
              ]}
            />

            <div className="grid gap-5 xl:grid-cols-3">
              <Panel title="Tổng số người dùng" note="30 ngày qua" className="xl:col-span-2">
                <TrendChart
                  kind="area"
                  tone="users"
                  points={days.map((d, i) => ({
                    label: day(d.date).slice(0, 5),
                    value: totalByDay[i],
                  }))}
                  format={count}
                  empty="Chưa có người dùng nào."
                />
              </Panel>
              <Panel title="Ngôn ngữ đang học">
                <Shares
                  tone="users"
                  rows={Object.values(COURSES_BY_CODE).map(({ code, name }) => ({
                    label: name,
                    part: languages.find((l) => l.code === code)?.learners ?? 0,
                    whole: learners,
                  }))}
                />
              </Panel>
            </div>

            <section className={cn(SURFACE, 'overflow-hidden')}>
              <Flex align="center" justify="space-between" gap={12} className="p-4">
                <h2 className="text-base font-bold">Người dùng mới nhất</h2>
                <Button onClick={() => void navigate('/users')}>Xem tất cả</Button>
              </Flex>
              <UserTable
                users={newest.data?.content.slice(0, 5)}
                loading={newest.isPending}
                pagination={false}
              />
            </section>
          </>
        )
      }}
    </StatsPage>
  )
}
