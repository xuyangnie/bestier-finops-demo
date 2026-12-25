import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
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

      <Main className='flex flex-1 flex-col gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>
                跨系统单据关系图
              </h1>
              <Badge variant='secondary' className='font-mono text-xs'>
                Graph · 只读查询
              </Badge>
              <Badge
                variant='outline'
                className='border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-700 dark:text-emerald-300'
              >
                防拆箱膨胀 · 跨月不截断
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              输入订单号、订单行、SKU、包裹、退款、结算单或打款号，一图解释拆箱补发、跨月退款与净销售恒定逻辑，并可切换查看 5 条跨系统核心数据关联模型
            </p>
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
