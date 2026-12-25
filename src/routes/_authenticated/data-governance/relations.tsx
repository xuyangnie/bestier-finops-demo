import z from 'zod'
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
import { RelationsGraph } from '@/features/data-governance/components/relations-graph'

const relationsSearchSchema = z.object({
  mode: z.enum(['order', 'model']).optional().catch('order'),
  q: z.string().optional().catch('AMZ-202601-8801'),
})

export const Route = createFileRoute(
  '/_authenticated/data-governance/relations'
)({
  validateSearch: relationsSearchSchema,
  component: DataGovernanceRelationsPage,
})

function DataGovernanceRelationsPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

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

      <Main className='flex flex-1 flex-col gap-3'>
        <div className='flex items-center justify-between gap-4'>
          <div className='flex items-center gap-2 min-w-0'>
            <h1 className='text-xl font-semibold tracking-tight'>
              跨系统单据关系图
            </h1>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  aria-label='单据关系图口径与只读说明'
                  className='inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                >
                  <HelpCircle className='h-3.5 w-3.5' />
                </button>
              </TooltipTrigger>
              <TooltipContent side='bottom' className='max-w-sm text-xs'>
                只读查询 · 防拆箱膨胀 · 跨月不截断。支持按订单号、订单行、SKU、包裹、退款、结算单或打款号反查全链路；所有汇总金额均来自目标粒度预聚合，绝不从画布展开后的节点求和。可拖拽节点调整视图，禁止拖线改关系。
              </TooltipContent>
            </Tooltip>
          </div>
          <BusinessFlowMoreButton
            flowId='relations'
            currentNodeId='gov-relations'
          />
        </div>

        <RelationsGraph
          initialMode={search.mode ?? 'order'}
          initialQuery={search.q ?? 'AMZ-202601-8801'}
          onUrlSync={(next) => {
            void navigate({
              search: (prev) => ({
                ...prev,
                mode: next.mode,
                q: next.q ?? prev.q,
              }),
              replace: true,
            })
          }}
        />
      </Main>
    </>
  )
}
