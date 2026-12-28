import { Link, useNavigate } from 'react-router-dom'
import { Alert, Flex, Spin, Tag } from 'antd'
import { ArrowLeftOutlined, RightOutlined } from '@ant-design/icons'
import { useDialogues } from '@/hooks/usePractice'
import type { Dialogue } from '@/types/domain'

function speakers(d: Dialogue): string[] {
  return [...new Set(d.passage.lines.map((l) => l.speaker).filter((s): s is string => !!s))]
}

/** Dialogues of done lessons to role-play (D57). */
export function RoleplayListPage() {
  const navigate = useNavigate()
  const dialogues = useDialogues()

  return (
    <Flex vertical gap={20} className="mx-auto w-full max-w-xl px-4 py-6">
      <Link to="/practice" className="flex items-center gap-2 text-sm font-semibold text-slate-500">
        <ArrowLeftOutlined /> Về phần luyện tập
      </Link>
      <Flex vertical gap={4}>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">🎭 Đóng vai</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Chọn một hội thoại trong bài đã học, rồi nhận một vai.
        </p>
      </Flex>
      {dialogues.isLoading ? (
        <Flex justify="center" className="py-16">
          <Spin />
        </Flex>
      ) : dialogues.isError || !dialogues.data ? (
        <Alert type="error" showIcon title="Chưa tải được danh sách hội thoại." />
      ) : dialogues.data.length === 0 ? (
        <Alert
          type="info"
          showIcon
          title="Chưa có hội thoại nào"
          description="Bạn học xong một bài có hội thoại rồi quay lại nhé."
        />
      ) : (
        <Flex vertical gap={12}>
          {dialogues.data.map((d) => (
            <button
              key={d.passage.key}
              type="button"
              onClick={() => navigate(`/practice/roleplay/${encodeURIComponent(d.passage.key)}`)}
              className="w-full rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 text-left hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900"
            >
              <Flex align="center" justify="space-between" gap={12}>
                <Flex vertical gap={4} className="min-w-0">
                  <span className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                    {d.passage.title}
                  </span>
                  <span className="text-sm text-slate-500">
                    {d.lessonTitle} · {d.passage.lines.length} câu · {speakers(d).join(', ')}
                  </span>
                </Flex>
                <Flex align="center" gap={8} className="shrink-0">
                  {d.bestScore !== null && (
                    <Tag color={d.bestScore >= 80 ? 'green' : 'gold'}>Cao nhất {d.bestScore}%</Tag>
                  )}
                  <RightOutlined className="text-slate-400" />
                </Flex>
              </Flex>
            </button>
          ))}
        </Flex>
      )}
    </Flex>
  )
}
