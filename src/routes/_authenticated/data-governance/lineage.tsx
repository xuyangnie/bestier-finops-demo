import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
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

      <Main className='flex flex-1 flex-col gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>数仓血缘</h1>
              <Badge variant='secondary' className='font-mono text-xs'>
                ODS → DWD → DWS → ADS
              </Badge>
              <Badge
                variant='outline'
                className='border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-700 dark:text-emerald-300'
              >
                口径 v2.4 · 账期 2026-02
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              点击画布中任意数据表高亮全链路上下游，并在右侧抽屉查看加工逻辑、防膨胀约束与真实单号验证
            </p>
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
