import { createFileRoute } from '@tanstack/react-router'
import { ExceptionsPage } from '@/features/reconciliation/exceptions-page'

export const Route = createFileRoute(
  '/_authenticated/reconciliation/exceptions'
)({
  component: ExceptionsPage,
})
