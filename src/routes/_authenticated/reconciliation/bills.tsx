import { createFileRoute } from '@tanstack/react-router'
import { BillsPage } from '@/features/reconciliation/bills-page'

export const Route = createFileRoute('/_authenticated/reconciliation/bills')({
  component: BillsPage,
})
