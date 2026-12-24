import { createFileRoute } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { MetricsTab } from '@/features/data-governance/components/metrics-tab'

export const Route = createFileRoute('/_authenticated/data-governance/metrics')(
  {
    component: DataGovernanceMetricsPage,
  }
)

function DataGovernanceMetricsPage() {
  const handleExportHandbook = () => {
    toast.success('已导出《Bestier FinOps 指标口径与业务验收手册 v2.4》')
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

      <Main className='flex flex-1 flex-col gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>口径与验收</h1>
              <Badge variant='secondary'>运营 / 供应链 / 财务三方签字</Badge>
              <Badge
                variant='outline'
                className='border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-700 dark:text-emerald-300'
              >
                口径版本 v2.4 · 账期 2026-02
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              沉淀经三方业务确认的核心指标计算口径，点击条目查看单据验算示例或记录复核签字
            </p>
          </div>

          <Button
            size='sm'
            variant='outline'
            className='gap-1.5'
            onClick={handleExportHandbook}
          >
            <Download className='h-3.5 w-3.5' />
            导出口径手册
          </Button>
        </div>

        <MetricsTab />
      </Main>
    </>
  )
}
