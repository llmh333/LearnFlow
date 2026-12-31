import {
  CrownFilled,
  CrownOutlined,
  DeleteOutlined,
  LockOutlined,
  UnlockOutlined,
} from '@ant-design/icons'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Flex,
  Input,
  message,
  Table,
  type TablePaginationConfig,
  Tag,
} from 'antd'
import { useState } from 'react'
import { GrantProDialog } from '@/components/admin/GrantProDialog'
import { ConfirmModal } from '@/components/common/ConfirmModal'
import { useAdminActions } from '@/hooks/useAdmin'
import { count, day, daysAgo, vnd } from '@/lib/adminFormat'
import { COURSES_BY_CODE } from '@/lib/courses'
import type { AdminUser } from '@/types/domain'

const QUIET = 'text-sm text-slate-600 dark:text-slate-300'

const AMBER =
  'border-amber-400! bg-amber-50! text-amber-800! hover:bg-amber-100! dark:border-amber-400/50! dark:bg-amber-400/10! dark:text-amber-300!'

interface UserTableProps {
  users?: AdminUser[]
  loading: boolean
  pagination: TablePaginationConfig | false
}

/** Accounts with everything that can be done to them. */
export function UserTable({ users, loading, pagination }: UserTableProps) {
  const { lock, unlock, remove } = useAdminActions()
  const [toast, toastHolder] = message.useMessage()
  const [dialog, setDialog] = useState<{ kind: 'pro' | 'lock' | 'delete'; user: AdminUser }>()
  const [typedEmail, setTypedEmail] = useState('')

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

  const actions = (user: AdminUser) => (
    <Flex gap={8} className="flex-wrap min-[1400px]:flex-nowrap">
      <Button
        type="primary"
        icon={<CrownOutlined />}
        aria-label={`${user.proUntil ? 'Gia hạn' : 'Kích hoạt'} Pro cho ${user.email}`}
        onClick={() => openDialog('pro', user)}
      >
        {user.proUntil ? 'Gia hạn Pro' : 'Kích hoạt Pro'}
      </Button>
      {/* The server refuses to lock or delete an admin account. */}
      {!user.admin && (
        <>
          {user.lockedAt ? (
            <Button
              icon={<UnlockOutlined />}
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
              icon={<LockOutlined />}
              className={AMBER}
              aria-label={`Khoá ${user.email}`}
              onClick={() => openDialog('lock', user)}
            >
              Khoá
            </Button>
          )}
          <Button
            danger
            icon={<DeleteOutlined />}
            aria-label={`Xoá ${user.email}`}
            onClick={() => openDialog('delete', user)}
          >
            Xoá
          </Button>
        </>
      )}
    </Flex>
  )

  const status = (user: AdminUser) => (
    <>
      {user.lockedAt ? (
        <Badge status="error" text={`Bị khoá từ ${day(user.lockedAt)}`} />
      ) : (
        <Badge status="success" text="Hoạt động" />
      )}
      {!user.emailVerified && <div className={QUIET}>Chưa xác minh email</div>}
    </>
  )

  const plan = (user: AdminUser) =>
    user.proUntil ? (
      <Tag color="gold" icon={<CrownFilled />}>
        Pro tới {day(user.proUntil)}
      </Tag>
    ) : (
      <Tag>Miễn phí</Tag>
    )

  return (
    <>
      {toastHolder}
      <Table
        rowKey="id"
        loading={loading}
        dataSource={users}
        locale={{ emptyText: 'Không có người dùng nào khớp.' }}
        pagination={pagination}
        columns={[
          {
            title: 'Người dùng',
            render: (_, user) => (
              <Flex gap={12} align="start">
                <Avatar className="shrink-0 bg-blue-100! font-bold text-blue-700! dark:bg-blue-400/15! dark:text-blue-300!">
                  {user.displayName.charAt(0).toUpperCase()}
                </Avatar>
                <div className="min-w-0 wrap-anywhere">
                  <Flex gap={8} align="center" wrap>
                    <span className="font-bold">{user.displayName}</span>
                    {user.admin && <Tag color="blue">Quản trị</Tag>}
                  </Flex>
                  <div className={QUIET}>{user.email}</div>
                  {/* What a narrow screen has no columns for. */}
                  <Flex vertical gap={6} className="mt-2 md:hidden" align="start">
                    <div>{status(user)}</div>
                    {plan(user)}
                  </Flex>
                  <div className="mt-3 min-[1200px]:hidden">{actions(user)}</div>
                </div>
              </Flex>
            ),
          },
          { title: 'Trạng thái', responsive: ['md'], render: (_, user) => status(user) },
          {
            title: 'Gói',
            responsive: ['md'],
            render: (_, user) => (
              <>
                {plan(user)}
                {user.paidVnd > 0 && <div className={QUIET}>Đã trả {vnd(user.paidVnd)}</div>}
              </>
            ),
          },
          {
            title: 'Học gần nhất',
            responsive: ['md'],
            render: (_, user) => (
              <>
                <div>{user.lastStudiedOn ? daysAgo(user.lastStudiedOn) : 'Chưa học'}</div>
                <div className={QUIET}>
                  {[
                    user.languageCode && COURSES_BY_CODE[user.languageCode]?.name,
                    `${count(user.lessonsDone)} bài`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </>
            ),
          },
          { title: 'Đăng ký', dataIndex: 'createdAt', responsive: ['xxl'], render: day },
          { title: 'Thao tác', responsive: ['xl'], render: (_, user) => actions(user) },
        ]}
      />

      {dialog?.kind === 'pro' && (
        <GrantProDialog
          user={dialog.user}
          onClose={() => setDialog(undefined)}
          onDone={() =>
            done(dialog.user.proUntil ? 'Đã gia hạn gói Pro.' : 'Đã kích hoạt gói Pro.')
          }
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
    </>
  )
}
