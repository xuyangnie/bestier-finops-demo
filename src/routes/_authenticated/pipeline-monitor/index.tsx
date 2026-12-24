import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/pipeline-monitor/')({
  beforeLoad: () => {
    throw redirect({ to: '/pipeline-monitor/upstream' })
  },
})
