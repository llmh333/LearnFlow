import { useState } from 'react'
import { Button } from 'antd'
import { CommentOutlined } from '@ant-design/icons'
import { FeedbackDialog } from './FeedbackDialog'

/** Always within reach in the header, so a mistake is reported from the page that shows it. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        type="text"
        icon={<CommentOutlined />}
        onClick={() => setOpen(true)}
        aria-label="Gửi góp ý"
        title="Gửi góp ý"
        className="!h-10 !w-10 !rounded-xl"
      />
      <FeedbackDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
