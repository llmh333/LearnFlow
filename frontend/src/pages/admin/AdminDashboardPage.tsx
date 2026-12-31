import { Alert, Button, Flex, Progress, Table } from 'antd'
import { BarChart } from '@/components/admin/BarChart'
import { Panel } from '@/components/admin/Panel'
import { useAdminStats } from '@/hooks/useAdmin'
import { count, day, vnd } from '@/lib/adminFormat'
import { COURSES_BY_CODE } from '@/lib/courses'
import type { AdminStats } from '@/types/domain'

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

export function AdminDashboardPage() {
  const { data, isError, refetch, isFetching } = useAdminStats()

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

  const { totals } = data
  const thisMonth = data.months.at(-1)
  const lastMonth = data.months.at(-2)
  const days = (value: (d: AdminStats['days'][number]) => number) =>
    data.days.map((d) => ({ label: day(d.date).slice(0, 5), value: value(d) }))

  return (
    <Flex vertical gap={16}>
      <Flex align="center" justify="space-between" gap={8}>
        <h1 className="text-2xl font-extrabold">Tổng quan</h1>
        <Button loading={isFetching} onClick={() => void refetch()}>
          Tải lại
        </Button>
      </Flex>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Doanh thu tháng này"
          value={vnd(thisMonth?.revenueVnd ?? 0)}
          note={`Tháng trước ${vnd(lastMonth?.revenueVnd ?? 0)}`}
        />
        <Tile
          label="Tổng doanh thu"
          value={vnd(totals.revenueVnd)}
          note={`${count(thisMonth?.payments ?? 0)} lần thu tháng này`}
        />
        <Tile
          label="Đang dùng gói Pro"
          value={count(totals.pro)}
          note={`${percent(totals.pro, totals.users)}% người dùng`}
        />
        <Tile
          label="Người dùng"
          value={count(totals.users)}
          note={`${count(totals.verified)} đã xác minh email, ${count(totals.locked)} bị khoá`}
        />
        <Tile
          label="Mới trong 7 ngày"
          value={count(totals.newLast7Days)}
          note={`30 ngày: ${count(totals.newLast30Days)}`}
        />
        <Tile label="Học hôm nay" value={count(totals.activeToday)} note="Xong ít nhất một bài" />
        <Tile
          label="Học trong 7 ngày"
          value={count(totals.activeLast7Days)}
          note={`${percent(totals.activeLast7Days, totals.users)}% người dùng`}
        />
        <Tile
          label="Học trong 30 ngày"
          value={count(totals.activeLast30Days)}
          note={`${percent(totals.activeLast30Days, totals.users)}% người dùng`}
        />
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Doanh thu 12 tháng">
          <BarChart
            bars={data.months.map((m) => ({ label: day(m.month).slice(3), value: m.revenueVnd }))}
            format={vnd}
          />
        </Panel>
        <Panel title="Đăng ký mới, 30 ngày">
          <BarChart bars={days((d) => d.signUps)} format={count} />
        </Panel>
        <Panel title="Người học mỗi ngày, 30 ngày">
          <BarChart bars={days((d) => d.activeLearners)} format={count} />
        </Panel>
        <Panel title="Lượt hỏi AI mỗi ngày, 30 ngày">
          <BarChart bars={days((d) => d.aiCalls)} format={count} />
        </Panel>
        <Panel title="Ngôn ngữ đang học">
          <Shares
            rows={data.languages.map((l) => ({
              label: COURSES_BY_CODE[l.code]?.name ?? l.code,
              part: l.learners,
              whole: data.languages.reduce((sum, x) => sum + x.learners, 0),
            }))}
          />
        </Panel>
        <Panel title="Quay lại học sau khi đăng ký">
          <Shares
            rows={data.retention.map((r) => ({
              label: `Đúng ngày thứ ${r.day}`,
              part: r.cameBack,
              whole: r.learners,
            }))}
          />
        </Panel>
      </div>

      <Panel title="20 khoản thu gần nhất">
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'Chưa có khoản thu nào. Mở gói Pro ở trang Người dùng.' }}
          dataSource={data.payments}
          columns={[
            { title: 'Ngày', dataIndex: 'paidAt', render: day },
            {
              title: 'Người dùng',
              dataIndex: 'email',
              render: (email: string | null) => email ?? 'Tài khoản đã xoá',
            },
            { title: 'Số tiền', dataIndex: 'amountVnd', align: 'right', render: vnd },
            { title: 'Mã giao dịch', dataIndex: 'reference' },
            { title: 'Dùng tới', dataIndex: 'endsAt', render: day },
          ]}
        />
      </Panel>
    </Flex>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white dark:border-[#2B3940] p-4 dark:bg-surface-dark-card">
      <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
      <dd className="mt-1 text-xl font-extrabold break-words sm:text-2xl">{value}</dd>
      <dd className="mt-1 text-xs text-slate-600 dark:text-slate-300">{note}</dd>
    </div>
  )
}

function Shares({ rows }: { rows: { label: string; part: number; whole: number }[] }) {
  return (
    <ul className="space-y-3">
      {rows.map(({ label, part, whole }) => (
        <li key={label} className="text-sm">
          <Flex justify="space-between" gap={8}>
            <span>{label}</span>
            <span className="tabular-nums">
              {whole > 0
                ? `${percent(part, whole)}% (${count(part)}/${count(whole)})`
                : 'Chưa đủ ngày'}
            </span>
          </Flex>
          <Progress
            percent={percent(part, whole)}
            showInfo={false}
            size="small"
            strokeColor="var(--color-sky-600)"
            aria-label={label}
          />
        </li>
      ))}
    </ul>
  )
}
