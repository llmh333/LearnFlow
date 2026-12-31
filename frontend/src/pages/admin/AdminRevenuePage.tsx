import { CalendarOutlined, CrownOutlined, HistoryOutlined, WalletOutlined } from '@ant-design/icons'
import { Table } from 'antd'
import { Panel } from '@/components/admin/Panel'
import { StatCards } from '@/components/admin/StatCards'
import { StatsPage } from '@/components/admin/StatsPage'
import { TrendChart } from '@/components/admin/TrendChart'
import { count, day, percent, revenueTrend, shortVnd, vnd } from '@/lib/adminFormat'

export function AdminRevenuePage() {
  return (
    <StatsPage title="Doanh thu">
      {({ totals, months, payments }) => {
        const [lastMonth, thisMonth] = months.slice(-2)
        return (
          <>
            <StatCards
              stats={[
                {
                  label: 'Tháng này',
                  value: vnd(thisMonth.revenueVnd),
                  icon: <CalendarOutlined />,
                  tone: 'revenue',
                  ...revenueTrend(months),
                },
                {
                  label: 'Tháng trước',
                  value: vnd(lastMonth.revenueVnd),
                  icon: <HistoryOutlined />,
                  tone: 'revenue',
                  note: `${count(lastMonth.payments)} khoản thu`,
                },
                {
                  label: 'Tổng doanh thu',
                  value: vnd(totals.revenueVnd),
                  icon: <WalletOutlined />,
                  tone: 'revenue',
                  note: 'Từ trước tới nay',
                },
                {
                  label: 'Đang dùng Pro',
                  value: count(totals.pro),
                  icon: <CrownOutlined />,
                  tone: 'pro',
                  note: `${percent(totals.pro, totals.users)}% người dùng`,
                },
              ]}
            />
            <Panel title="Doanh thu theo tháng" note="12 tháng qua">
              <TrendChart
                kind="bar"
                tone="revenue"
                points={months.map(({ month, revenueVnd }) => ({
                  label: `T${Number(month.slice(5, 7))}/${month.slice(2, 4)}`,
                  value: revenueVnd,
                }))}
                format={vnd}
                formatTick={shortVnd}
                empty="Chưa có doanh thu. Khi bạn kích hoạt gói Pro cho người dùng, số tiền hiện ở đây."
              />
            </Panel>
            <Panel title="Khoản thu gần đây" note="20 khoản mới nhất">
              <Table
                size="middle"
                rowKey="id"
                pagination={false}
                dataSource={payments}
                locale={{ emptyText: 'Chưa có khoản thu nào.' }}
                columns={[
                  {
                    title: 'Người dùng',
                    render: (_, { email, paidAt, reference }) => (
                      <div className="wrap-anywhere">
                        {email ?? 'Tài khoản đã xoá'}
                        <div className="text-slate-600 md:hidden dark:text-slate-300">
                          {day(paidAt)}, mã {reference}
                        </div>
                      </div>
                    ),
                  },
                  { title: 'Ngày', dataIndex: 'paidAt', responsive: ['md'], render: day },
                  { title: 'Mã giao dịch', dataIndex: 'reference', responsive: ['md'] },
                  { title: 'Pro tới', dataIndex: 'endsAt', responsive: ['md'], render: day },
                  {
                    title: 'Số tiền',
                    dataIndex: 'amountVnd',
                    align: 'right',
                    render: (amount: number) => <b className="tabular-nums">{vnd(amount)}</b>,
                  },
                ]}
              />
            </Panel>
          </>
        )
      }}
    </StatsPage>
  )
}
