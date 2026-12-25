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

      <Main className='flex flex-1 flex-col gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>
              汇率与分摊规则
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              维护多币种记账汇率与交易日汇率，配置头程海运、海外仓月租、公共广告及跨平台账期口径的版本化分摊规则
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal tabular-nums'
            >
              默认账期 2026-02
            </Badge>
            <Badge
              variant='outline'
              className='border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-700 dark:text-emerald-300'
            >
              核算规则 {currentRuleVersion.version}
            </Badge>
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
