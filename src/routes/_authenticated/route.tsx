import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { SkuProfitProvider } from '@/features/sku-profit/sku-profit-context'

function AuthenticatedRoot() {
  return (
    <SkuProfitProvider>
      <AuthenticatedLayout />
    </SkuProfitProvider>
  )
}

export const Route = createFileRoute('/_authenticated')({
  component: AuthenticatedRoot,
})
