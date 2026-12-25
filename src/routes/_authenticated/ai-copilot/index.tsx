import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createFileRoute } from '@tanstack/react-router'
import { AiCopilotFeature } from '@/features/ai-copilot'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'

export const Route = createFileRoute('/_authenticated/ai-copilot/')({
  component: AiCopilotRoutePage,
})

function AiCopilotRoutePage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [headerActionsEl, setHeaderActionsEl] = useState<Element | null>(null)

  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    const target = root.querySelector('main > div:first-child > div:last-child')
    if (target) {
      setHeaderActionsEl(target)
    }
  }, [])

  return (
    <div ref={containerRef} className='contents'>
      <AiCopilotFeature />
      {headerActionsEl
        ? createPortal(
            <BusinessFlowMoreButton
              flowId='ai-copilot'
              currentNodeId='ai-select'
              className='h-9 w-9'
            />,
            headerActionsEl
          )
        : null}
    </div>
  )
}
