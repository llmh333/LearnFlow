import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Flex } from 'antd'
import { Flowy } from '@/assets'
import { COMMUNITY_URL, SUPPORT_EMAIL } from '@/lib/site'

const FOOTER_LINK =
  'text-sm font-semibold text-slate-600 underline-offset-4 hover:underline dark:text-slate-300'

/** Header and footer of the pages anyone can open without an account. */
export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Flex vertical className="min-h-screen bg-[#F7F9FA] dark:bg-[#131F24]">
      <header className="border-b-2 border-slate-200 bg-white dark:border-[#2B3940] dark:bg-[#1A262C]">
        <Flex
          align="center"
          justify="space-between"
          gap={8}
          className="mx-auto w-full max-w-5xl px-4 py-3"
        >
          <Link to="/" className="flex items-center gap-2" aria-label="LearnFlow, trang chủ">
            <Flowy size={34} />
            <span className="text-lg font-black text-slate-900 dark:text-white">LearnFlow</span>
          </Link>
          <Link
            to="/login"
            className="rounded-xl px-3 py-2.5 text-sm font-bold text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-slate-800"
          >
            Đăng nhập
          </Link>
        </Flex>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t-2 border-slate-200 bg-white dark:border-[#2B3940] dark:bg-[#1A262C]">
        <Flex
          wrap
          justify="center"
          gap={20}
          className="mx-auto w-full max-w-5xl px-4 py-6"
          component="nav"
          aria-label="Thông tin"
        >
          <Link to="/privacy" className={FOOTER_LINK}>
            Chính sách riêng tư
          </Link>
          <Link to="/terms" className={FOOTER_LINK}>
            Điều khoản sử dụng
          </Link>
          {COMMUNITY_URL && (
            <a href={COMMUNITY_URL} className={FOOTER_LINK} target="_blank" rel="noreferrer">
              Nhóm người học
            </a>
          )}
          {SUPPORT_EMAIL && (
            <a href={`mailto:${SUPPORT_EMAIL}`} className={FOOTER_LINK}>
              Liên hệ
            </a>
          )}
        </Flex>
      </footer>
    </Flex>
  )
}
