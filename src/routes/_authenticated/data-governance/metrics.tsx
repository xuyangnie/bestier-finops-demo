import { createFileRoute } from '@tanstack/react-router'
import { Download, HelpCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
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
            <div className='flex items-center gap-2'>
              <h1 className='text-2xl font-bold tracking-tight'>
                指标口径字典
              </h1>
              <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                v2.4 · 2026-02
              </span>
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type='button'
                      size='icon'
                      variant='ghost'
                      className='h-6 w-6 text-muted-foreground hover:text-foreground'
                      aria-label='口径字典说明'
                    >
                      <HelpCircle className='h-4 w-4' />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side='bottom' className='max-w-xs text-xs'>
                    单一事实源 · 运营 / 供应链 / 财务三方确认。当前为经营分析口径约定，不替代法定会计政策。
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              统一维护全渠道经营分析指标的定义、公式、算例与三方确认记录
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
