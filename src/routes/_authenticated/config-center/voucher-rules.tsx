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
import { VoucherRulesTab } from '@/features/config-center/components/voucher-rules-tab'
import {
  INITIAL_VOUCHER_RULES,
  type VoucherRuleItem,
} from '@/features/config-center/voucher-rules-data'

export const Route = createFileRoute(
  '/_authenticated/config-center/voucher-rules'
)({
  component: ConfigCenterVoucherRulesPage,
})

function ConfigCenterVoucherRulesPage() {
  const [rules, setRules] = useState<VoucherRuleItem[]>(INITIAL_VOUCHER_RULES)

  const platformOwnedCount = rules.filter(
    (r) => r.ownerSystem === '业财平台制证' && r.enabled
  ).length
  const erpOwnedCount = rules.filter(
    (r) => r.ownerSystem === '财务 ERP 负责'
  ).length

  const handleToggleRule = (id: string, enabled: boolean) => {
    setRules((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled } : item))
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
            <h1 className='text-2xl font-bold tracking-tight'>制证规则配置</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              按主体和业务场景维护制证责任系统、触发条件、必备依据、借贷科目与异常处理；启用前支持历史样例试算
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal tabular-nums'
            >
              平台制证规则 {platformOwnedCount} 条
            </Badge>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal text-muted-foreground tabular-nums'
            >
              ERP 负责边界 {erpOwnedCount} 条
            </Badge>
            <BusinessFlowMoreButton
              flowId='voucher-rules'
              currentNodeId='cfg-step-1'
            />
          </div>
        </div>

        <VoucherRulesTab rules={rules} onToggleRule={handleToggleRule} />
      </Main>
    </>
  )
}
