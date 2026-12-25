import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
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

      <Main className='flex flex-1 flex-col gap-5'>
        <div className='flex items-start justify-between gap-4'>
          <div className='min-w-0'>
            <div className='flex items-center gap-3'>
              <h1 className='text-2xl font-bold tracking-tight whitespace-nowrap'>
                制证规则配置
              </h1>
              <span className='shrink-0 rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap'>
                平台制证 {platformOwnedCount} · ERP 负责 {erpOwnedCount}
              </span>
            </div>
            <p className='mt-1 truncate text-sm text-muted-foreground'>
              按主体和业务场景维护制证责任系统、触发条件、必备依据、借贷科目与异常处理；启用前支持历史样例试算
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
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
