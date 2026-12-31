import { EllipsisOutlined } from '@ant-design/icons'
import { Alert, Button, Dropdown, Flex, Input, message, Segmented, Table, Tag } from 'antd'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GrantProDialog } from '@/components/admin/GrantProDialog'
import { ConfirmModal } from '@/components/common/ConfirmModal'
import { useAdminActions, useAdminUsers } from '@/hooks/useAdmin'
import { count, day, daysAgo, vnd } from '@/lib/adminFormat'
import { COURSES_BY_CODE } from '@/lib/courses'
import type { AdminUser, AdminUserFilter } from '@/types/domain'

const FILTERS: { value: AdminUserFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PRO', label: 'Gói Pro' },
  { value: 'LOCKED', label: 'Bị khoá' },
]

const studying = (user: AdminUser) =>
  (user.languageCode && COURSES_BY_CODE[user.languageCode]?.name) || 'Chưa chọn ngôn ngữ'

const lastStudied = (user: AdminUser) =>
  user.lastStudiedOn ? daysAgo(user.lastStudiedOn) : 'Chưa học'

const QUIET = 'text-sm text-slate-600 dark:text-slate-300'

export function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const filter = FILTERS.find((f) => f.value === params.get('filter'))?.value ?? 'ALL'
  const page = Math.max(Number(params.get('page')) || 1, 1)

  const users = useAdminUsers({ query, filter, page: page - 1 })
  const { lock, unlock, remove } = useAdminActions()
  const [toast, toastHolder] = message.useMessage()
  const [dialog, setDialog] = useState<{ kind: 'pro' | 'lock' | 'delete'; user: AdminUser }>()
  const [typedEmail, setTypedEmail] = useState('')

  function show(next: { q?: string; filter?: string; page?: number }) {
    const all = { q: query, filter, page: 1, ...next }
    setParams({ q: all.q, filter: all.filter, page: String(all.page) })
  }

  function openDialog(kind: 'pro' | 'lock' | 'delete', user: AdminUser) {
    setTypedEmail('')
    lock.reset()
    remove.reset()
    setDialog({ kind, user })
  }

  function unlockUser(user: AdminUser) {
    unlock.mutate(user.id, {
      onSuccess: () => done('Đã mở khoá tài khoản.'),
      onError: () => void toast.error('Chưa mở khoá được. Bạn thử lại nhé.'),
    })
  }

  function done(text: string) {
    setDialog(undefined)
    void toast.success(text)
  }

  return (
    <Flex vertical gap={24}>
      {toastHolder}
      <h1 className="text-2xl font-bold">Người dùng</h1>

      <Flex gap={12} wrap align="center">
        <Input.Search
          key={query}
          defaultValue={query}
          allowClear
          aria-label="Tìm theo email hoặc tên"
          placeholder="Tìm theo email hoặc tên"
          onSearch={(q) => show({ q: q.trim() })}
          className="w-full sm:max-w-xs"
        />
        <Segmented
          aria-label="Lọc người dùng"
          options={FILTERS}
          value={filter}
          onChange={(value) => show({ filter: value })}
        />
      </Flex>

      {users.isError && (
        <Alert
          type="error"
          showIcon
          title="Chưa tải được danh sách."
          action={<Button onClick={() => void users.refetch()}>Thử lại</Button>}
        />
      )}

      <Table
        rowKey="id"
        loading={users.isFetching}
        dataSource={users.data?.content}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#2B3940] dark:bg-surface-dark-card [&_.ant-pagination]:px-4"
        locale={{ emptyText: 'Không có người dùng nào khớp.' }}
        pagination={{
          current: page,
          pageSize: users.data?.size ?? 20,
          total: users.data?.totalElements ?? 0,
          showSizeChanger: false,
          showTotal: (total) => `${count(total)} người`,
          onChange: (next) => show({ page: next }),
        }}
        columns={[
          {
            title: 'Người dùng',
            render: (_, user) => (
              <div className="wrap-anywhere">
                <div className="font-bold">{user.displayName}</div>
                <div className={QUIET}>{user.email}</div>
                {/* The columns a phone has no room for. */}
                <div className={`${QUIET} mt-1 md:hidden`}>
                  <div>
                    {studying(user)}, {count(user.lessonsDone)} bài
                  </div>
                  <div>Học gần nhất: {lastStudied(user)}</div>
                </div>
                <Flex gap={4} wrap className="mt-1.5 empty:hidden">
                  {user.proUntil && (
                    <Tag color="green" className="md:hidden">
                      Pro tới {day(user.proUntil)}
                    </Tag>
                  )}
                  {user.admin && <Tag color="blue">Quản trị</Tag>}
                  {user.lockedAt && <Tag color="red">Khoá từ {day(user.lockedAt)}</Tag>}
                  {!user.emailVerified && <Tag>Chưa xác minh email</Tag>}
                </Flex>
              </div>
            ),
          },
          {
            title: 'Gói',
            responsive: ['md'],
            render: (_, user) => (
              <>
                {user.proUntil ? (
                  <Tag color="green">Pro tới {day(user.proUntil)}</Tag>
                ) : (
                  <div>Miễn phí</div>
                )}
                {user.paidVnd > 0 && <div className={QUIET}>Đã trả {vnd(user.paidVnd)}</div>}
              </>
            ),
          },
          {
            title: 'Đang học',
            responsive: ['md'],
            render: (_, user) => (
              <>
                <div>{studying(user)}</div>
                <div className={QUIET}>{count(user.lessonsDone)} bài đã xong</div>
              </>
            ),
          },
          { title: 'Học gần nhất', responsive: ['md'], render: (_, user) => lastStudied(user) },
          { title: 'Đăng ký', dataIndex: 'createdAt', responsive: ['lg'], render: day },
          {
            title: 'Thao tác',
            align: 'right',
            width: 150,
            render: (_, user) => (
              <Flex gap={8} justify="end">
                <Button
                  aria-label={`Mở gói Pro cho ${user.email}`}
                  onClick={() => openDialog('pro', user)}
                >
                  Mở Pro
                </Button>
                {/* The server refuses to lock or delete an admin account. */}
                {!user.admin && (
                  <Dropdown
                    trigger={['click']}
                    placement="bottomRight"
                    menu={{
                      items: [
                        user.lockedAt
                          ? {
                              key: 'unlock',
                              label: 'Mở khoá tài khoản',
                              onClick: () => unlockUser(user),
                            }
                          : {
                              key: 'lock',
                              label: 'Khoá tài khoản',
                              onClick: () => openDialog('lock', user),
                            },
                        {
                          key: 'delete',
                          label: 'Xoá tài khoản',
                          danger: true,
                          onClick: () => openDialog('delete', user),
                        },
                      ],
                    }}
                  >
                    <Button
                      icon={<EllipsisOutlined />}
                      aria-label={`Khoá hoặc xoá ${user.email}`}
                      loading={unlock.isPending && unlock.variables === user.id}
                    />
                  </Dropdown>
                )}
              </Flex>
            ),
          },
        ]}
      />

      {dialog?.kind === 'pro' && (
        <GrantProDialog
          user={dialog.user}
          onClose={() => setDialog(undefined)}
          onDone={() => done('Đã mở gói Pro.')}
        />
      )}
      <ConfirmModal
        open={dialog?.kind === 'lock'}
        onClose={() => setDialog(undefined)}
        onConfirm={() => {
          if (dialog) lock.mutate(dialog.user.id, { onSuccess: () => done('Đã khoá tài khoản.') })
        }}
        title="Khoá tài khoản này?"
        description={`${dialog?.user.email} bị đăng xuất khỏi mọi thiết bị và không đăng nhập lại được. Dữ liệu học vẫn giữ, bạn mở khoá lúc nào cũng được.`}
        confirmText="Khoá"
        variant="warning"
        icon="warning"
        isLoading={lock.isPending}
      >
        {lock.isError && <Alert type="error" showIcon title="Chưa khoá được. Bạn thử lại nhé." />}
      </ConfirmModal>
      <ConfirmModal
        open={dialog?.kind === 'delete'}
        onClose={() => setDialog(undefined)}
        onConfirm={() => {
          if (dialog) remove.mutate(dialog.user.id, { onSuccess: () => done('Đã xoá tài khoản.') })
        }}
        title="Xoá hẳn tài khoản này?"
        description="Tiến độ học, thẻ ôn và trò chuyện bị xoá ngay, không lấy lại được. Khoản đã thu vẫn nằm trong doanh thu."
        confirmText="Xoá hẳn"
        variant="danger"
        icon="trash"
        isLoading={remove.isPending}
        confirmDisabled={typedEmail.trim().toLowerCase() !== dialog?.user.email}
      >
        <label className="block text-sm">
          Gõ <b className="break-all">{dialog?.user.email}</b> để xác nhận:
          <Input
            className="mt-2"
            autoComplete="off"
            value={typedEmail}
            onChange={(event) => setTypedEmail(event.target.value)}
          />
        </label>
        {remove.isError && (
          <Alert type="error" showIcon className="mt-3" title="Chưa xoá được. Bạn thử lại nhé." />
        )}
      </ConfirmModal>
    </Flex>
  )
}
