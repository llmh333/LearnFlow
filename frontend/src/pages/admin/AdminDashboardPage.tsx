import { ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Flex, Progress, Segmented, Table } from 'antd'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AttendanceSheet } from '@/components/admin/AttendanceSheet'
import { BarChart } from '@/components/admin/BarChart'
import { Panel } from '@/components/admin/Panel'
import { useAdminStats } from '@/hooks/useAdmin'
import { count, day, shortVnd, vnd } from '@/lib/adminFormat'
import { COURSES_BY_CODE } from '@/lib/courses'
import type { AdminStats } from '@/types/domain'

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

type Metric = 'activeLearners' | 'signUps' | 'aiCalls'

const METRICS: { value: Metric; label: string }[] = [
  { value: 'signUps', label: 'Đăng ký mới' },
  { value: 'activeLearners', label: 'Người học' },
  { value: 'aiCalls', label: 'Lượt hỏi AI' },
]

export function AdminDashboardPage() {
  const { data, isError, refetch, isFetching, dataUpdatedAt } = useAdminStats()
  const [metric, setMetric] = useState<Metric>('signUps')

  if (!data) {
    return isError ? (
      <Alert
        type="error"
        showIcon
        title="Chưa tải được số liệu."
        action={<Button onClick={() => void refetch()}>Thử lại</Button>}
      />
    ) : null
  }

  const { totals, days, months, learners, languages, retention, payments } = data
  const learnerCount = languages.reduce((sum, l) => sum + l.learners, 0)
  const away = totals.users - totals.activeLast30Days
  const updatedAt = new Date(dataUpdatedAt).toLocaleTimeString('en-GB', { timeStyle: 'short' })

  return (
    <Flex vertical gap={24}>
      <Flex align="center" justify="space-between" gap={12}>
        <h1 className="text-2xl font-bold">Tổng quan</h1>
        <Flex align="center" gap={12}>
          <span className="text-sm text-slate-600 max-sm:hidden dark:text-slate-300">
            Số liệu lúc {updatedAt}
          </span>
          <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => void refetch()}>
            Tải lại
          </Button>
        </Flex>
      </Flex>

      <Figures totals={totals} months={months} />

      <Panel
        title="Ai học ngày nào"
        note={`30 ngày qua, người học gần đây nhất ở trên.${
          away > 0 ? ` ${count(away)} người chưa học ngày nào.` : ''
        }`}
      >
        <AttendanceSheet learners={learners} days={days} />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          title="Mỗi ngày trong 30 ngày"
          className="xl:col-span-2"
          aside={
            <Segmented
              aria-label="Chọn số liệu"
              options={METRICS}
              value={metric}
              onChange={setMetric}
            />
          }
        >
          <BarChart
            bars={days.map((d) => ({ label: day(d.date).slice(0, 5), value: d[metric] }))}
            format={count}
          />
        </Panel>
        <Flex vertical gap={24} className="min-w-0">
          <Panel title="Quay lại học" note="Trong số người đăng ký đủ lâu" className="flex-1">
            <Shares
              rows={retention.map((r) => ({
                label: r.day === 1 ? 'Ngày hôm sau' : `Sau ${r.day} ngày`,
                part: r.cameBack,
                whole: r.learners,
              }))}
            />
          </Panel>
          <Panel title="Ngôn ngữ đang học" className="flex-1">
            <Shares
              rows={languages.map((l) => ({
                label: COURSES_BY_CODE[l.code]?.name ?? l.code,
                part: l.learners,
                whole: learnerCount,
              }))}
            />
          </Panel>
        </Flex>
      </div>

      {payments.length === 0 ? (
        <Panel title="Doanh thu">
          <p className="mb-4 text-sm">
            Chưa có khoản thu nào. Khi bạn mở gói Pro cho người dùng, doanh thu từng tháng và các
            khoản thu hiện ở đây.
          </p>
          <Link to="/users">
            <Button tabIndex={-1}>Chọn người để mở gói Pro</Button>
          </Link>
        </Panel>
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Doanh thu 12 tháng" note={`Tổng cộng ${vnd(totals.revenueVnd)}`}>
            <BarChart
              bars={months.map(({ month, revenueVnd }) => ({
                label: `T${Number(month.slice(5, 7))}/${month.slice(2, 4)}`,
                value: revenueVnd,
              }))}
              format={vnd}
              formatTick={shortVnd}
            />
          </Panel>
          <Panel title="Khoản thu gần đây">
            <Table
              size="small"
              rowKey="id"
              pagination={false}
              scroll={{ y: 300 }}
              dataSource={payments}
              columns={[
                {
                  title: 'Người dùng',
                  render: (_, payment) => (
                    <div className="wrap-anywhere">
                      {payment.email ?? 'Tài khoản đã xoá'}
                      <div className="text-slate-600 dark:text-slate-300">
                        {day(payment.paidAt)}, mã {payment.reference}, dùng tới{' '}
                        {day(payment.endsAt)}
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Số tiền',
                  dataIndex: 'amountVnd',
                  align: 'right',
                  width: 100,
                  render: vnd,
                },
              ]}
            />
          </Panel>
        </div>
      )}
    </Flex>
  )
}

/** The four numbers to read first, in one band. */
function Figures({ totals, months }: Pick<AdminStats, 'totals' | 'months'>) {
  const [lastMonth, thisMonth] = months.slice(-2)
  const figures = [
    {
      label: 'Doanh thu tháng này',
      value: vnd(thisMonth.revenueVnd),
      note: `Tháng trước ${vnd(lastMonth.revenueVnd)}`,
    },
    {
      label: 'Đang dùng gói Pro',
      value: count(totals.pro),
      note: `${percent(totals.pro, totals.users)}% người dùng`,
    },
    {
      label: 'Người dùng',
      value: count(totals.users),
      note: `${count(totals.newLast7Days)} người mới trong 7 ngày`,
    },
    {
      label: 'Học hôm nay',
      value: count(totals.activeToday),
      note: `7 ngày qua có ${count(totals.activeLast7Days)} người học`,
    },
  ]
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 xl:grid-cols-4 dark:border-[#2B3940] dark:bg-[#2B3940]">
      {figures.map(({ label, value, note }) => (
        <div key={label} className="min-w-0 bg-white p-4 sm:p-5 dark:bg-surface-dark-card">
          <dt className="text-sm font-semibold">{label}</dt>
          <dd className="mt-2 text-2xl font-bold break-words sm:text-4xl">{value}</dd>
          <dd className="mt-2 text-sm text-slate-600 dark:text-slate-300">{note}</dd>
        </div>
      ))}
    </dl>
  )
}

function Shares({ rows }: { rows: { label: string; part: number; whole: number }[] }) {
  return (
    <ul className="space-y-4">
      {rows.map(({ label, part, whole }) => (
        <li key={label} className="text-sm">
          <Flex justify="space-between" gap={8}>
            <span>{label}</span>
            <span className="text-slate-600 tabular-nums dark:text-slate-300">
              {whole > 0 ? (
                <>
                  <b className="text-slate-900 dark:text-white">{percent(part, whole)}%</b>{' '}
                  {count(part)} trên {count(whole)}
                </>
              ) : (
                'Chưa đủ ngày'
              )}
            </span>
          </Flex>
          <Progress
            percent={percent(part, whole)}
            showInfo={false}
            size="small"
            strokeColor="var(--color-play-green-shadow)"
            aria-label={label}
          />
        </li>
      ))}
    </ul>
  )
}
