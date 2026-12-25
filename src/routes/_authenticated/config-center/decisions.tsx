import { createFileRoute } from '@tanstack/react-router'
import { HelpCircle } from 'lucide-react'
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

      <Main className='flex flex-1 flex-col gap-4'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2'>
              <h1 className='text-2xl font-bold tracking-tight'>业务决策表</h1>
              <span className='rounded bg-muted/60 px-1.5 py-0.5 text-xs text-muted-foreground'>
                待口径确认
              </span>
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type='button'
                      aria-label='政策口径说明'
                      className='inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground'
                    >
                      <HelpCircle className='h-3.5 w-3.5' />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className='max-w-xs text-xs leading-relaxed'>
                    决策表输出仅为制证建议，实际审核、会计期间与防重检查沿用凭证中心；当前示例政策口径待财务团队最终确认。
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <p className='mt-0.5 text-sm text-muted-foreground'>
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
