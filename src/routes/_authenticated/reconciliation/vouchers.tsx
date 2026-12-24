import { createFileRoute } from '@tanstack/react-router'
import { VouchersPage } from '@/features/reconciliation/vouchers-page'

export const Route = createFileRoute('/_authenticated/reconciliation/vouchers')(
  {
    component: VouchersPage,
  }
)
