import { createFileRoute } from '@tanstack/react-router'
import { ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { DictionaryTab } from '@/features/data-governance/components/dictionary-tab'

export const Route = createFileRoute(
  '/_authenticated/data-governance/dictionary'
)({
  component: DataGovernanceDictionaryPage,
})

function DataGovernanceDictionaryPage() {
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
              <h1 className='text-2xl font-bold tracking-tight'>数据字典</h1>
              <Badge variant='secondary' className='font-mono text-xs'>
                NUMERIC(14,2) 定点规范
              </Badge>
              <Badge
                variant='outline'
                className='border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-700 dark:text-emerald-300'
              >
                6 张核心表 · 2026-02
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              定义核心财务数仓表粒度、主键与更新策略，点击任意表名从右侧抽屉查看完整字段与精度规范
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <Popover>
              <PopoverTrigger asChild>
                <Button size='sm' variant='outline' className='gap-1.5'>
                  <ShieldAlert className='h-3.5 w-3.5 text-amber-600 dark:text-amber-400' />
                  精度与脱敏红线
                </Button>
              </PopoverTrigger>
              <PopoverContent align='end' className='w-96 space-y-2 text-xs'>
                <p className='font-semibold text-foreground'>
                  财务精度与主键粒度红线规范
                </p>
                <p className='leading-relaxed text-muted-foreground'>
                  1）所有金额字段强制使用 PostgreSQL 定点数{' '}
                  <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
                    NUMERIC(14,2)
                  </code>
                  （体积与分摊系数使用{' '}
                  <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
                    NUMERIC(10,4)
                  </code>
                  ），<strong>严禁使用 FLOAT / DOUBLE PRECISION 浮点类型</strong>。
                </p>
                <p className='leading-relaxed text-muted-foreground'>
                  2）字段按 <code className='font-mono'>L1 公开</code> /{' '}
                  <code className='font-mono'>L2 内部</code> /{' '}
                  <code className='font-mono'>L3 敏感脱敏</code>{' '}
                  分级管控，采购底价与平台收款账号强制脱敏。
                </p>
              </PopoverContent>
            </Popover>
            <BusinessFlowMoreButton
              flowId='dictionary'
              currentNodeId='gov-dictionary'
            />
          </div>
        </div>

        <DictionaryTab />
      </Main>
    </>
  )
}
