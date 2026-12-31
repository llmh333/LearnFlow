import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Avatar, Flex, Spin } from 'antd'
import {
  BookOutlined,
  CommentOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  KeyOutlined,
  LogoutOutlined,
  MessageOutlined,
  ReadOutlined,
  RightOutlined,
  SettingOutlined,
  TableOutlined,
} from '@ant-design/icons'
import { DeleteAccountDialog } from '@/components/account/DeleteAccountDialog'
import { ProfileDialog } from '@/components/account/ProfileDialog'
import { VerifyEmailCard } from '@/components/account/VerifyEmailCard'
import { PlanCard } from '@/components/billing/PlanCard'
import { ConfirmModal } from '@/components/common/ConfirmModal'
import { FeedbackDialog } from '@/components/feedback/FeedbackDialog'
import { ProgressPanel } from '@/components/learning/ProgressPanel'
import { useAuth } from '@/hooks/useAuth'
import { useStudyLanguage } from '@/hooks/useLanguages'
import { useLearnerProgress } from '@/hooks/useLearning'

const LINKS = [
  { to: '/mistakes', label: 'Lỗi của tôi', icon: ExclamationCircleOutlined },
  { to: '/grammar', label: 'Sổ ngữ pháp', icon: ReadOutlined },
  { to: '/kana', label: 'Bảng chữ Kana', icon: TableOutlined },
  { to: '/vocabulary', label: 'Từ điển', icon: BookOutlined },
  { to: '/ai-tutor', label: 'AI Tutor', icon: MessageOutlined },
  { to: '/change-password', label: 'Đổi mật khẩu', icon: KeyOutlined },
]

const ROW =
  'flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-semibold last:border-b-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'

/** "Me" (D33): progress, then every other page, profile settings and log-out. */
export function MePage() {
  const study = useStudyLanguage()
  const { user, logout } = useAuth()
  const progress = useLearnerProgress()
  const [profileOpen, setProfileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const initial = (user?.displayName || user?.email || 'U').charAt(0).toUpperCase()

  return (
    <Flex vertical gap={24} className="mx-auto w-full max-w-xl px-4 py-6">
      <Flex align="center" gap={12}>
        <Avatar size={48} style={{ backgroundColor: '#1CB0F6', fontWeight: 800 }}>
          {initial}
        </Avatar>
        <Flex vertical className="min-w-0">
          <span className="truncate text-lg font-extrabold text-slate-800 dark:text-slate-100">
            {user?.displayName || 'Người học'}
          </span>
          <span className="truncate text-sm text-slate-500">{user?.email}</span>
        </Flex>
      </Flex>

      <VerifyEmailCard />
      <PlanCard />

      {progress.isLoading ? (
        <Flex justify="center" className="py-8">
          <Spin />
        </Flex>
      ) : progress.data ? (
        <ProgressPanel progress={progress.data} />
      ) : (
        <Alert type="error" showIcon message="Chưa tải được tiến độ của bạn." />
      )}

      <nav
        aria-label="Xem thêm"
        className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
      >
        {LINKS.filter((l) => l.to !== '/kana' || study.usesKana).map(
          ({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={ROW}>
              <Icon className="text-slate-500" />
              <span className="flex-1">{label}</span>
              <RightOutlined className="text-xs text-slate-400" />
            </Link>
          ),
        )}
        <button type="button" className={ROW} onClick={() => setProfileOpen(true)}>
          <SettingOutlined className="text-slate-500" />
          <span className="flex-1">Cài đặt học tập</span>
          <RightOutlined className="text-xs text-slate-400" />
        </button>
        <button type="button" className={ROW} onClick={() => setFeedbackOpen(true)}>
          <CommentOutlined className="text-slate-500" />
          <span className="flex-1">Gửi góp ý</span>
          <RightOutlined className="text-xs text-slate-400" />
        </button>
        <button type="button" className={`${ROW} text-red-600`} onClick={() => setLogoutOpen(true)}>
          <LogoutOutlined />
          <span className="flex-1">Đăng xuất</span>
        </button>
        <button type="button" className={`${ROW} text-red-600`} onClick={() => setDeleteOpen(true)}>
          <DeleteOutlined />
          <span className="flex-1">Xoá tài khoản</span>
        </button>
      </nav>

      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <DeleteAccountDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} />
      <ConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false)
          void logout()
        }}
        title="Đăng xuất?"
        description="Bạn cần đăng nhập lại để học tiếp."
        confirmText="Đăng xuất"
        cancelText="Huỷ"
        variant="danger"
        icon="logout"
      />
    </Flex>
  )
}
