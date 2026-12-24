import { createFileRoute } from '@tanstack/react-router'
import { ReportsPage } from '@/features/reconciliation/reports-page'

export const Route = createFileRoute('/_authenticated/reconciliation/reports')({
  component: ReportsPage,
})
