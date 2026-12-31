import { useState } from 'react'
import { FeedbackDialog } from '@/components/feedback/FeedbackDialog'
import { Button } from '@/components/ui/Button'

/** Pro is opened by hand for now (D125): the learner writes to the team. */
export function AskProButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button type="button" variant="primary" onClick={() => setOpen(true)}>
        Nhắn để mở gói Pro
      </Button>
      <FeedbackDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
