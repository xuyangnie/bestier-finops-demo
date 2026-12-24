import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
        {/* 顶层标题栏 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl font-bold tracking-tight'>费用分摊</h1>
            <Badge variant='secondary' className='font-mono text-xs font-normal'>
              {DEFAULT_PERIOD}
            </Badge>
            <Badge variant='outline' className='text-xs font-normal text-muted-foreground'>
              {DEFAULT_ENTITY}
            </Badge>
            <Badge
              variant='outline'
              className={
                rentPublished
                  ? 'border-emerald-500/30 bg-emerald-500/10 font-mono text-xs text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 font-mono text-xs text-amber-700 dark:text-amber-300'
              }
            >
              {rentPublished ? '当前口径 v2' : '当前口径 v1 · 1 批待分摊'}
            </Badge>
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

            <Button
              type='button'
              variant='outline'
              size='sm'
              className='h-8 gap-1.5 text-xs'
              onClick={() => navigate({ to: '/sku-profit' })}
            >
              返回 SKU 利润表
              <ArrowRight className='h-3.5 w-3.5' />
            </Button>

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
    </>
  )
}
