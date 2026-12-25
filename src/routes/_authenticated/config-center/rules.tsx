import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { FxAllocationTab } from '@/features/config-center/components/fx-allocation-tab'
import {
  INITIAL_ALLOCATION_RULES,
  INITIAL_EXCHANGE_RATES,
  INITIAL_RULE_VERSIONS,
  type AllocationRuleItem,
  type ExchangeRateItem,
  type RuleVersionRecord,
} from '@/features/config-center/data'

export const Route = createFileRoute('/_authenticated/config-center/rules')({
  component: ConfigCenterRulesPage,
})

function ConfigCenterRulesPage() {
  const [exchangeRates, setExchangeRates] = useState<ExchangeRateItem[]>(
    INITIAL_EXCHANGE_RATES
  )
  const [allocationRules, setAllocationRules] = useState<AllocationRuleItem[]>(
    INITIAL_ALLOCATION_RULES
  )
  const [ruleVersions, setRuleVersions] = useState<RuleVersionRecord[]>(
    INITIAL_RULE_VERSIONS
  )

  const currentRuleVersion =
    ruleVersions.find((v) => v.isCurrent) ?? ruleVersions[0]

  const handleUpdateRate = (
    id: string,
    rateToRmb: number,
    rateToUsd: number
  ) => {
    setExchangeRates((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, rateToRmb, rateToUsd } : item
      )
    )
  }

  const handleUpdateAllocationRule = (
    ruleId: string,
    newBasis: string,
    newFormulaDesc: string,
    changeNote: string
  ) => {
    setAllocationRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId
          ? { ...rule, basis: newBasis, formulaDesc: newFormulaDesc }
          : rule
      )
    )

    setRuleVersions((prev) => {
      const current = prev.find((v) => v.isCurrent) ?? prev[0]
      const minorMatch = current?.version.match(/v(\d+)\.(\d+)/)
      const nextVersion = minorMatch
        ? `v${minorMatch[1]}.${Number(minorMatch[2]) + 1}`
        : 'v2.5'
      const updatedPrev = prev.map((v) =>
        v.isCurrent ? { ...v, isCurrent: false, effectiveTo: '2026-02' } : v
      )
      return [
        {
          version: nextVersion,
          effectiveFrom: '2026-02',
          effectiveTo: '至今',
          operator: '财务系统管理员',
          updatedAt: '2026-02-28 15:10',
          summary: changeNote,
          isCurrent: true,
        },
        ...updatedPrev,
      ]
    })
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
                汇率与分摊规则
              </h1>
              <span className='shrink-0 rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap'>
                2026-02 · {currentRuleVersion.version}
              </span>
            </div>
            <p className='mt-1 truncate text-sm text-muted-foreground'>
              维护多币种记账汇率与交易日汇率，配置头程海运、海外仓月租、公共广告及跨平台账期口径的版本化分摊规则
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <BusinessFlowMoreButton
              flowId='fx-rules'
              currentNodeId='cfg-step-1'
            />
          </div>
        </div>

        <FxAllocationTab
          exchangeRates={exchangeRates}
          allocationRules={allocationRules}
          ruleVersions={ruleVersions}
          onUpdateRate={handleUpdateRate}
          onUpdateAllocationRule={handleUpdateAllocationRule}
        />
      </Main>
    </>
  )
}
