import { createFileRoute } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { MetricsTab } from '@/features/data-governance/components/metrics-tab'

export const Route = createFileRoute('/_authenticated/data-governance/metrics')(
  {
    validateSearch: (search: Record<string, unknown>): { metricId?: string } => {
      return {
        metricId:
          typeof search.metricId === 'string' ? search.metricId : undefined,
      }
    },
    component: DataGovernanceMetricsPage,
  }
)

function DataGovernanceMetricsPage() {
  const { metricId } = Route.useSearch()

  const handleExportHandbook = () => {
    toast.success('已导出《Bestier FinOps 指标口径字典与验收手册 v2.4》')
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>
                指标口径字典
              </h1>
              <Badge variant='secondary'>单一事实源 · 三方确认</Badge>
              <Badge
                variant='outline'
                className='border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-700 dark:text-emerald-300'
              >
                口径版本 v2.4 · 账期 2026-02
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              统一维护全渠道经营分析指标的定义、公式、算例与三方确认记录（经营口径约定，不替代法定会计政策）
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Button
              size='sm'
              variant='outline'
              className='h-8 gap-1.5 text-xs'
              onClick={handleExportHandbook}
            >
              <Download className='h-3.5 w-3.5' />
              导出口径手册
            </Button>
            <BusinessFlowMoreButton
              flowId='metrics'
              currentNodeId='gov-metrics'
            />
          </div>
        </div>

        <MetricsTab initialMetricId={metricId} />
      </Main>
    </>
  )
}
