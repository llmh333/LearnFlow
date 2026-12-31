import { Alert, Flex } from 'antd'
import { AskProButton } from './AskProButton'

/** Shown where the free part of the learning path ends (D125). */
export function ProNotice() {
  return (
    <Alert
      type="info"
      showIcon
      message="Phần tiếp theo thuộc gói Pro"
      description={
        <Flex vertical gap={12} align="flex-start">
          <span>Bài đã học, thẻ ôn và sổ lỗi của bạn vẫn dùng như bình thường.</span>
          <AskProButton />
        </Flex>
      }
    />
  )
}
