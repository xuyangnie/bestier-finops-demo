import { createFileRoute } from '@tanstack/react-router'
import { HelpCircle } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { LineageTab } from '@/features/data-governance/components/lineage-tab'

export const Route = createFileRoute('/_authenticated/data-governance/lineage')(
  {
    component: DataGovernanceLineagePage,
  }
)

function DataGovernanceLineagePage() {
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

      <Main className='flex flex-1 flex-col gap-4'>
        <div className='flex items-center justify-between gap-4'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <h1 className='text-xl font-semibold tracking-tight'>数仓血缘</h1>
            <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
              口径 v2.4 · 2026-02
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  aria-label='数仓血缘说明'
                  className='inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                >
                  <HelpCircle className='h-3.5 w-3.5' />
                </button>
              </TooltipTrigger>
              <TooltipContent side='bottom' className='max-w-xs text-xs'>
                ODS → DWD → DWS → ADS 四层数仓血缘。点击任意表卡片高亮全链路上下游，并在右侧 L2 抽屉查看上下游依赖、字段级血缘与表元数据。
              </TooltipContent>
            </Tooltip>
          </div>
          <BusinessFlowMoreButton
            flowId='lineage'
            currentNodeId='gov-lineage'
          />
        </div>

        <LineageTab />
      </Main>
    </>
  )
}
