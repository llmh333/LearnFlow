import { Alert, Button, Flex, Input, Segmented } from 'antd'
import { useSearchParams } from 'react-router-dom'
import { SURFACE } from '@/components/admin/Panel'
import { UserTable } from '@/components/admin/UserTable'
import { useAdminStats, useAdminUsers } from '@/hooks/useAdmin'
import { count } from '@/lib/adminFormat'
import { cn } from '@/lib/cn'

export function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const totals = useAdminStats().data?.totals
  const filters = [
    { value: 'ALL' as const, label: 'Tất cả', total: totals?.users },
    { value: 'PRO' as const, label: 'Gói Pro', total: totals?.pro },
    { value: 'LOCKED' as const, label: 'Bị khoá', total: totals?.locked },
  ]
  const query = params.get('q') ?? ''
  const filter = filters.find((f) => f.value === params.get('filter'))?.value ?? 'ALL'
  const page = Math.max(Number(params.get('page')) || 1, 1)
  const users = useAdminUsers({ query, filter, page: page - 1 })

  function show(next: { q?: string; filter?: string; page?: number }) {
    const all = { q: query, filter, page: 1, ...next }
    setParams({ q: all.q, filter: all.filter, page: String(all.page) })
  }

  return (
    <Flex vertical gap={20} className="animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Người dùng</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Kích hoạt gói Pro, khoá hoặc xoá tài khoản.
        </p>
      </div>

      {users.isError && (
        <Alert
          type="error"
          showIcon
          title="Chưa tải được danh sách."
          action={<Button onClick={() => void users.refetch()}>Thử lại</Button>}
        />
      )}

      <div className={cn(SURFACE, 'overflow-hidden')}>
        <Flex justify="space-between" gap={12} wrap className="p-4">
          <Segmented
            aria-label="Lọc người dùng"
            options={filters.map(({ value, label, total }) => ({
              value,
              label: total === undefined ? label : `${label} (${count(total)})`,
            }))}
            value={filter}
            onChange={(value) => show({ filter: value })}
          />
          <Input.Search
            key={query}
            defaultValue={query}
            allowClear
            aria-label="Tìm theo email hoặc tên"
            placeholder="Tìm theo email hoặc tên"
            onSearch={(q) => show({ q: q.trim() })}
            className="w-full sm:max-w-xs"
          />
        </Flex>
        <UserTable
          users={users.data?.content}
          loading={users.isPending || users.isPlaceholderData}
          pagination={{
            current: page,
            pageSize: users.data?.size ?? 20,
            total: users.data?.totalElements ?? 0,
            showSizeChanger: false,
            hideOnSinglePage: true,
            className: 'px-4',
            onChange: (next) => show({ page: next }),
          }}
        />
      </div>
    </Flex>
  )
}
