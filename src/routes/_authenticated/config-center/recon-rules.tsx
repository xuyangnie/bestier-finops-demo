import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { ReconRulesTab } from '@/features/config-center/components/recon-rules-tab'
import {
  INITIAL_RECON_RULES,
  type ReconRuleItem,
} from '@/features/config-center/data'

export const Route = createFileRoute(
  '/_authenticated/config-center/recon-rules'
)({
  component: ConfigCenterReconRulesPage,
})

function ConfigCenterReconRulesPage() {
  const [rules, setRules] = useState<ReconRuleItem[]>(INITIAL_RECON_RULES)

  const enabledCount = rules.filter((r) => r.enabled).length

  const handleToggleRule = (id: string, enabled: boolean) => {
    setRules((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled } : item))
    )
  }

  const handleSaveRule = (rule: ReconRuleItem, isNew: boolean) => {
    setRules((prev) =>
      isNew
        ? [rule, ...prev]
        : prev.map((item) => (item.id === rule.id ? rule : item))
    )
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
            <h1 className='text-2xl font-bold tracking-tight'>对账规则配置</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              配置各业务场景的对账双方数据源、匹配主键、容差阈值、跨日挂账窗口与自动核销策略
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal tabular-nums'
            >
              已启用 {enabledCount} / {rules.length} 条规则
            </Badge>
            <Badge
              variant='outline'
              className='border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-700 dark:text-emerald-300'
            >
              自动核销引擎就绪
            </Badge>
            <BusinessFlowMoreButton
              flowId='recon-rules'
              currentNodeId='cfg-step-1'
            />
          </div>
        </div>

        <ReconRulesTab
          rules={rules}
          onToggleRule={handleToggleRule}
          onSaveRule={handleSaveRule}
        />
      </Main>
    </>
  )
}
