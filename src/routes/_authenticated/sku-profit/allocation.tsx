import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { HelpCircle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusDot } from '@/components/ui/status-dot'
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
import { AllocationWorkbench } from '@/features/sku-profit/allocation-workbench'
import { DEFAULT_ENTITY, DEFAULT_PERIOD } from '@/features/sku-profit/data'
import { useSkuProfit } from '@/features/sku-profit/sku-profit-context'

export const Route = createFileRoute('/_authenticated/sku-profit/allocation')({
  component: FeeAllocationPage,
})

function FeeAllocationPage() {
  const navigate = useNavigate()
  const {
    currency,
    setCurrency,
    rentPublished,
    unmappedDemoEnabled,
    setUnmappedDemoEnabled,
    unmappedResolved,
    versionHistory,
    rentDrawerOpen,
    setRentDrawerOpen,
    setHighlightedRowId,
    publishRent,
    resolveUnmapped,
    resetDemo,
  } = useSkuProfit()

  const handleReturnToProfitTable = (rowId: string) => {
    setHighlightedRowId(rowId)
    navigate({ to: '/sku-profit' })
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5'>
        {/* 顶层标题栏 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl font-bold tracking-tight'>费用分摊</h1>
            <span className='inline-flex items-center gap-1.5 rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
              <StatusDot
                tone={rentPublished ? 'success' : 'warning'}
                label={`${DEFAULT_PERIOD} · ${rentPublished ? '口径 v2' : '口径 v1 · 1 批待分摊'}`}
                className='font-mono'
              />
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  className='inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                  aria-label='费用分摊口径说明'
                >
                  <HelpCircle className='h-3.5 w-3.5' />
                </button>
              </TooltipTrigger>
              <TooltipContent side='bottom' className='max-w-xs space-y-1 text-xs'>
                <p>核算主体：{DEFAULT_ENTITY}</p>
                <p>
                  费用分摊发布属管理分析口径，不自动生成 ERP 总账凭证；已发布批次锁定防重复扣费。
                </p>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex items-center rounded-md border bg-muted/30 p-0.5'>
              <Button
                type='button'
                size='sm'
                variant={currency === 'USD' ? 'secondary' : 'ghost'}
                className='h-7 px-2.5 text-xs tabular-nums'
                onClick={() => setCurrency('USD')}
              >
                USD
              </Button>
              <Button
                type='button'
                size='sm'
                variant={currency === 'RMB' ? 'secondary' : 'ghost'}
                className='h-7 px-2.5 text-xs tabular-nums'
                onClick={() => setCurrency('RMB')}
              >
                RMB
              </Button>
            </div>

            {(rentPublished || unmappedDemoEnabled) && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-8 gap-1 text-xs text-muted-foreground'
                onClick={resetDemo}
              >
                <RotateCcw className='h-3.5 w-3.5' />
                重置演示
              </Button>
            )}
          </div>
        </div>

        <AllocationWorkbench
          currency={currency}
          rentPublished={rentPublished}
          versionHistory={versionHistory}
          unmappedDemoEnabled={unmappedDemoEnabled}
          unmappedResolved={unmappedResolved}
          rentDrawerOpen={rentDrawerOpen}
          onRentDrawerOpenChange={setRentDrawerOpen}
          onPublishRent={publishRent}
          onReturnToProfitTable={handleReturnToProfitTable}
          onToggleUnmappedDemo={setUnmappedDemoEnabled}
          onResolveUnmapped={resolveUnmapped}
        />
      </Main>
    </TooltipProvider>
  )
}
