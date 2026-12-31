import { ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Flex } from 'antd'
import type { ReactNode } from 'react'
import { useAdminStats } from '@/hooks/useAdmin'
import type { AdminStats } from '@/types/domain'

/** A page of numbers: its title, when they were read, and a button to read them again. */
export function StatsPage({
  title,
  children,
}: {
  title: string
  children: (stats: AdminStats) => ReactNode
}) {
  const { data, isError, refetch, isFetching, dataUpdatedAt } = useAdminStats()
  return (
    <Flex vertical gap={20} className="animate-fade-in">
      <Flex align="center" justify="space-between" gap={12}>
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {data && (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Cập nhật lúc{' '}
              {new Date(dataUpdatedAt).toLocaleTimeString('en-GB', { timeStyle: 'short' })}
            </p>
          )}
        </div>
        <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => void refetch()}>
          Tải lại
        </Button>
      </Flex>
      {data && children(data)}
      {!data && isError && <Alert type="error" showIcon title="Chưa tải được số liệu." />}
    </Flex>
  )
}
