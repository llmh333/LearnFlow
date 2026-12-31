import { Alert, Button, Flex, Input, message, Segmented, Table, Tag } from 'antd'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GrantProDialog } from '@/components/admin/GrantProDialog'
import { ConfirmModal } from '@/components/common/ConfirmModal'
import { useAdminActions, useAdminUsers } from '@/hooks/useAdmin'
import { count, day, vnd } from '@/lib/adminFormat'
import { COURSES_BY_CODE } from '@/lib/courses'
import type { AdminUser, AdminUserFilter } from '@/types/domain'

const FILTERS: { value: AdminUserFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PRO', label: 'Gói Pro' },
  { value: 'LOCKED', label: 'Bị khoá' },
]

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

  function done(text: string) {
    setDialog(undefined)
    void toast.success(text)
  }

  return (
    <Flex vertical gap={16}>
      {toastHolder}
      <h1 className="text-2xl font-extrabold">Người dùng</h1>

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
        size="middle"
        rowKey="id"
        loading={users.isFetching}
        dataSource={users.data?.content}
        scroll={{ x: 'max-content' }}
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
              <div className="max-w-48 break-words sm:max-w-72">
                <div className="font-bold">{user.displayName}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300">{user.email}</div>
                <Flex gap={4} wrap className="mt-1 empty:hidden">
                  {user.admin && <Tag color="purple">Quản trị</Tag>}
                  {user.lockedAt && <Tag color="red">Khoá từ {day(user.lockedAt)}</Tag>}
                  {!user.emailVerified && <Tag>Chưa xác minh email</Tag>}
                </Flex>
              </div>
            ),
          },
          {
            title: 'Thao tác',
            render: (_, user) => (
              <Flex gap={8} className="flex-col sm:flex-row">
                <Button
                  type="primary"
                  aria-label={`Mở gói Pro cho ${user.email}`}
                  onClick={() => openDialog('pro', user)}
                >
                  Mở Pro
                </Button>
                {/* The server refuses both for an admin account. */}
                {!user.admin && (
                  <>
                    {user.lockedAt ? (
                      <Button
                        aria-label={`Mở khoá ${user.email}`}
                        loading={unlock.isPending && unlock.variables === user.id}
                        onClick={() =>
                          unlock.mutate(user.id, {
                            onSuccess: () => done('Đã mở khoá tài khoản.'),
                            onError: () => void toast.error('Chưa mở khoá được. Bạn thử lại nhé.'),
                          })
                        }
                      >
                        Mở khoá
                      </Button>
                    ) : (
                      <Button
                        aria-label={`Khoá ${user.email}`}
                        onClick={() => openDialog('lock', user)}
                      >
                        Khoá
                      </Button>
                    )}
                    <Button
                      danger
                      aria-label={`Xoá ${user.email}`}
                      onClick={() => openDialog('delete', user)}
                    >
                      Xoá
                    </Button>
                  </>
                )}
              </Flex>
            ),
          },
          {
            title: 'Gói',
            render: (_, user) =>
              user.proUntil ? <Tag color="gold">Pro tới {day(user.proUntil)}</Tag> : 'Miễn phí',
          },
          { title: 'Đã trả', dataIndex: 'paidVnd', align: 'right', render: vnd },
          {
            title: 'Đang học',
            dataIndex: 'languageCode',
            render: (code: string | null) => (code && COURSES_BY_CODE[code]?.name) ?? '–',
          },
          { title: 'Bài đã xong', dataIndex: 'lessonsDone', align: 'right', render: count },
          {
            title: 'Học gần nhất',
            dataIndex: 'lastStudiedOn',
            render: (date: string | null) => (date ? day(date) : 'Chưa học'),
          },
          { title: 'Đăng ký', dataIndex: 'createdAt', render: day },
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
