import { createFileRoute } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { DecisionsTab } from '@/features/config-center/components/decisions-tab'

export const Route = createFileRoute(
  '/_authenticated/config-center/decisions'
)({
  component: ConfigCenterDecisionsPage,
})

function ConfigCenterDecisionsPage() {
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
            <h1 className='text-2xl font-bold tracking-tight'>业务决策表</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              DMN 例外规则管理与发布前试算；原有对账规则继续管匹配，制证规则继续管借贷模板
            </p>
          </div>
          <BusinessFlowMoreButton
            flowId='decisions'
            currentNodeId='cfg-step-1'
          />
        </div>

        <DecisionsTab />
      </Main>
    </>
  )
}
