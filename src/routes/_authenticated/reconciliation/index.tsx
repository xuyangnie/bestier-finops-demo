import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/reconciliation/')({
  beforeLoad: () => {
    throw redirect({ to: '/reconciliation/exceptions' })
  },
})
