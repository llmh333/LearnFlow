import { Button, Flex, Popconfirm, Tag } from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import { IconBot } from '@/assets'
import { cn } from '@/lib/cn'
import type { ConversationListItem } from '@/api/ai'

interface ConversationListProps {
  conversations: ConversationListItem[]
  activeId: number | null
  onSelect: (id: number) => void
  onDelete: (id: number) => void
  /** Id of the conversation being deleted right now, if any. */
  deletingId?: number | null
  /** Blocks deleting the open conversation while its reply is still on the way. */
  activeBusy?: boolean
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onDelete,
  deletingId = null,
  activeBusy = false,
}: ConversationListProps) {
  return (
    <ul className="flex flex-col gap-2 max-h-[32rem] overflow-y-auto pr-1">
      {conversations.map((conversation) => {
        const isActive = activeId === conversation.conversationId
        const title = conversation.scenario ?? 'Trò chuyện tự do'
        return (
          <li key={conversation.conversationId} className="relative">
            <button
              type="button"
              onClick={() => onSelect(conversation.conversationId)}
              className={cn(
                'w-full rounded-2xl p-3 pr-12 text-left transition-all duration-75 cursor-pointer border-2 border-b-4 active:border-b-2 active:translate-y-[2px]',
                isActive
                  ? 'border-[#1899D6] bg-[#1CB0F6] text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2B3940] dark:bg-[#1B272C] dark:text-slate-200 dark:hover:bg-[#223238]',
              )}
            >
              <Flex align="center" gap={6} className="mb-1.5">
                <span className="font-extrabold text-xs truncate">{title}</span>
                <Tag
                  className={cn(
                    'm-0 rounded-full border-2 px-2 text-[10px] font-bold',
                    isActive && 'border-white/50 bg-transparent text-white',
                  )}
                >
                  {conversation.language?.code.toUpperCase() ?? 'JA'}
                </Tag>
              </Flex>
              <div
                className={cn(
                  'truncate text-[11px] font-bold',
                  isActive ? 'text-white/80' : 'text-slate-400 dark:text-slate-500',
                )}
              >
                {new Date(conversation.startedAt).toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </button>

            <Popconfirm
              title="Xoá đoạn chat này?"
              description="Toàn bộ tin nhắn sẽ bị xoá vĩnh viễn."
              okText="Xoá"
              cancelText="Huỷ"
              okButtonProps={{ danger: true }}
              placement="left"
              onConfirm={() => onDelete(conversation.conversationId)}
            >
              <Button
                type="text"
                shape="circle"
                icon={<DeleteOutlined />}
                aria-label={`Xoá đoạn chat ${title}`}
                loading={deletingId === conversation.conversationId}
                disabled={isActive && activeBusy}
                className={cn(
                  '!absolute right-2 top-1/2 -translate-y-1/2',
                  isActive
                    ? '!text-white/80 hover:!text-white hover:!bg-white/20'
                    : '!text-slate-400 hover:!text-rose-500 hover:!bg-rose-50 dark:hover:!bg-rose-950/40',
                )}
              />
            </Popconfirm>
          </li>
        )
      })}

      {conversations.length === 0 && (
        <li className="flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400">
          <IconBot size={24} className="text-slate-300 dark:text-slate-600 mb-1" />
          <span>Chưa có cuộc trò chuyện nào.</span>
        </li>
      )}
    </ul>
  )
}
